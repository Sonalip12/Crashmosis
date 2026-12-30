"""INC-002. Only two literal upstream values in the MiniMart container are allowed."""
import time
import requests
from fastapi import HTTPException
from lab_console import lookup, status
from verification import verify_recovery

PATH = "/etc/nginx/conf.d/default.conf"
GOOD = b"proxy_pass http://backend:8000/;"
BAD = b"proxy_pass http://backend:8001/;"
DIRECT = ("backend_healthy", "database_healthy", "products_available")


def fail(message, code=409):
    raise HTTPException(code, message)


def execute(container, args):
    result = container.exec_run(args)
    if result.exit_code != 0:
        fail("Nginx operation failed. Check the frontend and use Reset.", 503)
    return result.output


def read(container):
    content = execute(container, ["cat", PATH])
    if content.count(b"proxy_pass") != 1 or not any(
            line.strip() in (GOOD, BAD) for line in content.splitlines()):
        fail("Unrecognized Nginx configuration. No automatic edit is allowed.")
    return content


def frontend():
    c = lookup("minimart-frontend")
    if c.status != "running":
        fail("Start the MiniMart frontend first.")
    for mount in c.attrs.get("Mounts", []):
        dest = mount["Destination"].rstrip("/")
        if PATH == dest or PATH.startswith(dest + "/"):
            fail("Refusing to change a mounted Nginx configuration.")
    return c


def change(c, old, new):
    before = read(c)
    if old not in before:
        fail("Unexpected upstream. Inspect the lab configuration.")
    # BusyBox sed writes to a temporary file then renames it. Only fixed arguments.
    expr = ("s|backend:8000/|backend:8001/|" if new == BAD
            else "s|backend:8001/|backend:8000/|")
    execute(c, ["sed", "-i", "/^[[:space:]]*proxy_pass /" + expr, PATH])
    if read(c) != before.replace(old, new):
        fail("Unexpected configuration change. Use Reset.", 503)


def reload_config(c):
    execute(c, ["nginx", "-t"])
    execute(c, ["nginx", "-s", "reload"])


def restore(c):
    if BAD in read(c):
        change(c, BAD, GOOD)
    reload_config(c)


def gateway_code():
    try:
        with requests.get("http://127.0.0.1:8080/api/products", timeout=3,
                          allow_redirects=False, stream=True) as response:
            return response.status_code
    except requests.RequestException:
        return None


def start():
    c = frontend()
    if GOOD not in read(c) or not verify_recovery()["recovered"]:
        fail("Restore MiniMart and the original Nginx route before starting.")
    execute(c, ["nginx", "-t"])
    try:
        change(c, GOOD, BAD)
        reload_config(c)
        for _ in range(10):
            time.sleep(0.35)
            if gateway_code() == 502:
                checks = verify_recovery()
                if all(checks[k] for k in DIRECT) and not checks["nginx_working"]:
                    return {"incident_id":"INC-002", "status":"Triggered", "checks":checks}
                break
        fail("Could not confirm an isolated 502. Verify the restored route.")
    except Exception:
        restore(c)
        raise


def verify():
    checks = verify_recovery()
    if GOOD not in read(frontend()):
        checks["recovered"] = False
        checks["nginx_working"] = False
    return checks


def reset():
    restore(frontend())
    for _ in range(6):
        time.sleep(0.5)
        checks = verify()
        if checks["recovered"]:
            return {"incident_id":"INC-002", "status":"Recovered", "checks":checks}
    raise HTTPException(503, detail={"message":"Original route restored. Check MiniMart health.",
                                     "checks":checks})


def terminal(payload):
    command = payload.get("command")
    if set(payload) != {"command"} or not isinstance(command, str):
        fail("Expected one command.", 400)
    if command in ("docker ps", "docker ps -a"):
        return {"output":status(command.endswith("-a"))}
    c = frontend()
    if command == "show upstream":
        output = next(line.strip().decode("ascii") for line in read(c).splitlines()
                      if line.strip() in (GOOD, BAD))
    elif command == "show backend":
        backend = lookup("minimart-backend")
        ports = backend.attrs.get("NetworkSettings", {}).get("Ports", {})
        output = "MiniMart API · " + backend.status + "\nContainer ports: " + ", ".join(sorted(ports))
    elif command == "check proxy":
        output = "GET /api/products · " + str(gateway_code() or "unreachable")
    elif command == "nginx -t":
        execute(c, ["nginx", "-t"])
        output = "Syntax OK. This test does not check upstream connectivity."
    elif command == "set upstream 8000":
        if BAD not in read(c):
            fail("Original port already configured. Test and reload Nginx.")
        change(c, BAD, GOOD)
        output = "Updated container configuration. Test and reload Nginx to apply."
    elif command == "nginx -s reload":
        if GOOD not in read(c):
            fail("Fix the upstream port before reloading.")
        reload_config(c)
        output = "Configuration tested. Reload requested. Wait a moment and click Verify."
    else:
        fail("Unsupported command. Type help for the lab commands.", 400)
    return {"output":output}
