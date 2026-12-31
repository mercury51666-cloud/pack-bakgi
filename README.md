# 팩 박기

AI가 추천한 캠핑장마다 오늘 밤 돌풍에 텐트 팩이 버틸지 보여 주고, 그 바닥에 팩을 직접 박아 보는 웹 서비스입니다.

- **언제 쓰나:** 캠핑 전날 밤, 트렁크에 짐을 싸면서 어떤 팩을 챙길지 모를 때
- **왜 만들었나:** AI가 추천한 캠핑장 중 바닥을 확인한 212곳에서 170곳은 돌이나 판자 자리뿐이라 기본 V팩이 제대로 안 박힙니다. 인천·춘천·울산·아산·청주에서는 확인한 48곳 중 기본 팩이 제대로 박히는 곳이 한 곳도 없었습니다. 그런데 추천 답변 1,271편(2026-12-06~12-27 주) 중 예약을 말한 답은 1,118편, 팩을 말한 답은 15편이었습니다.
- **결과:** 오늘 밤 전국 212곳 중 몇 곳이 버티는지, 몇 시에 뽑히는지, 무엇을 챙길지
- **다시 오는 이유:** 답이 매일 밤 달라집니다. 어젯밤보다 몇 곳이 더 뽑히는지와 앞으로 닷새를 첫 화면에서 비교하고, 떠나는 날을 저장하면 그날 예보가 얼마나 바뀌었는지 첫 화면 맨 위에 나옵니다. 전날 저녁 알림도 달력에 넣어 줍니다.

## 휴대폰 화면
![휴대폰 화면 네 장: 불 켜진 전국 밤 지도와 땅 단면, 맞는 팩으로 바꾼 화면, 바닥에 팩을 박는 화면, 밤이 지난 뒤 결과](docs/phone.png)

1. **전국 밤 지도:** AI가 추천한 캠핑장마다 텐트에 불이 켜져 있고, 밤 9시부터 새벽 6시까지 실제 돌풍 예보대로 팩이 뽑히는 시각에 불이 꺼집니다. 땅 모양은 지도 그림이 아니라 고캠핑에 있는 텐트 캠핑장 자리를 점으로 찍은 것이고, 흐르는 선은 캠핑장마다 받은 풍향과 돌풍을 이은 바람결입니다. 챙긴 팩을 "바닥에 맞는 팩"으로 바꾸면 몇 곳에 다시 불이 켜지는지 바로 보입니다. 지도 아래에는 그 땅을 자른 그림이 이어져, 팩이 어디까지 들어가는지 보입니다. "이 밤을 소리로 듣기"를 누르면 전국 돌풍의 평균만큼 바람 소리가 커지고, 팩이 뽑힐 때마다 쇳소리가 납니다. 북쪽 캠핑장은 높은 음, 남쪽은 낮은 음입니다(`src/map.js`의 `hear()`). 지도를 그림 한 장으로 친구에게 보낼 수도 있습니다.
2. **질문별 목록:** AI에게 한 질문을 고르면 추천받은 캠핑장만 모아 보고, 그 답에 나온 땅만 잘라 봅니다.
3. **팩 박기:** 고캠핑에 적힌 그곳의 바닥에 팩을 두드려 박습니다.
4. **결과:** 몇 시에 뽑히는지와 다른 팩이었다면 어땠을지 보고, 챙길 것과 전날 알림으로 이어집니다. 결과 장면을 그림으로 보낼 수 있습니다. AI 답변에서 빠진 바닥과 돌풍을 넣어 AI에게 다시 물을 문장도 만들어 줍니다(`src/app.js`의 `aiBox()`).

화면은 폭 390px 휴대폰 크기에서 실제 예보로 찍었습니다(2026-12-31).

![휴대폰 화면 네 장: 첫 화면의 땅 단면, 춘천 질문 페이지, 파쇄석 바닥 페이지, 캠핑장 한 곳의 바닥](docs/ground.png)

캠핑장과 바닥 페이지에는 땅을 잘라 본 그림이 있습니다. V팩 18cm와 단조팩 30cm를 같은 비율로 그리고, 바닥마다 들어가는 깊이도 계산에 쓰는 값 그대로입니다(`scripts/build.py`의 `dig()`).

