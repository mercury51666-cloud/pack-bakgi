"""AI 답변과 고캠핑 자료를 받아 작품이 쓰는 data/pack.json을 만든다.  python scripts/collect.py

GenRank API 응답이 화면이 되기까지:
  1. check.answers()  GET /questions/{slug}/results?week=  의 responses[]를 질문과 주마다 모은다
  2. main()           responses[].entities[].name 을 고캠핑 캠핑장과 잇는다(linker). 몇 편에서 추천됐는지가 camp["ai"]["c"]
  3. main()           entities[].slug 는 camp["ai"]["e"]에 남아 "GenRank.com에서 보기" 링크가 된다
  4. questions()      질문마다 추천된 캠핑장과 횟수. 첫 화면 목록과 /q/ 페이지의 "AI n번 추천"
  5. REAL_PEG 등       response_text에서 팩과 바람을 말한 답변을 센다. 첫 화면의 "1,271편 중 15편"
  6. build.night_map() camp["ai"]가 있고 바닥을 아는 곳이 첫 화면 지도의 텐트가 된다
화면에 적힌 추천 횟수와 답변 수 가운데 손으로 적은 숫자는 없다. 새 주를 받으면 모두 다시 센다."""
import datetime as dt, json, os, re, sys
from collections import Counter, defaultdict
from pathlib import Path
import check as c

ROOT = c.ROOT
# 바람을 조심하라는 말만 센다. "시원한 바람", "바람재" 같은 이름은 빼야 한다
REAL_WIND = re.compile(r"강풍|돌풍|방풍|해풍 대비|바람이?\s?(다소\s?|매우\s?|더\s?)?(강|세|거세|거셀|매서)|바람\s?(대비|주의|세기)|바람을?\s?대비")
REAL_PEG = re.compile(r"(?<![가-힣])팩(을|과|이나|\s?고정)|단조\s?팩|데크\s?팩|팩\s?다운|텐트\s?(팩|고정)|스트링|말뚝")

# 답변이 대신 무슨 이야기를 하는지. 그 낱말이 나온 답변 수를 센다
TALK = {"예약": re.compile("예약"), "아이와 놀이": re.compile(r"아이(?!디|템|스|콘)|놀이|키즈"),
        "반려견": re.compile("애견|반려"), "전망과 풍경": re.compile(r"전망|경치|풍경|(?<![리터])뷰(?!티)|일몰|일출|노을|야경")}


def clean(s):
    s = re.sub(r"\(\[[^\]]*\]\([^)]*\)\)", "", s)
    s = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", s)
    s = re.sub(r"\[\d+\]|\*\*|^#+\s*|^[-*•]\s*", "", s.strip())
    return re.sub(r"\s+", " ", s).strip()


def alias(name):
    """답변 속 문장을 찾을 때 쓸 이름: 흔한 말을 뺀 마지막 낱말 (한려해상 학동 -> 학동)"""
    s = re.sub(r"국립공원|오토캠핑장|오토캠핑리조트|캠핑장|야영장|자동차|글램핑|카라반|관광지|애견전용|애견|[&()]", " ", name)
    words = [re.sub(r"\d+$", "", w) for w in s.split()]
    words = [w for w in words if len(w) > 1 and w not in ("오토캠핑", "캠핑", "럭셔리")]
    return words[-1] if words else name


def place(s):
    """고캠핑 입지를 화면 풍경 하나로: 바다 s, 물가 w, 도심 c, 산 m, 숲 f"""
    return next((k for k, words in (("s", "해변|섬"), ("c", "도심"), ("w", "호수|강"), ("m", "산|계곡"), ("f", "숲")) if re.search(words, s)), "")


def flat(s):
    return re.sub(r"[^0-9a-z가-힣]", "", re.sub(r"\(.*?\)", "", s.lower()))


def linker(rows):
    """AI가 말한 이름 -> 고캠핑 번호. 전국 질문은 손으로 만든 표만 쓰고,
    지역 질문은 그 지역 안에서 이름이 똑같은 곳이 하나뿐일 때와 손으로 확인한 표만 잇는다."""
    read = lambda n: json.loads((ROOT / "data" / n).read_text(encoding="utf-8"))
    hand, local, seen = read("matches.json"), read("matches_region.json"), {}

    def link(a, name):
        if not a["region"]:
            return hand.get(name)
        slug = a["question"]["slug"].split("--")[1]
        key = f"{slug}|{name}"
        if key not in seen:
            rg = a["question"]["text"].split()[0]
            same = [r["contentId"] for r in rows if flat(r["facltNm"]) == flat(name) and rg in r["doNm"] + r["sigunguNm"] + r["addr1"]]
            seen[key] = local.get(key) or (same[0] if len(same) == 1 else None)
        return seen[key]
    return link


