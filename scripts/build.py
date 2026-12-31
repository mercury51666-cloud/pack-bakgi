"""data/pack.json으로 site/ 폴더의 정적 사이트를 만든다. 키가 필요 없다.

만드는 주소. 주소마다 index.html이 따로 있고, <title>, meta description, og:title, og:image가 모두 다르다.
  /                     index()      전국 밤 지도
  /q/{질문 slug}/        ask_page()   GenRank.com 질문마다 한 쪽
  /camp/{고캠핑 번호}/    camp_page()  AI가 추천한 캠핑장마다 한 쪽
  /ground/{바닥}/        kind_page()  잔디, 파쇄석, 데크, 자갈, 맨흙
  /basis/               basis()      계산 방법과 출처
제목, 설명, 공유 그림은 주소마다 meta.py가 정하고, head()가 <head>에 적는다.

  python scripts/build.py              내 컴퓨터에서 보기
  SITE_URL=https://주소 python scripts/build.py   배포용(사이트맵과 공유 그림 주소에 쓴다)
"""
import hashlib, html, json, math, random, re, shutil, sys, urllib.parse
from pathlib import Path
import meta

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "site"
URL = meta.URL
GR = "https://www.genrank.com/ko-kr/"
KINDS = ["turf", "gravel", "deck", "pebble", "soil"]
KN = dict(zip(KINDS, ["잔디", "파쇄석", "데크", "자갈", "맨흙"]))
PN = {"v": "기본 V팩", "f": "단조팩 30cm", "d": "데크팩"}
# 버티는 돌풍 = 루트(팩의 힘 × 바닥 × 깊이² ÷ load). 근거와 한계는 basis 페이지에 공개한다.
RULE = {"peg": {"v": 16, "f": 44, "d": 40}, "ground": {"turf": 1, "soil": 1, "gravel": .8, "pebble": .5, "deck": 1}, "load": .15, "wet": .7}
MAXD = {("gravel", "v"): .5, ("pebble", "v"): .6}  # src/app.js의 FIT와 같은 값
GUIDE = {
    "turf": "잔디 밑은 흙이라 대부분의 팩이 잘 들어가요. 바람이 약하면 텐트에 딸려 온 V팩으로도 되고, 비 온 뒤에는 땅이 물러져 긴 팩이 필요해요.",
    "gravel": "잘게 부순 돌을 깐 바닥이에요. 얇은 V팩은 돌에 걸려 휘기 쉬워서, 길고 단단한 단조팩을 망치로 박아야 해요.",
    "deck": "나무 판자 바닥이라 땅에 박는 팩은 쓸 수 없어요. 판자 틈에 끼우는 데크팩을 챙기고, 판자 틈 간격은 캠핑장에 물어보세요.",
    "pebble": "둥근 돌이 굴러서 팩이 헐거워지기 쉬워요. 긴 단조팩을 깊이 박고 큰 돌로 눌러 두면 도움이 돼요.",
    "soil": "국립공원 야영장에 많은 바닥이에요. 팩은 잘 들어가지만 비가 오면 약해지고, 겨울에는 얼어서 긴 팩이 안 들어갈 수 있어요.",
}
e = lambda s: html.escape(str(s))


def hold(peg, kind):
    if (kind == "deck") != (peg == "d"):
        return 0
    d = MAXD.get((kind, peg), 1)
    return math.floor(math.sqrt(RULE["peg"][peg] * RULE["ground"][kind] * d * d / RULE["load"]))


def ent(slug):
    return GR + "e/" + urllib.parse.quote(slug)


def seen(x, text):
    """숫자 옆에 다는 링크: 그 숫자가 나온 GenRank.com의 캠핑장 페이지"""
    return f'<a class="gl" href="{ent(x["ai"]["e"][0][1])}" aria-label="{e(x["n"])}, {e(text)}, GenRank.com에서 보기">{e(text)}, <span>GenRank.com에서 보기</span></a>'


def head(m, base, path, extra=""):
    """m은 meta.py가 주소마다 따로 정한 제목, 설명, 공유 그림"""
    return f"""<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
{meta.tags(m, path, base)}
<meta name="theme-color" content="#16211c"><link rel="icon" href="{base}icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=IBM+Plex+Sans+KR:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{base}app.css">{MISS}{extra}</head>"""


def foot(base, d):
    return f"""<footer class="foot"><p id="old" class="old" hidden></p><p>출처: <a href="{GR}c/places-campsites">GenRank.com</a> AI 답변 {d['weeks'][0]}~{d['weeks'][1]} 주 측정, <a href="https://gocamping.or.kr/">한국관광공사 고캠핑</a> 바닥 정보, <a href="https://open-meteo.com/">Open-Meteo</a> 바람 예보(CC BY 4.0)</p>
<p><a href="{base}basis/">버티는 바람을 어떻게 계산했나요</a> · 결과는 추정이며 안전을 보장하지 않아요. 강풍 예보가 있으면 캠핑을 미루세요.</p></footer>"""


# 연결이 끊겨 스크립트 하나를 놓치면 화면이 반만 움직인다. 그때는 한 번만 자동으로 다시 연다
MISS = "<script>function miss(){try{if(!sessionStorage.miss){sessionStorage.miss=1;location.reload()}}catch{}}</script>"


def stamp(text):
    """app.css와 스크립트 주소에 내용의 지문을 붙인다. 다시 찾아온 사람에게 예전 파일이 섞여 나오지 않게 한다"""
    return re.sub(r'((?:href|src)=")([./]*)(app\.css|\w+\.js)"', lambda m: f'{m[1]}{m[2]}{m[3]}?v={hashlib.md5((ROOT / "src" / m[3]).read_bytes()).hexdigest()[:8]}"' + (' onerror="miss()"' if m[3].endswith(".js") else ""), text)


def write(path, text):
    f = OUT / path
    text = stamp(text) if path.endswith(".html") else text
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(text, encoding="utf-8", newline="\n")


def page(path, m, body, d, ld=None):
    base = "../" * path.count("/")
    extra = f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>' if ld else ""
    write(path + "index.html", head(m, base, path, extra) + f"""<body><main class="app page"><div class="info">
<div class="meta"><a href="{base or './'}">팩 박기</a></div>{body}{foot(base, d)}</div></main></body></html>""")


