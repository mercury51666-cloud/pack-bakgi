"""배포한 사이트의 모든 주소를 실제로 열어 본다: python scripts/verify.py https://주소

site/pages.json에 적힌 주소마다 응답이 200인지, 제목이 그 주소의 것인지, 공유 그림이 있는지 본다.
결과는 GitHub Actions 실행 화면에 표로 남는다. 하나라도 틀리면 실패로 끝난다."""
import html, json, os, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

PAGES = json.loads((Path(__file__).resolve().parent.parent / "site" / "pages.json").read_text(encoding="utf-8"))
KIND = {"q": "GenRank.com 질문", "camp": "캠핑장", "ground": "바닥"}


def get(url, method="GET"):
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, method=method, headers={"User-Agent": "pack-bakgi-verify"}), timeout=20) as r:
                return r.status, r.read().decode("utf-8", "replace") if method == "GET" else ""
        except OSError as e:
            code = getattr(e, "code", 0)
            time.sleep(2 * (i + 1))
    return code, ""


def check(root, p):
    code, text = get(root + p["path"])
    title = re.search("<title>(.*?)</title>", text)
    if code != 200:
        return f"{p['path']}: 응답 {code}"
    if not title or html.unescape(title[1]) != p["title"]:
        return f"{p['path']}: 제목이 다름"
    if get(f"{root}/{p['image']}", "HEAD")[0] != 200:
        return f"{p['path']}: 공유 그림이 안 열림"


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    root = sys.argv[1].rstrip("/")
    with ThreadPoolExecutor(12) as pool:
        bad = [r for r in pool.map(lambda p: check(root, p), PAGES) if r]
    count = {}
    for p in PAGES:
        k = KIND.get(p["path"].split("/")[1], "첫 화면과 계산 방법")
        count[k] = count.get(k, 0) + 1
    lines = [f"### {root} 주소 {len(PAGES)}개를 열어 봄: " + (f"{len(bad)}개 실패" if bad else "모두 열림"), "", "| 종류 | 주소 수 |", "|---|---|", *(f"| {k} | {n} |" for k, n in count.items()), "", *(f"- {b}" for b in bad[:20])]
    print("\n".join(lines))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write("\n".join(lines) + "\n")
    sys.exit(bool(bad))


if __name__ == "__main__":
    main()
