"""주소마다 다른 <title>, meta description, og:title, og:description, og:image를 정한다. build.py가 쪽을 만들 때 부른다.

  /                     home()   전국 밤 지도
  /q/{질문 slug}/        ask()    그 질문에서 추천된 곳의 수와 바닥
  /camp/{고캠핑 번호}/    camp()   그 캠핑장의 이름과 바닥 면수
  /ground/{바닥}/        kind()   바닥 이름과 맞는 팩
  /basis/               basis()  계산 방법

공유 그림은 src/og/에 주소마다 한 장씩 있다. 새 주에 처음 추천된 캠핑장처럼 아직 그림이 없으면 그 바닥의 그림을 쓴다.
어떤 주소에 무엇이 적혔는지는 site/pages.json에 남고, tests/test_site.py가 겹치는 것이 없는지 검사한다."""
import html, os
from pathlib import Path

ART = Path(__file__).resolve().parent.parent / "src" / "og"
URL = os.environ.get("SITE_URL", "").rstrip("/")
PAGES = []  # 만든 주소마다 제목, 설명, 공유 그림
e = lambda s: html.escape(str(s))


def home(n):
    return {"title": "팩 박기: AI가 추천한 캠핑장, 오늘 밤 텐트 팩이 버틸까", "og": ["home"],
            "desc": f"AI가 추천한 캠핑장 {n}곳, 오늘 밤 바람에 텐트 팩이 버틸까요? 바닥에 팩을 직접 박아 보고, 떠나기 전에 챙길 팩을 확인하세요."}


def ask(slug, topic, n, fact):
    return {"title": f"{topic} 바닥과 텐트 팩, 오늘 밤 바람 | 팩 박기", "og": [f"q-{slug}"],
            "desc": f"AI가 추천한 {topic} {n}곳의 바닥과 오늘 밤 돌풍. {fact}. 어떤 팩을 챙길지 떠나기 전에 확인하세요."}


def camp(cid, name, grounds, kind):
    """grounds: '파쇄석 99면 · 데크 35면'. 고캠핑에 바닥이 없으면 빈 글자"""
    return {"title": f"{name} 바닥과 텐트 팩 | 팩 박기", "og": [f"camp-{cid}", f"ground-{kind}"],
            "desc": f"{name} 바닥은 {grounds}. 어떤 텐트 팩이 맞는지, 오늘 밤 돌풍에 버틸지 미리 박아 보세요." if grounds
            else f"{name}에 텐트 치기 전, 바닥에 맞는 팩을 고르고 오늘 밤 돌풍에 버틸지 미리 박아 보세요."}


def kind(key, name, peg):
    return {"title": f"{name} 캠핑장 팩 추천: {peg} | 팩 박기", "og": [f"ground-{key}"],
            "desc": f"{name} 바닥에는 {peg}. 버티는 돌풍 추정값과 {name} 자리가 있는 캠핑장을 확인하세요."}


def basis():
    return {"title": "팩이 버티는 바람 계산 방법 | 팩 박기", "og": ["basis"],
            "desc": "텐트 팩이 버티는 돌풍을 추정한 방법과 근거, AI 답변을 센 방법을 공개합니다."}


def tags(m, path, base):
    """위에서 정한 값을 그 주소의 <head>에 넣을 태그로 바꾼다"""
    og = next((f"og/{n}.jpg" for n in m["og"] if (ART / f"{n}.jpg").exists()), "og/home.jpg")
    PAGES.append({"path": "/" + path, "title": m["title"], "description": m["desc"], "image": og})
    title, desc = e(m["title"]), e(m["desc"])
    link = f'<link rel="canonical" href="{URL}/{path}"><meta property="og:url" content="{URL}/{path}">' if URL else ""
    return f"""<title>{title}</title><meta name="description" content="{desc}">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}">
<meta property="og:image" content="{URL + '/' if URL else base}{og}"><meta property="og:image:alt" content="{title}">
<meta property="og:site_name" content="팩 박기"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">{link}"""
