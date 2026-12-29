"""AI가 추천한 캠핑장 전부의 밤바람 예보를 한 번에 받아 data/winds.json에 둔다. 키가 필요 없다.
  python scripts/forecast.py
첫 화면이 수백 곳의 예보를 방문자마다 새로 받으면 느리고 Open-Meteo 한도에 걸린다. 그래서 미리 받아 둔다.
못 받으면 배포된 사이트(SITE_URL)의 지난 파일을 그대로 쓰고, 그것도 없으면 브라우저가 직접 받는다."""
import json, os, sys, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILE = ROOT / "data" / "winds.json"
API = "https://api.open-meteo.com/v1/forecast?latitude={}&longitude={}&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m,precipitation,temperature_2m&wind_speed_unit=ms&timezone=Asia%2FSeoul&past_days=1&forecast_days=8"


def get(url):
    for wait in (5, 20, 0):
        try:
            with urllib.request.urlopen(url, timeout=60) as r:
                return json.load(r)
        except (OSError, ValueError) as e:
            if not wait:
                raise
            print(f"  다시 시도합니다 ({type(e).__name__})")
            time.sleep(wait)


def nights(h):
    """시간별 예보 -> 날짜마다 밤 9시부터 아침 6시까지 [돌풍 10, 풍향 10, 기온 10, 비 10, 가장 센 바람, 12시간 전부터의 비]"""
    out = {}
    for i, t in enumerate(h["time"]):
        s = slice(i, i + 10)
        g = h["wind_gusts_10m"][s]
        if not t.endswith("T21:00") or len(g) < 10 or None in g:
            continue
        rain = [v or 0 for v in h["precipitation"]]
        out[t[:10]] = [round(v) for v in g] + [round(v or 0) for v in h["wind_direction_10m"][s]] + [round(v, 1) for v in h["temperature_2m"][s]] \
            + rain[s] + [max(h["wind_speed_10m"][s]), round(sum(rain[max(0, i - 12):i + 10]), 1)]
    return out


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    camps = [x for x in json.loads((ROOT / "data" / "pack.json").read_text(encoding="utf-8"))["camps"] if "ai" in x]
    try:
        out = {}
        for n in range(0, len(camps), 200):
            part = camps[n:n + 200]
            rows = get(API.format(",".join(str(x["y"]) for x in part), ",".join(str(x["x"]) for x in part)))
            if len(rows) != len(part):
                raise ValueError("예보 수가 다릅니다")
            for x, r in zip(part, rows):
                for day, v in nights(r["hourly"]).items():
                    out.setdefault(day, {})[x["id"]] = v
        data = {"at": int(time.time() * 1000), "nights": out}
        print(f"캠핑장 {len(camps)}곳, 밤 {len(out)}개의 예보를 받았습니다.")
    except (OSError, ValueError, KeyError, TypeError) as e:
        old = os.environ.get("SITE_URL", "").rstrip("/")
        print(f"예보를 못 받았습니다 ({type(e).__name__}).")
        try:
            data = get(old + "/winds.json") if old else None
        except (OSError, ValueError):
            data = None
        if not data:
            return
        print("배포된 지난 예보를 이어 씁니다.")
    FILE.write_text(json.dumps(data, separators=(",", ":")), encoding="utf-8")


if __name__ == "__main__":
    main()
