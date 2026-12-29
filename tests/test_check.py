"""가짜 서버로 확인 프로그램 전체를 돌려 본다: python tests/test_check.py"""
import http.server, json, os, subprocess, sys, tempfile, threading
from pathlib import Path
from urllib.parse import parse_qs, urlparse
hits = {"n": 0, "limited": False}
CAMPS = [{"facltNm": "솔향기 캠핑장", "siteBottomCl1": "0", "siteBottomCl2": "30", "siteBottomCl3": "5"},
         {"facltNm": "자라섬오토캠핑장", "siteBottomCl1": "12"}, {"facltNm": "하늘캠핑장", "siteBottomCl1": "1"}, {"facltNm": "하늘 야영장", "siteBottomCl2": "1"}]
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        u = urlparse(self.path); q = parse_qs(u.query); hits["n"] += 1; code, extra = 200, {}
        if "basedList" in u.path:
            body = {"response": {"body": {"items": {"item": CAMPS}, "totalCount": 4}}} if q["serviceKey"] == ["a+b/=="] else {"error": 1}
        elif self.headers.get("Authorization") != "Bearer good": code, body = 401, {}
        elif u.path.endswith("/questions"):
            body = {"questions": [{"slug": "q1", "status": "active", "region_id": None}, {"slug": "old", "status": "retired"}, {"slug": "r", "status": "active", "region_id": "x"}]}
        elif not hits["limited"]: hits["limited"] = True; code, body, extra = 429, {}, {"Retry-After": "0"}
        else:
            e = [{"id": "1", "name": "솔향기캠핑장"}, {"id": "2", "name": "자라섬 캠핑장"}, {"id": "3", "name": "하늘캠핑장"}, {"id": "4", "name": "없는곳"}]
            body = {"question": {"slug": "q1", "text": "질문"}, "week_start": q.get("week", ["2026-12-27"])[0], "responses": [
                {"model_id": "a", "status": "ok", "response_text": "바람직한 곳입니다. 데크길이 예뻐요.", "entities": e},
                {"model_id": "b", "status": "ok", "response_text": "파쇄석 자리입니다. 강풍에 주의하세요.", "entities": e[:1]},
                {"model_id": "c", "status": "failed", "response_text": ""}]}
        b = json.dumps(body).encode(); self.send_response(code)
        for k, v in extra.items(): self.send_header(k, v)
        self.end_headers(); self.wfile.write(b)
s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); threading.Thread(target=s.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{s.server_port}"
def run(key, raw):
    env = dict(os.environ, GENRANK_API_KEY=key, GOCAMPING_API_KEY="a+b/==", GENRANK_BASE=base, GOCAMPING_BASE=base, PACK_RAW=raw, PACK_GAP="0")
    return subprocess.run([sys.executable, str(Path(__file__).parent.parent / "scripts" / "check.py"), "--weeks", "2"], env=env, capture_output=True, encoding="utf-8")
with tempfile.TemporaryDirectory() as t:
    r = run("good", t); print(r.stdout, r.stderr)
    for want in ("읽은 답변: 4편", "바닥을 말한 답변: 2/4", "바람을 말한 답변: 2/4", "맞는 곳: 3/4", "정해지는 곳: 2곳", "있는 곳: 2곳"):
        assert want in r.stdout, want
    n = hits["n"]; assert run("good", t).returncode == 0; assert hits["n"] - n == 2, "저장한 응답을 다시 받음"
with tempfile.TemporaryDirectory() as t:
    r = run("bad", t); assert r.returncode == 1 and "키가 맞지" in r.stdout and "bad" not in r.stdout + r.stderr
print("모두 통과")
