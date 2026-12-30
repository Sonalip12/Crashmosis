"""One bounded job inside the local MiniMart backend. No changes to CPU settings."""
import json
import time
from fastapi import HTTPException
from lab_console import lookup, status
from verification import verify_recovery

# The kernel releases the exclusive lock on exit. The stop marker only
# affects this lab job. No host process IDs or arbitrary commands are used.
LOCK = """
import fcntl,os,time
fd=os.open('/tmp/.crashmosis-inc003.lock',os.O_RDWR|os.O_CREAT|os.O_NOFOLLOW,0o600)
def acquire():
    try:
        fcntl.flock(fd,fcntl.LOCK_EX|fcntl.LOCK_NB)
        return True
    except BlockingIOError:
        return False
"""
WORKER = LOCK + """
if not acquire():
    raise SystemExit(1)
os.ftruncate(fd,0)
end=time.monotonic()+180
while time.monotonic()<end and not os.pread(fd,1,0):
    until=time.monotonic()+0.02
    while time.monotonic()<until:
        pass
"""
PROBE = LOCK + """
import sys,json
from pathlib import Path
root=Path('/sys/fs/cgroup')
def sample():
    return {k:int(v) for k,v in (line.split() for line in (root/'cpu.stat').read_text().splitlines())}
def running():
    if not acquire():
        return True
    fcntl.flock(fd,fcntl.LOCK_UN)
    return False
stopped=sys.argv[1]=='stop' and running()
if stopped:
    os.pwrite(fd,b'1',0)
start=time.monotonic()
a=sample()
time.sleep(1)
b=sample()
duration=time.monotonic()-start
q,p=(root/'cpu.max').read_text().split()
print(json.dumps(dict(limit=None if q=='max' else int(q)/int(p),
    usage=round((b['usage_usec']-a['usage_usec'])/duration/10000,1),
    periods=b['nr_periods']-a['nr_periods'],
    throttled=b['nr_throttled']-a['nr_throttled'],
    active=running(),stopped=stopped)))
"""
attempt = "idle"


def backend():
    c = lookup("minimart-backend")
    if c.status != "running":
        raise HTTPException(409, "Backend stopped. Use INC-001 Reset first.")
    return c


def sample(c, stop=False):
    r = c.exec_run(["python", "-c", PROBE, "stop" if stop else "read"])
    if r.exit_code:
        raise HTTPException(503, "Cannot sample the backend. Check Linux cgroup v2 and try again.")
    return json.loads(r.output)


def report(s):
    checks = verify_recovery()
    checks["job_stopped"] = not s["active"]
    checks["recovered"] = checks["recovered"] and checks["job_stopped"]
    checks["sample"] = s
    checks["manual"] = attempt == "manual"
    return checks


def verify():
    return report(sample(backend()))


def start():
    global attempt
    c = backend()
    before = sample(c)
    if before["active"]:
        raise HTTPException(409, "Job already active. Use Verify or Reset.")
    if before["limit"] != 0.5:
        raise HTTPException(409, "The lab needs a 0.50 CPU limit. See INC-003-quickstart.md.")
    if not verify_recovery()["recovered"]:
        raise HTTPException(409, "Restore all four MiniMart paths first.")
    attempt = "idle"
    try:
        c.exec_run(["python", "-c", WORKER], detach=True)
        for _ in range(3):
            s = sample(c)
            if s["active"] and s["throttled"] > 0:
                checks = report(s)
                if all(checks[k] for k in ("backend_healthy","database_healthy","products_available","nginx_working")):
                    attempt = "running"
                    return {"incident_id":"INC-003", "status":"Triggered", "checks":checks}
                break
        raise HTTPException(409, "Could not confirm throttling with a healthy catalog. Load stopped.")
    except Exception:
        sample(c, stop=True)
        raise


def reset():
    global attempt
    attempt = "idle"
    checks = report(sample(backend(), stop=True))
    if not checks["recovered"]:
        raise HTTPException(503, detail={"message":"Recovery incomplete. Check the API and proxy.", "checks":checks})
    return {"status":"Recovered","checks":checks}


def terminal(payload):
    global attempt
    cmd=payload.get("command")
    if set(payload)!={"command"} or cmd not in ("docker ps","docker ps -a","show cpu","show jobs","stop batch","check products"):
        raise HTTPException(400,"Unsupported command. Type help.")
    if cmd.startswith("docker"):
        return {"output":status(cmd.endswith("-a"))}
    if cmd=="check products":
        from verification import check_service
        begin=time.monotonic()
        ok=check_service("http://127.0.0.1:8080/api/products",check_products=True)
        return {"output":f"Catalog via Nginx · {'9 products' if ok else 'failed'} · {(time.monotonic()-begin)*1000:.0f} ms (one request)"}
    s=sample(backend(),stop=cmd=="stop batch")
    if cmd=="stop batch":
        if s["stopped"] and not s["active"]:
            if attempt=="running":
                attempt="manual"
            out="Batch stopped. Compare a fresh CPU sample, then click Verify."
        else:
            out="No stop confirmed. Click Verify for current status."
    elif cmd=="show jobs":
        out="Lab batch · "+("running" if s["active"] else "inactive")
    else:
        limit="unlimited" if s["limit"] is None else str(s["limit"])+" cores"
        out=(f"Limit · {limit}\nCPU · {s['usage']}% of one core\n"
             f"Throttled periods · {s['throttled']} of {s['periods']} (last second)")
    return {"output":out,"sample":s}