def table(kinds, counts=None):
    rows = ""
    for k in kinds:
        pegs = ["d"] if k == "deck" else ["f", "v"]
        n = f" {counts[k]}면" if counts else ""
        rows += f"<tr><td>{KN[k]}{n}</td><td>" + "<br>".join(f"{PN[p]}{' (끝까지 안 들어감)' if MAXD.get((k, p)) else ''}" for p in pegs) + "</td><td>" + "<br>".join(f"약 {hold(p, k)}m/s" for p in pegs) + "</td></tr>"
    return f"<table><thead><tr><th>바닥</th><th>팩</th><th>버티는 돌풍(추정)</th></tr></thead><tbody>{rows}</tbody></table>"


def stone(i):
    """부순 돌 하나. 크기와 각이 제각각이지만 만들 때마다 같은 모양이 나오게 난수 씨앗을 고정한다"""
    r = random.Random(i)
    x, y = (i % 25) * 15 + r.uniform(-5, 5), 79 + i // 25 * 10 + r.uniform(-3, 3)
    pts = " ".join(f"{x + math.cos(a) * z * 1.15:.0f},{y + math.sin(a) * z:.0f}" for a in sorted(r.uniform(0, 6.28) for _ in range(6)) for z in [r.uniform(5.5, 9.5)])
    return f'<polygon points="{pts}" fill="{r.choice(["#b9b8ae", "#99978d", "#cbc9bd", "#86847b", "#a8a498"])}"/>'


TOP, CM = 74, 3.6  # 단면 그림에서 땅이 시작하는 높이와 1cm의 길이


def earth(k):
    """땅을 자른 면. 가로 360"""
    return {
        "turf": '<path d="M0 74h360v126H0z" fill="#5a4029"/><path d="M0 74h360v13H0z" fill="#4d7032"/><path d="M0 74' + "".join(f"l3 -{7 + i % 3 * 3}l3 {7 + i % 3 * 3}" for i in range(60)) + 'z" fill="#7da04a"/>',
        "soil": '<path d="M0 74h360v126H0z" fill="#6b4c31"/><path d="M0 74h360v7H0z" fill="#8d6a47"/>' + "".join(f'<circle cx="{(i * 83) % 352 + 4}" cy="{96 + (i * 37) % 96}" r="{1.5 + i % 3}" fill="#8d6a47"/>' for i in range(26)),
        "gravel": '<path d="M0 74h360v126H0z" fill="#5a4a38"/><path d="M0 74h360v62H0z" fill="#4c4a45"/>' + "".join(stone(i) for i in range(150)),
        "pebble": '<path d="M0 74h360v126H0z" fill="#3f3a33"/>' + "".join(f'<ellipse cx="{(i % 10) * 40 + (i // 10 % 2) * 20}" cy="{84 + i // 10 * 21}" rx="{18 - i % 3}" ry="{10 - i % 2}" fill="{["#a69f91", "#857f73", "#bdb6a7"][(i * 5 + i // 10) % 3]}"/>' for i in range(60)),
        "deck": '<path d="M0 90h360v110H0z" fill="#141d19"/><path d="M40 90v110M320 90v110M180 90v110" stroke="#5c3f26" stroke-width="16"/>' + "".join(f'<path d="M{i * 52 - 8} 74h47v16h-47z" fill="{["#b97f49", "#a9713d", "#c58b54"][i % 3]}"/>' for i in range(8)),
    }[k]


def stake(k, p, x):
    """땅에 박힌 팩과 줄. 팩 길이(V팩 18cm, 단조팩 30cm)와 들어가는 깊이(MAXD)를 같은 비율로 그린다"""
    if k == "deck" and p == "v":  # 판자에는 안 박혀서 위에 눕는다
        return f'<g transform="translate({x - 34} 66) rotate(84)"><path d="M-6 0h12l-2 -53-4 -12-4 12z" fill="#d5dcd7"/></g>'
    if k == "deck":  # 판자 틈에 건다
        x = round((x + 5) / 52) * 52 - 11
        return f'<path d="M{x} 66L{x + 92} 0" stroke="#ea5a2f" stroke-width="3"/><circle cx="{x}" cy="62" r="8" fill="none" stroke="#e3b94f" stroke-width="5"/><path d="M{x} 70v34M{x - 10} 104h20" stroke="#e3b94f" stroke-width="5"/>'
    sink, size = MAXD.get((k, p), 1), {"v": 18, "f": 30}[p] * CM
    lean = 24 if sink < 1 else 12  # 돌에 걸린 V팩은 더 기운다
    y = TOP - size * math.cos(math.radians(lean)) * (1 - sink) - (4 if sink == 1 else 0)
    body = f'<path d="M-6 0h12l-2 {size - 12:.0f}-4 12-4-12z" fill="#d5dcd7"/><path d="M0 4v{size - 14:.0f}" stroke="#7d8983" stroke-width="2"/>' if p == "v" else f'<path d="M0 0v{size:.0f}" stroke="#c3cbc6" stroke-width="7"/><path d="M-11 0h22M0 9h11" stroke="#c3cbc6" stroke-width="7"/>'
    return f'<path d="M{x} {y + 6:.0f}L{x + 92} 0" stroke="#ea5a2f" stroke-width="3"/><g transform="translate({x} {y:.0f}) rotate({lean})">{body}</g>'


