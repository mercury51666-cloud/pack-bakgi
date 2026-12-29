"""만든 사이트를 검사한다: python tests/test_site.py"""
import json, os, re, subprocess, sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent
subprocess.run([sys.executable, str(R / "scripts/build.py")], check=True, env=dict(os.environ, SITE_URL="https://example.test/pack"), capture_output=True)
S = R / "site"
pages = list(S.rglob("index.html"))
titles = set()
keys = [v.strip() for f in [R / ".env"] if f.exists() for l in f.read_text(encoding="utf-8-sig").splitlines() if "=" in l and l[0] != "#" for v in [l.split("=", 1)[1]] if v.strip()]
for p in pages:
    t = p.read_text(encoding="utf-8")
    title = re.search("<title>(.*?)</title>", t)[1]
    assert title not in titles, "제목 겹침 " + title
    titles.add(title)
    for need in ('name="description"', "og:image", 'rel="canonical"', "GenRank.com", "<h1>"):
        assert need in t, f"{p}: {need} 없음"
    for h in re.findall(r'(?:href|src)="([^"#]+)"', t):
        if re.match(r"https?:|tel:", h): continue
        f = (p.parent / h.split("?")[0]).resolve()
        assert (f / "index.html").exists() if f.is_dir() else f.exists(), f"{p}: 끊긴 링크 {h}"
for f in list(S.rglob("*")) + [R / "data/pack.json", R / "README.md"]:
    if f.is_file():
        b = f.read_bytes()
        assert not any(k.encode() in b for k in keys) and b"grk_" not in b, f"키가 들어 있음: {f}"
assert (S / "sitemap.xml").read_text(encoding="utf-8").count("<loc>") == len(pages)
js, py = (R / "src/core.js").read_text(encoding="utf-8"), (R / "scripts/build.py").read_text(encoding="utf-8")
assert "gravel:{v:[.15,.5]" in js and '("gravel", "v"): .5' in py and "pebble:{v:[.18,.6]" in js and '("pebble", "v"): .6' in py, "깊이 한계가 서로 다름"
# 한 화면에서 함께 쓰는 스크립트끼리 이름이 겹치면 뒤엣것이 앞엣것을 덮어쓴다
names = [(m, f) for f in ("core", "scene", "app") for m in re.findall(r"^(?:async )?(?:function|const|let) (\w+)", (R / f"src/{f}.js").read_text(encoding="utf-8"), re.M)]
seen = {}
for n, f in names:
    assert seen.setdefault(n, f) == f, f"{n}: {seen[n]}.js와 {f}.js에 겹침"
for f in ("field", "map"):  # 이 둘은 함수로 감싸 다른 스크립트와 이름이 섞이지 않게 한다
    assert "\n(()=>{" in (R / f"src/{f}.js").read_text(encoding="utf-8"), f"{f}.js가 감싸여 있지 않음"
assert "$('canvas')" not in "".join(f.read_text(encoding="utf-8") for f in (R / "src").glob("*.js")), "첫 화면에 그림판이 둘이라 어느 것인지 적어야 함"
sys.path.insert(0, str(R / "scripts"))
from collect import alias
for name, want in {"한려해상 학동": "학동", "연곡해변 솔향기캠핑장": "솔향기", "덕유산 덕유대3 야영장": "덕유대", "고창갯벌 오토캠핑&글램핑장": "고창갯벌", "자라섬 캠핑장": "자라섬"}.items():
    assert alias(name) == want, (name, alias(name))
from collect import REAL_PEG, REAL_WIND, linker
for t in ("바람재오토캠핑장", "시원한 강바람을 맞으며", "천안 산들바람 글램핑장", "바람 쐬러 가기 좋은"):
    assert not REAL_WIND.search(t), t
for t in ("바람이 강하게 불 수 있어", "강풍 예보를 확인", "겨울 바람 주의"):
    assert REAL_WIND.search(t), t
assert REAL_PEG.search("팩과 스트링을 튼튼하게") and not REAL_PEG.search("아이스팩을 챙기세요")
row = lambda i, n, a: {"contentId": i, "facltNm": n, "doNm": "", "sigunguNm": "", "addr1": a}
ln = linker([row("1", "별캠핑장", "강원 강릉시"), row("2", "별 캠핑장", "경기 파주시"), row("3", "달캠핑장", "강원 강릉시"), row("4", "달 캠핑장", "강원 강릉시")])
q = {"region": "강릉시", "question": {"slug": "places-campsites--gangneung", "text": "강릉 캠핑장 추천해 줘"}}
assert ln(q, "별캠핑장") == "1" and ln(q, "달캠핑장") is None and ln(q, "해캠핑장") is None, "지역 연결"
d = json.loads((R / "data/pack.json").read_text(encoding="utf-8"))
ids = {x["id"] for x in d["camps"]}
assert all(i in ids for q in d["questions"] for i, _ in q["c"])
for x in (S / "q").iterdir():
    t = (x / "index.html").read_text(encoding="utf-8")
    assert 'data-id="' in t, x
    lis = re.findall(r"<li[^>]*>.*?</li>", t, re.S)
    for li in lis:
        if "번 추천" in li:
            assert 'href="https://www.genrank.com/ko-kr/e/' in li, f"{x.name}: 추천 횟수 옆에 GenRank 링크가 없음"
# 페이지마다 설명이 다르고, 공유 그림이 실제로 있고, 질문 페이지끼리는 그림도 다르다
descs, ogs = {}, {}
for p in pages:
    t = p.read_text(encoding="utf-8")
    ds = re.search('name="description" content="(.*?)"', t)[1]
    og = re.search('property="og:image" content="https://example.test/pack/(.*?)"', t)[1]
    assert descs.setdefault(ds, p) == p, f"설명 겹침: {p}, {descs[ds]}"
    assert (S / og).is_file(), f"{p}: 공유 그림 없음 {og}"
    if p.parent.parent.name == "q":
        assert ogs.setdefault(og, p) == p, f"질문 공유 그림 겹침: {p}"
# 전국 밤 지도: 첫 화면에 적은 수와 지도에 세운 텐트 수가 같다
m = json.loads((S / "map.json").read_text(encoding="utf-8"))
known = [x for x in d["camps"] if "ai" in x and x["g"]]
assert len(m["c"]) == len(known) and f"{len(known)}곳 중" in (S / "index.html").read_text(encoding="utf-8"), (len(m["c"]), len(known))
assert all(0 <= v <= 1810 for v in m["d"]) and all(c[7] for c in m["c"]), "지도 자리나 GenRank 주소가 빠짐"
subprocess.run([sys.executable, str(R / "scripts/build.py")], check=True, capture_output=True)
print(f"{len(pages)}쪽 모두 통과")