## 페이지마다 따로 있는 주소, 제목, 설명
주소마다 `index.html`을 따로 만들어 자바스크립트 없이도 내용이 보입니다. 모두 437쪽이고 `sitemap.xml`에 있습니다. 아래는 그중 여섯 쪽에 실제로 적힌 값이고, 전체는 [pages.json](https://mercury51666-cloud.github.io/pack-bakgi/pages.json)에 있습니다.

| 주소 | `<title>` | `meta description`과 `og:description` | `og:image` |
|---|---|---|---|
| [/](https://mercury51666-cloud.github.io/pack-bakgi/) | 팩 박기: AI가 추천한 캠핑장, 오늘 밤 텐트 팩이 버틸까 | AI가 추천한 캠핑장 395곳, 오늘 밤 바람에 텐트 팩이 버틸까요? 바닥에 팩을 직접 박아 보고, 떠나기 전에 챙길 팩을 확인하세요. | `og/home.jpg` |
| [/q/places-campsites--jeju/](https://mercury51666-cloud.github.io/pack-bakgi/q/places-campsites--jeju/) | 제주 캠핑장 바닥과 텐트 팩, 오늘 밤 바람 · 팩 박기 | AI가 추천한 제주 캠핑장 15곳의 바닥과 오늘 밤 돌풍. 바닥을 아는 7곳 중 4곳은 돌이나 판자 자리뿐이에요. 어떤 팩을 챙길지 떠나기 전에 확인하세요. | `og/q-places-campsites--jeju.jpg` |
| [/q/campsites-best-general-5/](https://mercury51666-cloud.github.io/pack-bakgi/q/campsites-best-general-5/) | 애견 동반 캠핑장 바닥과 텐트 팩, 오늘 밤 바람 · 팩 박기 | AI가 추천한 애견 동반 캠핑장 7곳의 바닥과 오늘 밤 돌풍. 바닥을 아는 3곳 중 2곳은 돌이나 판자 자리뿐이에요. 어떤 팩을 챙길지 떠나기 전에 확인하세요. | `og/q-campsites-best-general-5.jpg` |
| [/camp/1668/](https://mercury51666-cloud.github.io/pack-bakgi/camp/1668/) | 설악동자동차야영장 바닥과 텐트 팩 · 팩 박기 | 설악동자동차야영장 바닥은 파쇄석 99면 · 데크 35면 · 맨흙 6면. 어떤 텐트 팩이 맞는지, 오늘 밤 돌풍에 버틸지 미리 박아 보세요. | `og/camp-1668.jpg` |
| [/ground/deck/](https://mercury51666-cloud.github.io/pack-bakgi/ground/deck/) | 데크 캠핑장 팩 추천: 데크팩 · 팩 박기 | 데크 바닥에는 데크팩. 버티는 돌풍 추정값과 데크 자리가 있는 캠핑장을 확인하세요. | `og/ground-deck.jpg` |
| [/basis/](https://mercury51666-cloud.github.io/pack-bakgi/basis/) | 팩이 버티는 바람 계산 방법 · 팩 박기 | 텐트 팩이 버티는 돌풍을 추정한 방법과 근거, AI 답변을 센 방법을 공개합니다. | `og/basis.jpg` |

[`scripts/meta.py`](scripts/meta.py)의 `home()`, `ask()`, `camp()`, `kind()`, `basis()`가 주소마다 제목, 설명, 공유 그림을 정하고 `tags()`가 `<head>`에 적습니다. 공유 그림도 주소마다 한 장씩 있어서([`src/og`](src/og)), 캠핑장 주소를 메신저로 보내면 그곳의 이름과 바닥, 맞는 팩이 그림에 나옵니다. 제목, 설명, 그림이 하나라도 겹치면 `tests/test_site.py`가 실패합니다. 새 주에 처음 추천된 캠핑장은 그림을 새로 넣을 때까지 바닥 그림을 씁니다.

## GenRank API 응답이 화면이 되기까지
| 화면에 보이는 것 | 응답의 어느 값인가 | 코드 |
|---|---|---|
| 지도의 텐트, "AI 18번 추천" | `/questions/{slug}/results`의 `responses[].entities[].name`을 세어 고캠핑과 이은 것 | `scripts/collect.py`의 `main()`, `questions()` |
| "GenRank.com에서 보기" 링크 | 같은 응답의 `entities[].slug` | `scripts/build.py`의 `seen()`, `src/map.js`의 `show()` |
| "추천이 나온 질문" 링크 | 응답의 `question.slug`. 추천 횟수 옆에서 그 답이 나온 GenRank.com 질문 페이지를 바로 엽니다 | `scripts/build.py`의 `link_asks()`, `ask_link()` |
| "예약 이야기는 1,118편, 팩 이야기는 15편" | 같은 응답의 `responses[].response_text` | `scripts/collect.py`의 `TALK`, `REAL_PEG`, `REAL_WIND` |
| "춘천, 확인한 12곳 중 0곳" | 지역 질문의 `entities[]`와 고캠핑 바닥 면수 | `scripts/build.py`의 `nowhere()`, `news()` |
| 첫 화면의 질문 고르기 | `/categories/places-campsites/questions`, `/regions` | `scripts/check.py`의 `answers()` |

추천 횟수와 답변 수 가운데 손으로 적은 숫자는 없습니다. 새 주를 받으면 `collect.py`가 `data/pack.json`을, `build.py`가 모든 페이지를 다시 만듭니다.

## 새 주를 자동으로 읽는 방법
[`.github/workflows/update.yml`](.github/workflows/update.yml)이 **6시간마다** 다음을 차례로 합니다. 실행 기록은 [Actions](https://github.com/mercury51666-cloud/pack-bakgi/actions/workflows/update.yml)에서 볼 수 있습니다.

1. 지난번까지 받은 답변을 불러옵니다(`actions/cache`).
2. `scripts/collect.py`가 GenRank에 최신 주를 묻습니다. 응답의 `week_start`가 새 주면 그 주만 받고(약 55번 호출), 아니면 저장된 답변을 씁니다(3번 호출). `scripts/check.py`의 `cached()`가 이 일을 합니다.
3. `scripts/forecast.py`가 추천 캠핑장 전부의 바람 예보를 한 번에 받습니다. 방문자는 이 파일을 읽어서 지도가 바로 뜹니다.
4. `scripts/build.py`가 사이트를 다시 만들어 올립니다. 2번이나 3번이 실패하면 지난 자료를 이어 씁니다.
5. `scripts/verify.py`가 올린 주소 437개를 하나씩 열어 응답, 제목, 공유 그림을 확인합니다. 하나라도 틀리면 그 실행은 실패로 남고, 종류별 주소 수가 실행 화면에 표로 나옵니다.

## 휴대폰 화면을 이렇게 정한 이유
캠핑 전날 밤, 트렁크 앞에서 한 손으로 보는 화면이라고 생각하고 정했습니다. 값은 모두 [`src/app.css`](src/app.css)에 있습니다.

| 무엇 | 정한 값 | 이유 |
|---|---|---|
| 순서 | 질문 한 줄 → 밤 지도 → 팩 바꾸기 → 땅 단면 | 위는 하늘, 아래는 땅인 한 장입니다. 팩을 바꾸면 지도의 불과 땅에 박힌 팩, 버티는 곳의 수가 함께 바뀌어 왜 뽑히는지 보입니다(`scripts/build.py`의 `strata()`) |
| 색 | 밤 숲 `#16211c`, 텐트 불빛 `#e3a72b`, 텐트 줄 `#ea5a2f` | 노란색은 켜진 텐트와 고를 수 있는 것, 주황색은 팩을 박는 단추처럼 다음에 할 일에 씁니다 |
| 글꼴 | 제목과 답은 Black Han Sans, 읽는 글은 IBM Plex Sans KR | 팻말처럼 굵은 글자로 답이 먼저 보이고, 설명은 얇게 물러납니다 |
| 손가락 | 주요 단추와 메뉴 높이 44px 이상, 팩 고르기는 화면 아래쪽 | 엄지로 닿는 자리에 두었습니다 |
| 폭 | 480px 한 줄, 960px부터 지도와 목록을 나란히 | 좁은 폭에서 제목이 세 줄로 밀리지 않게 360px까지 맞췄습니다 |

## 그 밖에 챙긴 것
| 무엇 | 어디서 확인하나 |
|---|---|
| 자료가 비거나 늦을 때 | 답변이 40편보다 적으면 새로 만들지 않고 지난 자료를 씁니다. 새 주가 2주 넘게 안 들어오면 화면 아래에 어느 주 자료인지 알립니다(`src/core.js`). 추천이 적은 질문은 목록에서 뺍니다 |
| 고캠핑에 연결되지 않을 때 | 마지막으로 받아 둔 캠핑장 목록(`data/gocamping.json`)에 새 AI 답변을 이어 씁니다. `scripts/collect.py`의 `campsites()` |
| 예보를 못 받을 때 | 미리 받은 예보가 12시간보다 오래되면 브라우저가 Open-Meteo에서 직접 받고, 세 번 실패하면 지난 예보를 씁니다. 그것도 없으면 "다시 받기" 단추가 나옵니다(`src/core.js`의 `getWinds()`). 강풍주의보 밤은 예보 없이도 볼 수 있습니다 |
| 휴대폰 화면 | `src/app.css`의 `.sky`와 `.stage`가 화면 높이에 맞춰 늘고 줄어, 첫 화면 한 장에 제목, 지도, 답, 팩 고르기가 들어옵니다. 360×640부터 확인했습니다 |
| 넓은 화면과 접근성 | 폭 960px부터 지도와 목록을 나란히 둡니다. 움직임 줄이기 설정을 따르고, 지도 답은 글로도 읽힙니다 |
| 다시 온 사람에게 새 화면 | 스크립트와 스타일 주소에 내용 지문을 붙입니다. `scripts/build.py`의 `stamp()` |

## 바로 실행하기
Python 3.10 이상만 있으면 되고 따로 설치할 것은 없습니다. 정리된 자료(`data/pack.json`)가 들어 있어 키 없이도 됩니다.

```
python scripts/build.py
python -m http.server 8766 --directory site
```

브라우저에서 http://localhost:8766 을 엽니다.

## 새 자료 받기
`.env.example`을 `.env`로 복사해 키 두 개를 넣고 실행합니다.

```
python scripts/collect.py
python scripts/forecast.py
python scripts/build.py
```

받은 응답은 주별로 `data/raw`에 저장되고 다시 받지 않습니다. 새 주가 나오면 그 주만 받습니다(약 55번 호출). 처음에는 4주를 모두 받아 약 215번 부르니, 기본 하루 한도(100번)로는 며칠에 나눠 실행하세요.

## 데이터
| 출처 | 쓰는 곳 | 경로 |
|---|---|---|
| GenRank.com API v2 | 캠핑장 전국 질문 목록 | `GET /categories/places-campsites/questions` |
| GenRank.com API v2 | 전국 질문 7개와 지역 질문 46개의 AI 답변 원문, 최근 4주 | `GET /questions/{slug}/results?week=` |
| GenRank.com API v2 | 캠핑장을 측정하는 지역 목록 | `GET /regions` |
| 한국관광공사 고캠핑 | 캠핑장 위치와 바닥, 입지(바다·산·물가·도심 풍경) | `GET /B551011/GoCamping/basedList` |
| Open-Meteo | 시간별 돌풍, 풍향, 비, 기온 (6시간마다 미리 받고, 없으면 브라우저가 직접 부름) | `GET /v1/forecast` |

- 전국 질문에 나온 캠핑장은 손으로 만든 `data/matches.json`으로만 고캠핑과 잇습니다. 지역 질문은 그 지역에서 이름이 똑같은 곳이 하나뿐일 때와, 주소를 보고 확인한 `data/matches_region.json`으로 잇습니다.
- 버티는 바람은 추정값입니다. 근거와 한계는 사이트의 `/basis/`에 있습니다.

## 키를 지키는 방법
화면은 정적 파일이라 GenRank와 고캠핑 키를 전혀 쓰지 않습니다. 키는 자료를 받을 때만 `.env`나 GitHub Actions의 비밀 값에서 읽고, 오류 문구에도 주소나 키를 적지 않습니다.

## 시험
```
python tests/test_check.py
python tests/test_site.py
```

## 만든 방법
기획과 코드 작성, 시연 영상 제작에 Claude Code를 썼습니다.

출처: [GenRank.com](https://www.genrank.com/ko-kr/c/places-campsites)