def dig(k, n=0):
    """바닥 하나를 잘라 기본 V팩과 그 바닥에 맞는 팩을 나란히 박아 본 그림"""
    own, s = "d" if k == "deck" else "f", MAXD.get((k, "v"), 1)
    a = (PN["v"], "판자에 안 들어가요" if k == "deck" else "끝까지 들어가요" if s == 1 else "돌에 걸려 " + ("절반만" if s == .5 else "반쯤만") + " 들어가요", hold("v", k))
    b = (PN[own], "판자 틈에 걸어요" if k == "deck" else "끝까지 들어가요", hold(own, k))
    cell = lambda t, c: f'<p class="{c}"><span>{t[0]}</span><b>{f"약 {t[2]}<small>m/s</small>" if t[2] else "못 박음"}</b><em>{t[1]}</em></p>'
    return f'''<figure class="dig">{f"<h3>{KN[k]} {n}면</h3>" if n else ""}<svg viewBox="0 0 360 200" role="img" aria-label="{KN[k]} 바닥 단면. {a[0]}은 {a[1]}, {b[0]}은 {b[1]}">{earth(k)}{stake(k, "v", 58)}{stake(k, own, 238)}</svg><figcaption>{cell(a, "bad" if a[2] < 8 else "")}{cell(b, "")}</figcaption></figure>'''


def strata(ai, base="./"):
    """첫 화면에서는 지도 아래로 이어지고, 질문 페이지에서는 그 질문의 답에 나온 캠핑장만 세는 땅. 왼쪽부터 추천 캠핑장이 많은 바닥 순서이고, 고른 팩이 실제 깊이로 박혀 있다"""
    n = {k: sum(1 for x in ai if x["g"] and known(x)[0][0] == k) for k in KINDS}
    out = ""
    for k in sorted([k for k in KINDS if n[k]], key=lambda k: -n[k]):
        own = "d" if k == "deck" else "f"
        lim = lambda p: f"{hold(p, k)}<u>m/s</u>" if hold(p, k) else "못 박음"
        out += f'''<a href="{base}ground/{k}/" data-k="{KINDS.index(k)}" style="flex-grow:{n[k]}"><span class="cut"><svg viewBox="0 24 360 156" aria-hidden="true"><g id="e-{k}">{earth(k)}</g><use href="#e-{k}" x="360"/><use href="#e-{k}" x="-360"/><g class="pv">{stake(k, "v", 180)}</g><g class="po">{stake(k, own, 180)}</g></svg></span><b>{KN[k]}</b><span class="lim"><em class="pv{" bad" if hold("v", k) < 8 else ""}">{lim("v")}</em><em class="po">{lim(own)}</em></span><small>{n[k]}곳</small></a>'''
    if not out:
        return ""
    return f'''<div class="strata"><p class="cap">그 땅을 잘라 보면 <small>숫자는 버티는 돌풍(추정)</small></p><div class="cuts">{out}</div></div>'''


def known(x):
    return sorted([(k, n) for k, n in zip(KINDS, x["g"] or []) if n], key=lambda t: -t[1])


def ask_link(q):
    """추천 횟수가 나온 GenRank.com 질문 페이지"""
    return f'<a class="gq" href="{GR}q/{q[0]}">{e(q[1])}</a>'


def link_asks(d):
    """캠핑장마다 어느 질문의 답에서 추천됐는지 이어 둔다: [질문 주소, 질문, 추천 횟수], 많은 순서로 셋"""
    asks = {}
    for q in d["questions"]:
        for i, n in q["c"]:
            asks.setdefault(i, []).append([q["s"], q["t"], n])
    for x in d["camps"]:
        if "ai" in x:
            x["ai"]["in"] = sorted(asks[x["id"]], key=lambda q: -q[2])[:3]


def quote(q, d):
    return f'<blockquote>{e(q["t"])}</blockquote><p class="src">{e(d["models"].get(q["m"], q["m"]))}, {q["w"]} 주 측정 · 질문 <a href="{GR}q/{q["q"]}">{e(q["qt"])}</a></p>'


def camp_page(x, d):
    ks, a = known(x), x["ai"]
    n = a["n"]
    best = ""
    if ks:
        best = " · ".join(f"{KN[k]} {c}면" for k, c in ks)
        lead = f"고캠핑에 적힌 {x['n']}의 바닥은 {best}이에요. 예약한 자리의 바닥에 맞는 팩을 챙기세요."
        mid = "".join(dig(k, c) + f"<p>{e(GUIDE[k])}</p>" for k, c in ks)
    else:
        lead = f"고캠핑에 {x['n']}의 바닥 정보가 없어요. 예약한 자리의 바닥을 캠핑장에 물어본 뒤 직접 골라 보세요."
        mid = table(KINDS)
    tel = "".join(c for c in x.get("tel", "") if c.isdigit() or c == "-")
    info = f"<p>{e(x.get('addr') or x['r'])}" + (f' · <a href="tel:{tel}">{e(tel)}</a>' if tel else "") + "</p>"
    links = "GenRank.com " + ", ".join(f'<a href="{ent(s)}">{e(nm)}</a>' for nm, s in a["e"])
    body = f"""<h1>{e(x['n'])} 바닥과 텐트 팩</h1><p>{e(lead)}</p>{info}
<a class="cta" href="../../?camp={x['id']}">오늘 밤 바람에 팩 박아 보기</a>
<h2>{"바닥을 잘라 보면" if ks else "바닥별로 맞는 팩"}</h2><p class="src">{"아래 숫자는 버티는 돌풍 추정값이에요. " if ks else ""}<a href="../../basis/">어떻게 계산했나요</a></p>{mid}
<h2>AI는 이곳의 바람과 팩을 말했을까</h2><p class="fact">{f"추천 답변 {a['c']}편 중 {n}편이 말했어요" if n else f"추천 답변 {a['c']}편 모두 말하지 않았어요"}</p><p class="src">이 숫자의 출처: {links}<br>추천이 나온 질문: {", ".join(f"{ask_link(q)} {q[2]}편" for q in a["in"])}</p>{''.join(quote(q, d) for q in a['wq'])}
{'<h2>AI가 대신 한 말</h2>' if a['q'] else ''}{''.join(quote(q, d) for q in a['q'])}"""
    ld = {"@context": "https://schema.org", "@type": "Campground", "name": x["n"], "address": x.get("addr") or x["r"], "geo": {"@type": "GeoCoordinates", "latitude": x["y"], "longitude": x["x"]}}
    page(f"camp/{x['id']}/", meta.camp(x["id"], x["n"], best, ks[0][0] if ks else ""), body, d, ld)


