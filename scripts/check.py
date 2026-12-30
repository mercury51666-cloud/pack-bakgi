"""팩 박기 주제가 실제 데이터로 성립하는지 확인한다.

  python scripts/check.py            최근 4주
  python scripts/check.py --weeks 2  호출을 줄일 때

받은 응답은 data/raw에 저장하고, 있으면 다시 받지 않는다.
"""
import argparse, datetime as dt, json, os, re, sys, time
import http.client, urllib.error, urllib.parse, urllib.request
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = Path(os.environ.get("PACK_RAW", ROOT / "data" / "raw"))
GENRANK = os.environ.get("GENRANK_BASE", "https://www.genrank.com/api/v2")
GOCAMP = os.environ.get("GOCAMPING_BASE", "https://apis.data.go.kr/B551011/GoCamping")
GAP = float(os.environ.get("PACK_GAP", "6.5"))  # 기본 한도: 1분 10회
CATEGORY = "places-campsites"
GROUND = re.compile(r"파쇄석|쇄석|데크(?!길|로드)|잔디|자갈|마사토|맨흙|흙바닥|모래\s?바닥|바닥")
WIND = re.compile(r"강풍|돌풍|풍속|방풍|바닷바람|바람(?!직|둥이|개비|의\s?언덕)")
PEG = re.compile(r"단조\s?팩|데크\s?팩|팩\s?다운|펙|스트링|팩을")


class Stop(Exception):
    pass


def load_env():
    f = ROOT / ".env"
    if f.exists():
        for line in f.read_text(encoding="utf-8-sig").splitlines():
            if "=" in line and not line.lstrip().startswith("#"):
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip("\"'"))


def fetch(url, headers, name):
    """주소에 키가 들어갈 수 있어 오류에는 name만 적는다."""
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=40) as r:
                return r.read().decode("utf-8")
        except urllib.error.HTTPError as e:
            if e.code in (429, 503) and attempt < 3:
                try:
                    wait = int(e.headers.get("Retry-After") or 30)
                except ValueError:
                    wait = 30
                if wait > 120:
                    raise Stop(f"{name}: 사용 한도에 닿았습니다. {wait // 60}분쯤 뒤에 다시 실행하세요. 받은 것은 저장돼 있습니다.")
                print(f"  잠시 기다립니다 ({wait}초)")
                time.sleep(wait)
                continue
            if e.code in (401, 403):
                raise Stop(f"{name}: 키가 맞지 않거나 아직 승인되지 않았습니다 ({e.code}).")
            raise Stop(f"{name}: 오류 {e.code}")
        except (OSError, http.client.HTTPException) as e:  # 연결 실패, 시간 초과, 받다가 끊긴 경우 모두
            if attempt == 3:
                raise Stop(f"{name}: 연결하지 못했습니다 ({type(e).__name__}).")
            time.sleep(3)


def cached(path, get):
    f = RAW / path
    if f.exists():
        return json.loads(f.read_text(encoding="utf-8"))
    data = get()
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return data


def genrank(path, **q):
    q["language"] = "ko"
    time.sleep(GAP)
    return json.loads(fetch(f"{GENRANK}{path}?{urllib.parse.urlencode(q)}",
                            {"Authorization": "Bearer " + os.environ["GENRANK_API_KEY"]}, "GenRank " + path))


def answers(weeks, regional=False):
    qs = genrank(f"/categories/{CATEGORY}/questions", limit=200)["questions"]
    slugs = [q["slug"] for q in qs if q.get("status") == "active" and not q.get("region_id")]
    if not slugs:
        raise Stop("GenRank: 전국 캠핑장 질문을 찾지 못했습니다.")
    where = {}
    if regional:  # 지역 질문의 주소는 "카테고리--지역"
        where = {f"{CATEGORY}--{r['slug']}": r["name_ko"] for r in genrank("/regions")["regions"]
                 if any(x["key"] == CATEGORY and x.get("published") for x in r.get("leaves", []))}
    print(f"캠핑장 전국 질문 {len(slugs)}개, 지역 질문 {len(where)}개, 최근 {weeks}주를 읽습니다.")
    first = genrank(f"/questions/{slugs[0]}/results")
    latest = dt.date.fromisoformat(first["week_start"])
    out = []
    for n in range(weeks):
        week = (latest - dt.timedelta(weeks=n)).isoformat()
        for s in slugs + list(where):
            def get(s=s, week=week):
                return first if (s, week) == (slugs[0], first["week_start"]) else genrank(f"/questions/{s}/results", week=week)
            d = cached(f"genrank/{week}/{s}.json", get)
            out += [dict(a, question=d["question"], week=week, region=where.get(s, "")) for a in d["responses"]
                    if a.get("status") == "ok" and a.get("response_text")]
        print(f"  {week} 완료")
    return out


