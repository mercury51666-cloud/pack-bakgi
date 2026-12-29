# 팩 박기

AI가 추천한 캠핑장마다 오늘 밤 돌풍에 텐트 팩이 버틸지 보여 주고, 그 바닥에 팩을 직접 박아 보는 웹 서비스입니다.

- **언제 쓰나:** 캠핑 전날 밤, 트렁크에 짐을 싸면서 어떤 팩을 챙길지 모를 때
- **왜 만들었나:** AI가 추천한 캠핑장 중 바닥을 확인한 212곳에서 170곳은 돌이나 판자 자리뿐이라 기본 V팩이 제대로 안 박힙니다. 그런데 추천 답변 1,271편(2026-12-06~12-27 주) 중 팩을 말한 답은 15편이었습니다.
- **결과:** AI에게 한 질문별로 몇 곳에서 팩이 뽑히는지, 몇 시에 뽑히는지, 무엇을 챙길지
- **다시 오는 이유:** 떠나는 날을 고르면 전날 저녁에 바뀐 예보를 다시 보는 일정을 달력에 넣어 줍니다

## 휴대폰 화면
![휴대폰 화면 세 장: AI가 추천한 캠핑장 텐트 목록, 바닥에 팩을 박는 화면, 밤이 지난 뒤 결과](docs/phone.png)

1. **목록:** AI에게 한 질문을 고르면 추천받은 캠핑장이 텐트로 서고, 팩이 뽑힐 곳은 주저앉습니다. 추천 횟수마다 GenRank.com의 그 캠핑장 페이지로 가는 링크가 있습니다.
2. **팩 박기:** 고캠핑에 적힌 그곳의 바닥에 팩을 두드려 박습니다.
3. **결과:** 몇 시에 뽑히는지와 다른 팩이었다면 어땠을지 보고, 챙길 것과 전날 알림으로 이어집니다.

화면은 폭 390px 휴대폰 크기에서 실제 예보로 찍었습니다(2026-12-29).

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
| Open-Meteo | 시간별 돌풍, 비, 기온 (브라우저에서 바로 부름) | `GET /v1/forecast` |

- 전국 질문에 나온 캠핑장은 손으로 만든 `data/matches.json`으로만 고캠핑과 잇습니다. 지역 질문은 그 지역에서 이름이 똑같은 곳이 하나뿐일 때와, 주소를 보고 확인한 `data/matches_region.json`으로 잇습니다.
- 버티는 바람은 추정값입니다. 근거와 한계는 사이트의 `/basis/`에 있습니다.

## 키를 지키는 방법
화면은 정적 파일이라 GenRank와 고캠핑 키를 전혀 쓰지 않습니다. 키는 자료를 받을 때만 `.env`나 GitHub Actions의 비밀 값에서 읽고, 오류 문구에도 주소나 키를 적지 않습니다.

## 매주 갱신
`.github/workflows/update.yml`이 월요일마다 새 주의 답변을 받아 GitHub Pages에 올립니다. 자료를 못 받으면 저장소의 지난 자료로 만듭니다.

## 시험
```
python tests/test_check.py
python tests/test_site.py
```

## 만든 방법
기획과 코드 작성에 Claude Code를 썼습니다.

출처: [GenRank.com](https://www.genrank.com/ko-kr/c/places-campsites)