def kind_page(k, d, ai):
    here = sorted([x for x in ai if k in dict(known(x))], key=lambda x: -dict(known(x))[k])
    total = sum(1 for x in d["camps"] if x["g"] and x["g"][KINDS.index(k)])
    peg = "d" if k == "deck" else "f"
    items = "".join(f'<li class="two"><a href="../../camp/{x["id"]}/"><span>{e(x["n"])}</span><small>{dict(known(x))[k]}면</small></a>{seen(x, f"AI 답변 {x['ai']['c']}편에서 추천")}<span class="from">추천이 나온 질문: {ask_link(x["ai"]["in"][0])}</span></li>' for x in here[:40])
    body = f"""<h1>{KN[k]} 캠핑장, 어떤 팩을 챙길까</h1><p>{e(GUIDE[k])}</p>{dig(k)}<p class="src">버티는 돌풍 추정값이에요. <a href="../../basis/">어떻게 계산했나요</a></p>
<a class="cta" href="../../?ground={k}">{KN[k]} 바닥에 팩 박아 보기</a>
<h2>AI가 추천한 {KN[k]} 캠핑장</h2><p>고캠핑에 {KN[k]} 자리가 적힌 텐트 캠핑장은 {total:,}곳이고, 그중 {len(here)}곳을 <a href="{GR}c/places-campsites">AI가 추천</a>했어요.{" 자리가 많은 40곳이에요." if len(here) > 40 else ""}</p><ul class="links">{items}</ul>"""
    page(f"ground/{k}/", meta.kind(k, KN[k], PN[peg]), body, d)


def basis(d):
    w = "".join(quote(q, d) for q in d["windQuotes"])
    nat, loc = [q for q in d["questions"] if not q["r"]], [q for q in d["questions"] if q["r"]]
    qs = "".join(f'<li><a href="{GR}q/{q["s"]}">{e(q["t"])}</a> {q["a"]}편</li>' for q in nat) + "<li>지역 질문 " + ", ".join(f'<a href="{GR}q/{q["s"]}">{e(q["t"].split()[0])}</a>' for q in loc) + f" {sum(q['a'] for q in loc):,}편</li>"
    kn, st = stones([x for x in d["camps"] if "ai" in x])
    al, als = stones(d["camps"])
    body = f"""<h1>버티는 바람을 어떻게 계산했나요</h1>
<p>팩이 버티는 돌풍은 <strong>추정값</strong>이에요. 텐트 크기, 땅 상태, 줄 각도에 따라 크게 달라지니 어느 팩이 더 나은지 비교하는 데 쓰세요.</p>
<h2>실험에서 가져온 값</h2><p>한 하이킹 사이트가 저울로 팩을 당겨 보니, 15도로 세운 팩은 16kg에서 빠졌고 45도로 눕힌 팩은 8kg에서 빠졌어요. 이 16kg을 끝까지 박은 V팩의 힘으로 잡았어요. <a href="https://slowerhiking.com/shelter/tent-stakes-for-backpacking-what-you-need-to-know">실험 글 보기</a></p>
<h2>우리가 정한 값</h2><ul><li>팩 하나가 받는 텐트 천은 2.5제곱미터로 보고, 바람 힘은 풍속의 제곱에 비례한다고 계산해요. 돌풍 10m/s면 약 15kg이에요.</li>
<li>버티는 힘은 박힌 깊이의 제곱에 비례한다고 봐요. 그래서 30cm 단조팩은 18cm V팩의 약 2.8배인 44kg으로 잡았어요.</li>
<li>파쇄석은 흙의 80%, 자갈은 50%로 잡고, 돌 바닥에서 V팩은 절반쯤만 들어간다고 봐요.</li><li>데크팩은 40kg으로 잡았어요. 실제로는 판자 상태에 따라 달라요.</li><li>밤 9시보다 12시간 앞부터 아침까지 비가 5mm 넘게 오면(영하의 눈은 제외) 잔디와 맨흙의 힘을 70%로 낮춰요.</li></ul>{table(KINDS)}
<h2>바람 예보</h2><p>Open-Meteo의 시간별 돌풍을 밤 9시부터 아침 6시까지 써요. 땅에서 10m 높이의 값이라 나무나 건물에 가린 자리는 더 약할 수 있어요. 강풍주의보 밤은 육지 기준(순간풍속 20m/s)에 맞춘 연습용 바람이에요.</p>
<h2>AI 답변을 세는 방법</h2><p>GenRank.com이 {d['weeks'][0]}~{d['weeks'][1]} 주에 모은 <a href="{GR}c/places-campsites">캠핑장 추천 답변 {d['answers']:,}편</a>에서 팩을 챙기라는 말({d['peg']}편)과 바람을 조심하라는 말({d['wind']}편)을 찾아요. "시원한 강바람" 같은 말과 바람이 들어간 이름은 세지 않아요. 예약, 아이, 전망, 반려견은 그 낱말이 한 번이라도 나온 답변을 셌어요. 질문이 바람이나 팩을 묻지는 않았어요. 그래서 AI가 틀렸다는 뜻이 아니라, 묻지 않으면 거의 알려 주지 않는다는 뜻이에요.</p><ul>{qs}</ul>
<h2>돌이나 판자 자리뿐인 곳</h2><p>AI가 추천한 텐트 캠핑장 가운데 고캠핑에 바닥이 적힌 곳은 {kn}곳이고, 잔디나 맨흙 자리가 하나도 없는 곳이 {st}곳({st / kn * 100:.0f}%)이에요. 전국의 텐트 캠핑장 {al:,}곳으로 봐도 {als / al * 100:.0f}%라서, AI가 나쁜 곳을 골랐다는 뜻은 아니에요. 바닥이 적히지 않은 곳은 빼고 셌어요.</p>
<h2>팩과 바람을 말한 답변</h2>{w or '<p>한 편도 없었어요.</p>'}
<h2>캠핑장 연결</h2><p>이름이 같아도 다른 곳일 수 있어서, 전국 질문은 이름과 지역을 사람이 대조한 표로만 이어요. 지역 질문은 그 지역 안에서 이름이 똑같은 곳이 하나뿐일 때 잇고, 이름이 조금 다른 곳은 주소를 보고 사람이 확인했어요. 확실하지 않은 곳은 잇지 않아요.</p>"""
    page("basis/", meta.basis(), body, d)


