"""Single-user local launcher. Start with Start-Crashmosis.cmd."""
import os
import secrets
import time
import webbrowser
from pathlib import Path

import uvicorn
from fastapi import Request
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles

os.environ["CRASHMOSIS_KEY"] = secrets.token_hex(32)
from main import app, KEY

SITE = Path(__file__).resolve().parents[1] / "frontend" / "dist" / "local-lab"
HOST = "127.0.0.1:8001"
ORIGIN = "http://" + HOST
ticket = secrets.token_urlsafe(32)
session = secrets.token_hex(32)
expires = time.monotonic() + 120
cookie = "crashmosis_local"
app.mount("/assets", StaticFiles(directory=SITE / "assets"), name="local-assets")


def matches(value, secret):
    return bool(secret) and secrets.compare_digest(value.encode(), secret.encode())


@app.middleware("http")
async def local(request: Request, call_next):
    global ticket
    path = request.url.path
    if request.headers.get("host") != HOST:
        return Response(status_code=403)
    if path == "/":
        result = FileResponse(SITE / "index.html")
    elif path == "/launch":
        result = HTMLResponse("""<!doctype html><meta charset=utf-8><title>Crashmosis</title>
<body style="background:#151021;color:#dcffae;font:20px system-ui;padding:10%">Opening Crashmosis…
<script>
const token = location.hash.slice(1);
history.replaceState(null, "", "/launch");
fetch("/session", {method:"POST", headers:{"X-Lab-Ticket": token},redirect:"error"})
.then(r=>{if(!r.ok)throw Error();location.replace("/#/incidents")})
.catch(()=>document.body.textContent="Link expired. Close the launcher and reopen Start-Crashmosis.cmd.");
</script>""")
    elif path == "/session":
        if (request.method != "POST" or request.headers.get("origin") != ORIGIN
                or time.monotonic() > expires or not matches(request.headers.get("x-lab-ticket",""), ticket)):
            return Response(status_code=403)
        ticket = ""
        result = Response(status_code=204)
        result.set_cookie(cookie, session, httponly=True, samesite="strict", path="/incidents")
    elif path.startswith("/incidents/"):
        if (request.headers.get("x-lab-client") != "local"
                or request.headers.get("origin",ORIGIN) != ORIGIN
                or request.headers.get("sec-fetch-site") != "same-origin"
                or not matches(request.cookies.get(cookie,""), session)):
            return JSONResponse({"detail":"Local session expired"},status_code=401)
        # Only the internal request sees the engine credential.
        request.scope["headers"] = [(k,v) for k,v in request.scope["headers"]
                                    if k.lower()!=b"x-crashmosis-key"] + [(b"x-crashmosis-key", KEY.encode())]
        result = await call_next(request)
    else:
        result = await call_next(request)
    result.headers["Cache-Control"] = "no-store"
    result.headers["X-Frame-Options"] = "DENY"
    result.headers["Referrer-Policy"] = "no-referrer"
    return result


class LocalServer(uvicorn.Server):
    async def startup(self, sockets=None):
        await super().startup(sockets)
        if self.started:
            webbrowser.open(ORIGIN + "/launch#" + ticket)


if __name__ == "__main__":
    LocalServer(uvicorn.Config(app, host="127.0.0.1", port=8001, proxy_headers=False)).run()
