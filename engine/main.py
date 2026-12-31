"""Crashmosis local lab API. Save as engine/main.py and use one worker."""
import mentor
import os
import secrets
from threading import Lock
from time import sleep

from docker.errors import DockerException
from fastapi import Depends, FastAPI, HTTPException, Security
from fastapi.security import APIKeyHeader
from requests.exceptions import RequestException
from starlette.middleware.trustedhost import TrustedHostMiddleware

from incidents import backend_down, recover_backend
from verification import verify_recovery

KEY = os.environ.get("CRASHMOSIS_KEY", "")
if len(KEY) < 32:
    raise RuntimeError("Set CRASHMOSIS_KEY in the engine terminal before starting.")

key_header = APIKeyHeader(name="X-Crashmosis-Key", auto_error=False)


def authorize(value: str | None = Security(key_header)):
    if not value or not secrets.compare_digest(value.encode(), KEY.encode()):
        raise HTTPException(401, "Missing or incorrect lab key")


app = FastAPI(title="Crashmosis Incident Engine", version="0.1.0",
              dependencies=[Depends(authorize)])
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])

# Only one operation can change or inspect the lab at a time.
lock = Lock()


def exclusive():
    if not lock.acquire(blocking=False):
        raise HTTPException(409, "Another lab operation is in progress")
    try:
        yield
    finally:
        lock.release()


def operate(action):
    try:
        return action()
    except (DockerException, RequestException) as exc:
        raise HTTPException(503, "Docker operation failed. Check Docker Desktop and the MiniMart containers.") from exc


@app.get("/incidents/INC-001/verify", dependencies=[Depends(exclusive)])
def verify():
    """Check the four MiniMart paths without changing any containers."""
    return mentor.finish("INC-001", verify_recovery())


@app.post("/incidents/INC-001/start", dependencies=[Depends(exclusive)])
def start():
    """Stop only the MiniMart backend if the baseline checks all pass."""
    before = verify_recovery()
    if not before["recovered"]:
        raise HTTPException(409, detail={"message": "MiniMart must be healthy first", "checks": before})
    result = operate(backend_down)
    if result.get("status") != "Triggered":
        raise HTTPException(409, detail=result)
    after = verify_recovery()
    if after["backend_healthy"] or after["products_available"] or after["nginx_working"]:
        raise HTTPException(409, detail={"message": "Outage unconfirmed. Run reset.", "checks": after})
    return mentor.begin("INC-001", {**result, "checks": after})


@app.post("/incidents/INC-001/reset", dependencies=[Depends(exclusive)])
def reset():
    """Start MiniMart's backend and wait for the API and catalog to recover."""
    operate(recover_backend)
    for attempt in range(6):
        if attempt:
            sleep(1)
        checks = verify_recovery()
        if checks["recovered"]:
            return mentor.finish("INC-001", {"incident_id": "INC-001", "status": "Recovered", "checks": checks})
    raise HTTPException(503, detail={"message": "Recovery not confirmed. Inspect failed checks.", "checks": checks})


@app.post("/incidents/INC-001/terminal", dependencies=[Depends(exclusive)])
def terminal(payload: dict):
    """Run one predefined operation against the local MiniMart lab."""
    from lab_console import dispatch
    return mentor.observed("INC-001", payload.get("command"), operate(lambda: dispatch(payload)))


import wrong_turn


@app.post("/incidents/INC-002/start", dependencies=[Depends(exclusive)])
def start_wrong_turn():
    return mentor.begin("INC-002", operate(wrong_turn.start))


@app.get("/incidents/INC-002/verify", dependencies=[Depends(exclusive)])
def verify_wrong_turn():
    return mentor.finish("INC-002", operate(wrong_turn.verify))


@app.post("/incidents/INC-002/reset", dependencies=[Depends(exclusive)])
def reset_wrong_turn():
    return mentor.finish("INC-002", operate(wrong_turn.reset))


@app.post("/incidents/INC-002/terminal", dependencies=[Depends(exclusive)])
def terminal_wrong_turn(payload: dict):
    return mentor.observed("INC-002", payload.get("command"), operate(lambda: wrong_turn.terminal(payload)))


import pressure


@app.post("/incidents/INC-003/start", dependencies=[Depends(exclusive)])
def start_pressure():
    return mentor.begin("INC-003", operate(pressure.start))


@app.get("/incidents/INC-003/verify", dependencies=[Depends(exclusive)])
def verify_pressure():
    return mentor.finish("INC-003", operate(pressure.verify))


@app.post("/incidents/INC-003/reset", dependencies=[Depends(exclusive)])
def reset_pressure():
    return mentor.finish("INC-003", operate(pressure.reset))


@app.post("/incidents/INC-003/terminal", dependencies=[Depends(exclusive)])
def terminal_pressure(payload: dict):
    return mentor.observed("INC-003", payload.get("command"), operate(lambda: pressure.terminal(payload)))


@app.get("/incidents/{case}/mentor", dependencies=[Depends(exclusive)])
def hint_history(case: str):
    return mentor.view(case)


@app.post("/incidents/{case}/mentor", dependencies=[Depends(exclusive)])
def request_hint(case: str, payload: dict):
    return mentor.ask(case, payload)


@app.get("/incidents/{case}/pulse")
def pulse(case: str):
    from pulse import snapshot
    return snapshot(case)