def stones(ai):
    """바닥을 아는 추천 캠핑장 수, 그중 잔디나 맨흙 자리가 없는 곳의 수"""
    ks = [dict(known(x)) for x in ai if x["g"]]
    return len(ks), sum(not ({"turf", "soil"} & set(k)) for k in ks)


def shown(q, camps):
    """마당에 세울 캠핑장: 바닥을 아는 곳 먼저, 많이 추천된 순서로 12곳"""
    xs = [(camps[i], n) for i, n in q["c"]]
    return sorted(xs, key=lambda t: (not t[0]["g"], -t[1]))[:12]


def topic(q):
    return f"{q['t'].split()[0]} 캠핑장" if q["r"] else {"travel-parks-best-general-2": "국립공원 야영장", "campsites-best-general": "시설 좋은 캠핑장", "campsites-best-general-2": "아이와 갈 캠핑장",
            "campsites-best-general-5": "애견 동반 캠핑장", "campsites-best-general-6": "예약 어려운 캠핑장"}.get(q["s"], "캠핑장")


GROUND_ART = {
    "turf": '<path d="M0 62h100v14H0z" fill="#3d5a2b"/><path d="M4 62l3-7 3 7M20 62l3-8 3 8M72 62l3-8 3 8M88 62l3-7 3 7" fill="#7da04a"/>',
    "gravel": '<path d="M0 62h100v14H0z" fill="#5d5a54"/><g fill="#b9b8ae"><circle cx="8" cy="65" r="4"/><circle cx="21" cy="67" r="5"/><circle cx="35" cy="65" r="4"/><circle cx="48" cy="67" r="5"/><circle cx="62" cy="65" r="4"/><circle cx="76" cy="67" r="5"/><circle cx="91" cy="65" r="4"/></g>',
    "deck": '<path d="M0 62h100v9H0z" fill="#b97f49"/><path d="M18 62v9M38 62v9M58 62v9M78 62v9" stroke="#2c1c10" stroke-width="2.5"/><path d="M10 71v5M90 71v5" stroke="#6b482b" stroke-width="6"/>',
    "pebble": '<path d="M0 62h100v14H0z" fill="#4a453e"/><g fill="#a69f91"><ellipse cx="13" cy="66" rx="10" ry="5"/><ellipse cx="37" cy="67" rx="11" ry="5"/><ellipse cx="62" cy="66" rx="10" ry="5"/><ellipse cx="86" cy="67" rx="11" ry="5"/></g>',
    "soil": '<path d="M0 62h100v14H0z" fill="#7a5a3d"/><path d="M0 63h100" stroke="#a5825c" stroke-width="2"/>',
    "": '<path d="M0 63h100" stroke="#6d7b6f" stroke-width="2" stroke-dasharray="4 5"/>',
}


def tent_li(x, n, q, base):
    k = known(x)[0][0] if known(x) else ""
    v = hold("v", k) if k else 0
    note = "바닥 모름" if not k else "판자에 V팩은 안 박혀요" if k == "deck" else f"V팩은 약 {v}m/s까지"
    link = urllib.parse.urlencode({kk: vv for kk, vv in (("camp", x["id"]), ("ground", k), ("q", q["s"])) if vv})
    return f"""<li data-id="{x['id']}" data-s="{'wait' if k else 'un'}"><a href="{base}?{e(link)}"><svg viewBox="0 0 100 78" aria-hidden="true">{GROUND_ART[k]}<circle class="lit" cx="50" cy="48" r="38"/><g class="up"><path class="line" d="M50 14L6 62M50 14l44 48"/><path class="cloth" d="M50 14L20 62h60z"/><path class="shade" d="M50 14l12 48h18z"/><path class="door" d="M50 27L41 62h17z"/></g></svg><b>{e(x['n'])}</b><span class="gr">{KN[k] if k else '바닥 모름'}</span><span class="st">{note}</span></a>{seen(x, f"AI {n}번 추천")}</li>"""


def field(q, qs, d, camps, base, home=False):
    xs = shown(q, camps)
    data = json.dumps([{"id": x["id"], "y": x["y"], "x": x["x"], "k": known(x)[0][0] if known(x) else ""} for x, _ in xs]).replace("<", "\\u003c")
    opt = lambda o: f'<option value="{o["s"]}"{" selected" if o is q else ""}>{e(o["t"])}</option>'
    nat, loc = [o for o in qs if not o["r"]], sorted([o for o in qs if o["r"]], key=lambda o: o["t"])
    first = f"AI가 추천한 {topic(q)}," if q["r"] or not home else "AI가 추천한 캠핑장,"
    more = f'AI가 이름을 댄 {q["n"]}곳 중 고캠핑에서 확인한 텐트 캠핑장은 {len(q["c"])}곳이에요.' + (f" 그중 {len(xs)}곳을 세웠어요." if len(xs) < len(q["c"]) else "")
    h1 = '<h1><span class="dpick"><select id="fnight" aria-label="밤 고르기"><option value="0">오늘 밤</option></select><b class="pick" aria-hidden="true">오늘 밤</b></span> <span id="fpname" class="nw">기본 팩으로</span><br>몇 곳이 버틸까?</h1>' if home else f'<h1>{e(first)}<br><span class="dpick"><select id="fnight" aria-label="밤 고르기"><option value="0">오늘 밤</option></select><b class="pick" aria-hidden="true">오늘 밤</b></span> <span class="nw">기본 팩으로</span><br>몇 곳이 버틸까?</h1>'
    swap = '<fieldset class="swap"><legend>챙긴 팩</legend><label><input type="radio" name="fpeg" value="v" checked>텐트에 딸려 온 V팩</label><label><input type="radio" name="fpeg" value="own">바닥에 맞는 팩</label></fieldset>'
    pick = f"""<label class="askq"><span>AI에게 한 질문</span><select id="fq">
<optgroup label="전국">{''.join(map(opt, nat))}</optgroup><optgroup label="지역">{''.join(map(opt, loc))}</optgroup></select></label>"""
    tally = '<p class="tally" id="tally" role="status">캠핑장을 누르면 팩을 직접 박아 볼 수 있어요</p>'
    # 첫 화면은 전국 지도를 먼저, 질문 페이지는 그 질문의 답을 먼저 보여 준다
    lead = f'<div class="lead">{h1}<p class="sub">AI가 추천한 캠핑장 {stones([x for x in camps.values() if "ai" in x])[0]}곳의 밤 돌풍 예보예요. 텐트 팩이 뽑히면 불이 꺼져요.</p>{NIGHT_MAP.replace("<!--팩 고르기-->", swap + strata([x for x in camps.values() if "ai" in x]))}</div>' if home else f'<div class="lead">{h1}{pick}{tally}{swap}{strata([camps[i] for i, _ in q["c"]], base)}</div>'
    ask = f'{nowhere_box(qs, camps)}<h2>AI에게 이렇게 물었다면</h2>{pick}{tally}' if home else ''
    return f"""<section class="field{' home-field' if home else ''}" id="field" data-q="{q['s']}">
<div class="meta"><a href="{base}">팩 박기</a><a class="small" {'id="find" href="./?find=1"' if home else f'href="{base}?find=1"'}>내 캠핑장 찾기</a></div>
{'<button class="mine" id="mine" type="button" hidden></button>' if home else ''}
{lead}
<div class="list-side">{ask}
<ul class="tents">{''.join(tent_li(x, n, q, base) for x, n in xs)}</ul>
<p class="src">텐트를 누르면 그 바닥에 팩을 직접 박아 봐요. {more} <a href="{GR}q/{q['s']}">GenRank.com에서 이 질문 보기</a> ({d['weeks'][0]}~{d['weeks'][1]} 주, 답변 {q['a']}편)</p></div>
</section><script type="application/json" id="camps">{data}</script>"""