def quotes(name, ans):
    key, out, seen = alias(name), [], set()
    for a in sorted(ans, key=lambda a: a["week"], reverse=True):
        if a["model_id"] in seen or name not in [e["name"] for e in a["entities"]]:
            continue
        found = []
        for line in a["response_text"].splitlines():
            line = line.strip()
            t = clean(line)
            if t.find(key) > 45:  # 다른 곳 이야기로 시작하면 이 캠핑장이 나오는 문장부터
                t = next((x for x in re.split(r"(?<=[.!?])\s+", t) if key in x), t)
                if t.find(key) > 60:
                    continue
            if key in t and not line.startswith("|") and t.count(" | ") == 0 and 25 <= len(t):
                found.append({"t": t if len(t) <= 170 else t[:168].rsplit(" ", 1)[0] + "…", "m": a["model_id"],
                            "w": a["week"], "q": a["question"]["slug"], "qt": a["question"]["text"]})
        if found:  # 이 캠핑장 이름으로 시작하는, 더 자세한 문장을 고른다
            seen.add(a["model_id"])
            out.append(min(found, key=lambda q: (q["t"].find(key) > 25, -len(q["t"]))))
    return out[:3]


def said_wind(hit, n):
    """바람이나 팩을 조심하라고 한 문장. 팩을 말한 문장부터, 같은 문장은 한 번만"""
    out = {}
    for p in (REAL_PEG, REAL_WIND):
        for a in hit:
            for s in c.sentences(a["response_text"], p):
                t = clean(s)
                if "|" not in t and 20 <= len(t) <= 220:
                    out.setdefault(t, {"t": t, "m": a["model_id"], "w": a["week"], "q": a["question"]["slug"], "qt": a["question"]["text"]})
    return list(out.values())[:n]


def questions(ans, asked, said, ok):
    """질문마다 AI가 추천한 캠핑장을 많이 나온 순서로 모은다."""
    out = {}
    for a in ans:
        q = out.setdefault(a["question"]["slug"], {"s": a["question"]["slug"], "t": a["question"]["text"], "r": a["region"], "a": 0, "peg": 0, "wind": 0})
        q["a"] += 1
        q["peg"] += bool(REAL_PEG.search(a["response_text"]))
        q["wind"] += bool(REAL_WIND.search(a["response_text"]))
    for s, q in out.items():
        q["n"] = len(said[s])
        q["c"] = [[i, n] for i, n in asked[s].most_common() if i in ok]
    return list(out.values())


KEEP = ["contentId", "facltNm", "doNm", "sigunguNm", "addr1", "tel", "mapX", "mapY", "induty", "manageSttus", "lctCl", *c.BOTTOM]
SNAP = ROOT / "data" / "gocamping.json"