def campsites():
    key = os.environ["GOCAMPING_API_KEY"]
    key = key if "%" in key else urllib.parse.quote(key, safe="")
    rows, page = [], 1
    while True:
        q = urllib.parse.urlencode({"numOfRows": 1000, "pageNo": page, "MobileOS": "ETC", "MobileApp": "pack", "_type": "json"})
        text = fetch(f"{GOCAMP}/basedList?{q}&serviceKey={key}", {}, "고캠핑")
        try:
            body = json.loads(text)["response"]["body"]
        except (ValueError, KeyError, TypeError):
            raise Stop("고캠핑: 자료 대신 오류가 왔습니다. 활용신청이 승인됐는지, 키를 끝까지 복사했는지 확인하세요.")
        items = body.get("items") or {}
        item = items.get("item", []) if isinstance(items, dict) else []
        item = [item] if isinstance(item, dict) else item
        rows += item
        if not item or len(rows) >= int(body.get("totalCount", 0)):
            return rows
        page += 1


def norm(name):
    name = re.sub(r"\(.*?\)", "", name)
    return re.sub(r"오토|캠핑장|야영장|캠핑|글램핑|카라반|리조트|[^0-9a-z가-힣]", "", name.lower())


BOTTOM = {"siteBottomCl1": "잔디", "siteBottomCl2": "파쇄석", "siteBottomCl3": "데크", "siteBottomCl4": "자갈", "siteBottomCl5": "맨흙"}


def ground(row):
    return {n: int(row[k]) for k, n in BOTTOM.items() if str(row.get(k) or "0").isdigit() and int(row.get(k) or 0) > 0}


def sentences(text, pat):
    return [s.strip() for s in re.split(r"(?<=[.!?。])\s+|\n+", text) if pat.search(s)]


def pct(a, b):
    return f"{a}/{b} ({a / b * 100:.0f}%)" if b else "0/0"


def report(ans, camps):
    print("\n[1] AI 답변이 바닥과 바람을 말하나")
    print(f"  읽은 답변: {len(ans)}편")
    lines = []
    for label, pat in (("바닥", GROUND), ("바람", WIND), ("팩", PEG)):
        hit = [a for a in ans if pat.search(a["response_text"])]
        print(f"  {label}을 말한 답변: {pct(len(hit), len(ans))}")
        lines += [f"\n## {label}\n"] + [f"- {a['week']} · {a['model_id']} · {a['question']['text']}: {s}"
                                      for a in hit for s in sentences(a["response_text"], pat)]
    out = RAW / "sentences.md"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text("\n".join(lines), encoding="utf-8")
    print("  걸린 문장은 data/raw/sentences.md에 있습니다. 엉뚱한 뜻으로 걸린 것이 있으니 사람이 읽어야 합니다.")
    if camps is None:
        print("\n[2] 고캠핑 키가 없어 바닥 정보는 건너뜁니다.")
        return
    names = Counter(e["name"] for a in ans for e in {x["id"]: x for x in a.get("entities", [])}.values())
    index = {}
    for r in camps:
        index.setdefault(norm(r.get("facltNm", "")), []).append(r)
    index.pop("", None)
    top = names.most_common(100)
    found = [(n, c, index[norm(n)]) for n, c in top if norm(n) in index]
    sure = [(n, c, r[0]) for n, c, r in found if len(r) == 1]
    floor = [(n, c, ground(r)) for n, c, r in sure if ground(r)]
    print("\n[2] 추천된 캠핑장의 바닥 정보를 찾을 수 있나")
    print(f"  고캠핑 자료: {len(camps)}곳")
    print(f"  많이 나온 이름 {len(top)}개 중 이름이 맞는 곳: {pct(len(found), len(top))}")
    print(f"  그중 이름이 하나로 정해지는 곳: {len(sure)}곳, 바닥 정보까지 있는 곳: {len(floor)}곳")
    print("  바닥 종류:", dict(Counter(k for _, _, g in floor for k in g)))
    for n, c, g in floor[:12]:
        print(f"    {n} (답변 {c}편): " + ", ".join(f"{k} {v}면" for k, v in g.items()))
    miss = [n for n, _ in top if norm(n) not in index]
    print("  못 찾은 이름 예:", ", ".join(miss[:12]))


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    p = argparse.ArgumentParser()
    p.add_argument("--weeks", type=int, default=4)
    weeks = max(1, min(8, p.parse_args().weeks))
    load_env()
    if not os.environ.get("GENRANK_API_KEY"):
        raise Stop("GENRANK_API_KEY가 비어 있습니다. .env 파일을 열어 키를 넣고 저장하세요.")
    ans = answers(weeks)
    if not ans:
        raise Stop("GenRank: 읽을 수 있는 답변이 없습니다.")
    camps = cached("gocamping.json", campsites) if os.environ.get("GOCAMPING_API_KEY") else None
    report(ans, camps)


if __name__ == "__main__":
    try:
        main()
    except Stop as e:
        print("멈춤:", e)
        sys.exit(1)