def spot(x):
    """위도와 경도를 가로 1000, 세로 1810짜리 지도 자리로 바꾼다"""
    s = 1000 / (3.75 * .81)
    return round((x["x"] - 125.9) * .81 * s), round((38.6 - x["y"]) * s)


def night_map(d):
    """전국 밤 지도 자료. d: 텐트 캠핑장 자리(땅 모양이 되는 점), c: AI가 추천했고 바닥을 아는 곳"""
    inside = [x for x in d["camps"] if x["x"] < 129.7]  # 울릉도는 지도 밖
    ai = sorted([x for x in inside if "ai" in x and x["g"]], key=lambda x: -x["ai"]["c"])
    return {"d": [v for x in inside for v in spot(x)],
            "c": [[x["id"], x["n"], x["r"], x["y"], x["x"], KINDS.index(known(x)[0][0]), x["ai"]["c"], x["ai"]["e"][0][1], *spot(x), *x["ai"]["in"][0][:2]] for x in ai]}


NIGHT_MAP = """<div class="map" id="map"><div class="sky"><canvas role="img" aria-label="AI가 추천한 캠핑장 텐트가 밤새 버티거나 쓰러지는 전국 지도"></canvas>
<button type="button" class="msnd" id="msnd" aria-pressed="false">이 밤을 소리로 듣기</button>
<p class="mtime"><b id="mclock">밤 9시</b><span id="mcount"></span></p><p class="mbig" id="mbig" aria-hidden="true"></p></div>
<div class="mctl"><button type="button" id="mplay">밤 다시 보기</button><input type="range" id="mhour" min="0" max="9" value="0" aria-label="밤 9시부터 아침 6시까지 시각"></div>
<!--팩 고르기-->
<ul class="key" aria-label="지도 읽는 법"><li class="k1">버팀</li><li class="k2">뽑힘</li><li class="k3">판자라 못 박음</li><li class="k4">바람결</li></ul>
<p class="tally" id="msay" role="status">지도를 준비하고 있어요</p>
<div class="mcard" id="mcard" hidden></div>
<div id="mweek" hidden><h2>어느 밤이 가장 험할까</h2><ul class="bars" id="mbars"></ul><p class="src" id="mdiff"></p></div>
<button type="button" class="mshare" id="mshare">이 밤 지도를 친구에게 보내기</button></div>"""


def rule_json(d):
    meta = {k: d[k] for k in ("weeks", "answers", "wind", "peg", "models")}
    return json.dumps({**RULE, "meta": meta}, ensure_ascii=False).replace("<", "\\u003c")


def ask_links(qs, base, skip=None):
    return "".join(f'<li><a href="{base}q/{o["s"]}/"><span>{e(o["t"])}</span><small>{len(o["c"])}곳</small></a></li>' for o in qs if o is not skip)