def campsites():
    """고캠핑은 해외에 있는 GitHub 컴퓨터에서 연결되지 않을 때가 있다. 그때는 마지막으로 받아 둔 목록(data/gocamping.json)을 쓴다."""
    try:
        if not os.environ.get("GOCAMPING_API_KEY"):
            raise c.Stop("GOCAMPING_API_KEY가 비어 있습니다.")
        rows = c.cached("gocamping.json", c.campsites)
        if len(rows) < 2000:
            raise c.Stop(f"고캠핑 자료가 {len(rows)}곳뿐입니다.")
    except c.Stop as e:
        if not SNAP.exists():
            raise
        snap = json.loads(SNAP.read_text(encoding="utf-8"))
        print(f"{e} {snap['date']}에 받아 둔 고캠핑 목록을 씁니다.")
        if os.environ.get("GITHUB_ACTIONS"):
            print(f"::notice title=고캠핑 저장본 사용::{e} {snap['date']}에 받아 둔 목록을 씁니다.")
        return [dict(zip(KEEP, r)) for r in snap["rows"]]
    rows = [{k: str(r.get(k) or "") for k in KEEP} for r in rows]
    new = [list(r.values()) for r in rows]
    if not SNAP.exists() or json.loads(SNAP.read_text(encoding="utf-8"))["rows"] != new:
        SNAP.write_text(json.dumps({"date": dt.date.fromtimestamp((c.RAW / "gocamping.json").stat().st_mtime).isoformat(), "rows": new}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return rows


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    c.load_env()
    if not os.environ.get("GENRANK_API_KEY"):
        raise c.Stop("GENRANK_API_KEY가 비어 있습니다. .env 파일에 키를 넣으세요.")
    ans = c.answers(4, True)
    if len(ans) < 40:
        raise c.Stop(f"답변이 {len(ans)}편뿐이라 만들지 않습니다. 이전 자료를 그대로 씁니다.")
    rows = campsites()
    link = linker(rows)
    named, slugs, asked = defaultdict(dict), {}, defaultdict(Counter)  # 캠핑장 -> 답변들, 이름 -> 주소, 질문 -> 캠핑장
    said = defaultdict(set)
    for i, a in enumerate(ans):
        q, ids = a["question"]["slug"], set()
        for x in a["entities"]:
            said[q].add(x["name"])
            cid = link(a, x["name"])
            if cid:
                ids.add(cid)
                named[cid].setdefault(x["name"], []).append(i)
                slugs.setdefault((cid, x["name"]), x["slug"])
        asked[q].update(ids)
    camps = []
    for r in rows:
        if not re.search("일반야영장|자동차야영장", r.get("induty", "")) or r.get("manageSttus") != "운영":
            continue
        try:
            lat, lon = round(float(r["mapY"]), 3), round(float(r["mapX"]), 3)
        except (KeyError, ValueError):
            continue
        if not (32 < lat < 39.5 and 124 < lon < 132.5):
            continue
        g = [int(r.get(k) or 0) for k in c.BOTTOM]
        camp = {"id": r["contentId"], "n": r["facltNm"].strip(), "r": f'{r["doNm"]} {r["sigunguNm"]}'.strip(), "y": lat, "x": lon, "g": g if any(g) else 0}
        if place(r.get("lctCl") or ""):
            camp["l"] = place(r["lctCl"])
        if r["contentId"] in named:
            mine = named[r["contentId"]]
            es = sorted(mine, key=lambda n: -len(mine[n]))
            hit = [ans[i] for i in sorted({i for v in mine.values() for i in v})]
            if hit:
                qs = [q for e in es for q in quotes(e, [ans[i] for i in mine[e]])]
                camp["ai"] = {"c": len(hit), "n": sum(bool(REAL_WIND.search(a["response_text"]) or REAL_PEG.search(a["response_text"])) for a in hit),
                              "e": [[e, slugs[r["contentId"], e]] for e in es], "q": list({q["m"]: q for q in qs}.values())[:3]}
                camp["ai"]["wq"] = said_wind(hit, 2)
                camp["addr"], camp["tel"] = r.get("addr1", "").strip(), r.get("tel", "").strip()
        camps.append(camp)
    models = {}
    for f in (c.RAW / "genrank").glob("*/*.json"):
        models.update({m["model_id"]: m["name"] for m in json.loads(f.read_text(encoding="utf-8"))["models"]})
    weeks = sorted({a["week"] for a in ans})
    data = {"weeks": [weeks[0], weeks[-1]], "answers": len(ans), "models": models,
            "wind": sum(bool(REAL_WIND.search(a["response_text"])) for a in ans),
            "peg": sum(bool(REAL_PEG.search(a["response_text"])) for a in ans),
            "talk": {k: sum(bool(p.search(a["response_text"])) for a in ans) for k, p in TALK.items()},
            "windQuotes": said_wind(ans, 6),
            "questions": questions(ans, asked, said, {x["id"] for x in camps}), "camps": camps}
    (ROOT / "data" / "pack.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    ai = [x for x in camps if "ai" in x]
    print(f"캠핑장 {len(camps)}곳(바닥 있음 {sum(bool(x['g']) for x in camps)}), AI 추천 연결 {len(ai)}곳(바닥 있음 {sum(bool(x['g']) for x in ai)}), 문장 없음 {[x['n'] for x in ai if not x['ai']['q']]}")
    print(f"답변 {data['answers']}편, 바람 {data['wind']}, 팩 {data['peg']}")


if __name__ == "__main__":
    try:
        main()
    except c.Stop as e:
        print("멈춤:", e)
        if os.environ.get("GITHUB_ACTIONS"):  # 실행 기록 첫 화면에 이유를 남긴다
            print(f"::warning title=새 답변을 받지 못해 지난 자료를 씁니다::{e}")
        sys.exit(1)