def ask_page(q, qs, d, camps):
    base, xs = "../../", [(camps[i], n) for i, n in q["c"]]
    kn, st = stones([x for x, _ in xs])
    tp = topic(q)
    rows = "".join(f'<li class="two"><a href="{base}camp/{x["id"]}/"><span>{e(x["n"])}<em>{e(x["r"])}</em></span><small>{", ".join(KN[k] for k, _ in known(x)) or "바닥 모름"}</small></a>{seen(x, f"AI {n}번 추천")}</li>' for x, n in xs)
    fact = f"바닥을 아는 {kn}곳 중 {st}곳은 돌이나 판자 자리뿐이에요" if kn and st else f"바닥을 아는 {kn}곳에는 잔디나 맨흙 자리가 있어요" if kn else "바닥 정보가 있는 곳이 아직 없어요"
    n = f"<a href=\"{GR}q/{q['s']}\">답변 {q['a']}편</a> 중 팩을 말한 답은 {q['peg']}편, 바람을 조심하라는 답은 {q['wind']}편이었어요."
    body = f"""<body data-base="{base}"><main class="app">{field(q, qs, d, camps, base)}<div class="info">
<h2>{e(fact)}</h2><p>{'돌에는 V팩이 끝까지 안 들어가고, 판자에는 아예 안 박혀요. ' if st else ''}{n}</p>
<h2>AI가 추천한 {e(tp)} 바닥</h2><ul class="links">{rows}</ul>
<h2>다른 질문</h2><ul class="links">{ask_links(qs, base, q)}</ul>{foot(base, d)}</div></main>
<script type="application/json" id="rule">{rule_json(d)}</script><script src="{base}core.js"></script><script src="{base}field.js"></script></body></html>"""
    ld = {"@context": "https://schema.org", "@type": "ItemList", "name": f"AI가 추천한 {tp}", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": x["n"]} for i, (x, _) in enumerate(xs)]}
    path = f"q/{q['s']}/"
    write(path + "index.html", head(meta.ask(q["s"], tp, len(xs), fact), base, path, f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>') + body)


def nowhere(qs, camps):
    """AI가 추천했고 바닥을 아는 곳이 다섯 곳 이상인데, 잔디나 맨흙 자리가 한 곳도 없는 지역의 질문"""
    out = [(q, stones([camps[i] for i, _ in q["c"]])) for q in qs if q["r"]]
    return sorted([(q, kn) for q, (kn, st) in out if kn == st >= 5], key=lambda t: -t[1])


def nowhere_box(qs, camps):
    """첫 화면에 싣는 사실. 숫자마다 그 답이 나온 GenRank.com 질문으로 잇는다"""
    zero, out = nowhere(qs, camps), ""
    if zero:
        names = "·".join(q["t"].split()[0] for q, _ in zero)
        out += f"""<section class="none"><h2><small>{names}</small>AI가 추천한 {sum(n for _, n in zero)}곳 중<br>기본 팩이 제대로 박히는 곳 <strong>0곳</strong></h2>
<p>고캠핑에 바닥이 적힌 곳만 셌는데, 모두 돌이나 판자 자리뿐이었어요.</p>
<ul class="zero">{''.join(f'<li><a href="./q/{q["s"]}/"><b>{e(q["t"].split()[0])}</b><i aria-hidden="true">{"<u></u>" * n}</i><span>확인한 {n}곳 중 <strong>0곳</strong></span></a>{ask_link([q["s"], "GenRank.com"])}</li>' for q, n in zero)}</ul></section>"""
    return out


def news(d):
    """AI 답변이 무슨 이야기를 하는지 센 것"""
    out, talk = "", d.get("talk")
    if talk:
        w = lambda n: max(n / d["answers"] * 100, .6)
        out += f"""<h2>예약 이야기는 {talk["예약"]:,}편,<br>팩 이야기는 {d["peg"]}편</h2>
<p>AI의 캠핑장 추천 답변 {d["answers"]:,}편에 무엇이 나오는지 셌어요.</p>
<ul class="talk">{''.join(f'<li{" class=on" if k == "텐트 팩" else ""}><span>{e(k)}</span><i style="width:{w(n):.1f}%"></i><b>{n:,}편</b></li>' for k, n in [*sorted(talk.items(), key=lambda t: -t[1]), ("바람 주의", d["wind"]), ("텐트 팩", d["peg"])])}</ul>
<p class="src">팩을 말한 답이 나온 질문: {", ".join(f"{ask_link([q['s'], q['t']])} {q['peg']}편" for q in sorted(d["questions"], key=lambda q: -q["peg"]) if q["peg"])}</p>"""
    return out


def index(d, ai, qs, camps):
    first = next((x for x in ai if x["id"] == "1668"), ai[0])
    ks = known(first)
    fj = json.dumps(first, ensure_ascii=False).replace("<", "\\u003c")
    kn, st = stones(ai)
    # 첫 화면은 전국 질문 가운데 바닥을 아는 곳이 가장 많이 추천된 질문
    top = max([q for q in qs if not q["r"]] or qs, key=lambda q: sum(n for x, n in shown(q, camps) if x["g"]))
    kinds = "".join(f'<li><a href="ground/{k}/"><span>{KN[k]} 캠핑장</span><small>{PN["d" if k == "deck" else "f"]}</small></a></li>' for k in KINDS)
    m = meta.home(len(ai))
    ld = {"@context": "https://schema.org", "@type": "WebApplication", "name": "팩 박기", "applicationCategory": "TravelApplication", "operatingSystem": "Web", "description": m["desc"], "offers": {"@type": "Offer", "price": "0", "priceCurrency": "KRW"}}
    peg = lambda v, svg, on="": f'<label><input type="radio" name="peg" value="{v}"{on}><svg viewBox="0 0 58 26" aria-hidden="true">{svg}</svg>{PN[v]}</label>'
    body = f"""<body class="home" data-base="./" data-view="field"><script>if(/[?&](camp|ground)=/.test(location.search))document.body.dataset.view='play'</script>
<main class="app" data-phase="hammer">{field(top, qs, d, camps, './', True)}
<div class="play"><div class="stage"><button class="scene" aria-label="망치로 팩 한 번 치기"><canvas></canvas></button>
<div class="top"><div class="meta"><a class="back" id="back" href="./">AI 추천 목록</a><button id="mute" type="button">소리 끄기</button></div>
<h2 class="h1"><span class="dpick"><select id="night" aria-label="밤 고르기"><option value="0">오늘 밤</option></select><b class="pick" aria-hidden="true">오늘 밤</b></span><br><button id="camp" class="pick" type="button" aria-haspopup="dialog">{e(first['n'])}</button>,<br>이 팩으로 버틸까?</h2>
<fieldset class="ground" id="ground"><legend>고캠핑에 적힌 바닥</legend>{''.join(f'<label>{KN[k]} {n}면</label>' for k, n in ks)}</fieldset>
<div class="night"><b id="hour">21시</b><span id="gust">돌풍</span></div></div>
<p class="say" id="say" role="status">화면을 두드려 팩을 박으세요</p></div>
<div class="dock"><fieldset class="pegs" aria-label="팩 고르기">
{peg('v', '<path d="M5 8h36l12 5-12 5H5z" fill="#c8d0cb"/><path d="M5 13h45" stroke="#7d8983" stroke-width="2"/>', ' checked')}
{peg('f', '<path d="M5 5v16M5 13h42l8 0" stroke="#8d9692" stroke-width="6" fill="none"/><path d="M12 13V4" stroke="#8d9692" stroke-width="4"/>')}
{peg('d', '<path d="M8 13h38" stroke="#d9b45a" stroke-width="4"/><path d="M46 6v14l8-7z" fill="#d9b45a"/><circle cx="9" cy="13" r="6" fill="none" stroke="#d9b45a" stroke-width="4"/>')}
</fieldset><button class="go" id="go" type="button" disabled>밤<br>보내기</button></div>
<button class="bar" id="swing" type="button" hidden>휴대폰을 망치처럼 휘두르기</button>
<section class="sheet" id="sheet" tabindex="-1" aria-label="결과"><h2 id="rt"></h2><p id="rp"></p><p class="warn" id="warn" hidden></p>
<div id="cmpbox"><h3>같은 밤, 다른 팩이었다면</h3><ul class="cmp" id="cmp"></ul><p class="axis" aria-hidden="true"><span>밤 9시</span><span>12시</span><span>새벽 3시</span><span>6시</span></p><p class="src">끝까지 박았을 때의 추정값, 밤 9시부터 아침 6시까지</p></div>
<h3>떠나기 전날 다시 보기</h3><p>예보는 바뀌어요. 떠나는 날을 고르면 전날 저녁에 이 캠핑장 바람을 다시 볼 수 있게 달력에 넣어 드려요.</p>
<label class="trip">떠나는 날<input type="date" id="trip"></label><p class="src" id="when" role="status"></p>
<div class="acts"><button class="main" id="ics" type="button">휴대폰 달력에 넣기</button><a id="gcal" target="_blank" rel="noopener">구글 캘린더에 넣기</a></div>
<h3>트렁크에 실을 것</h3><ul class="list" id="list"></ul>
<div class="acts"><button class="main" id="save" type="button">준비물 저장</button><button id="share" type="button">이 결과를 그림으로 보내기</button><button id="ask" type="button">캠핑장에 물어볼 말 복사</button><a id="call" hidden>캠핑장에 전화하기</a><button id="again" type="button">다른 팩으로 다시 박기</button></div>
<h3>AI는 바람과 팩을 말했을까</h3><div id="ai"></div></section></div>
<div class="info"><noscript><p>오늘 밤 예보와 팩 박기는 자바스크립트를 켜야 볼 수 있어요. 바닥별 안내는 그대로 볼 수 있어요.</p></noscript>
{news(d)}
<h2>전국으로 보면 {kn}곳 중 {st}곳</h2>
<p>AI가 추천했고 바닥을 확인한 캠핑장 {kn}곳 중 {st}곳이 돌이나 나무 판자 자리뿐이에요. 텐트에 딸려 온 팩만 들고 가면 제대로 못 박아요.</p>
<p class="src"><a href="{GR}c/places-campsites">GenRank.com</a> {d['weeks'][0]}~{d['weeks'][1]} 주 측정과 고캠핑 바닥 정보를 이어서 셌어요. <a href="basis/">어떻게 셌고 어떻게 계산했는지 보기</a></p>
<h2>AI에게 한 질문마다</h2><ul class="links">{ask_links(qs, './')}</ul>
<h2>바닥마다 맞는 팩</h2><ul class="links">{kinds}</ul>{foot('./', d)}</div></main>
<dialog id="dlg" aria-label="캠핑장 찾기"><div class="find"><input id="q" type="search" placeholder="캠핑장 이름이나 시·군" aria-label="캠핑장 이름이나 시·군" autocomplete="off"><button id="close" type="button">닫기</button></div><ul id="found"></ul></dialog>
<script type="application/json" id="rule">{rule_json(d)}</script><script type="application/json" id="first">{fj}</script><script src="core.js"></script><script src="scene.js"></script><script src="app.js"></script><script src="field.js"></script><script src="map.js"></script></body></html>"""
    write("index.html", head(m, "./", "", f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>') + body)


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    d = json.loads((ROOT / "data" / "pack.json").read_text(encoding="utf-8"))
    link_asks(d)
    ai = sorted([x for x in d["camps"] if "ai" in x], key=lambda x: -x["ai"]["c"])
    if OUT.exists():
        shutil.rmtree(OUT)
    camps = {x["id"]: x for x in d["camps"]}
    # 글램핑과 카라반 질문은 텐트를 치지 않으니 빼고, 확인한 곳이 셋보다 적은 질문도 뺀다
    qs = [q for q in d["questions"] if q["s"] not in ("campsites-best-general-3", "campsites-best-general-4") and len(q["c"]) >= 3]
    index(d, ai, qs, camps)
    for q in qs:
        ask_page(q, qs, d, camps)
    for x in ai:
        camp_page(x, d)
        write(f"camp/{x['id']}/camp.json", json.dumps(x, ensure_ascii=False, separators=(",", ":")))
    for k in KINDS:
        kind_page(k, d, ai)
    basis(d)
    write("camps.json", json.dumps([{**{k: v for k, v in x.items() if k not in ("ai", "addr", "tel")}, **({"c": x["ai"]["c"]} if "ai" in x else {})} for x in d["camps"]], ensure_ascii=False, separators=(",", ":")))
    write("map.json", json.dumps(night_map(d), ensure_ascii=False, separators=(",", ":")))
    shutil.copytree(ROOT / "src", OUT, dirs_exist_ok=True)
    if (ROOT / "data" / "winds.json").exists():  # 없으면 브라우저가 Open-Meteo에서 직접 받는다
        shutil.copy(ROOT / "data" / "winds.json", OUT / "winds.json")
    paths = ["", "basis/"] + [f"ground/{k}/" for k in KINDS] + [f"q/{q['s']}/" for q in qs] + [f"camp/{x['id']}/" for x in ai]
    if URL:
        write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(f"<url><loc>{URL}/{p}</loc><lastmod>{d['weeks'][1]}</lastmod></url>" for p in paths) + "</urlset>")
    write("pages.json", json.dumps(meta.PAGES, ensure_ascii=False, indent=1))
    write("robots.txt", "User-agent: *\nAllow: /\n" + (f"Sitemap: {URL}/sitemap.xml\n" if URL else ""))
    print(f"{len(paths)}쪽을 site/에 만들었습니다.")


if __name__ == "__main__":
    main()
