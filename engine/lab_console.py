"""Fixed Docker SDK operations. No subprocess, shell or user-supplied targets."""
import re

from fastapi import HTTPException
from incidents import client

SERVICES = {
    "minimart-frontend": "frontend",
    "minimart-backend": "backend",
    "minimart-db": "database",
}


def lookup(name):
    container = client.containers.get(name)
    labels = container.labels or {}
    if (labels.get("com.docker.compose.project") != "minimart"
            or labels.get("com.docker.compose.service") != SERVICES[name]):
        raise HTTPException(409, "Unexpected Compose project or service. Check the MiniMart stack.")
    return container


def status(include_stopped):
    rows = ["CONTAINER              STATE"]
    for name in SERVICES:
        state = lookup(name).status
        if include_stopped or state == "running":
            rows.append(f"{name:<23}{state}")
    return "\n".join(rows)


def logs():
    # Limit the view to fixed lifecycle messages and known access log fields.
    # Never forward raw log lines, headers, query strings or tracebacks.
    raw = lookup("minimart-backend").logs(tail=100).decode("utf-8", errors="replace")
    rows = []
    for line in raw.splitlines():
        event = re.search(r'GET (/(?:health|db-health|products)) HTTP/[0-9.]+" (\d{3})\b', line)
        if event:
            rows.append(f"GET {event[1]}  {event[2]}")
        elif "Application startup complete" in line:
            rows.append("Application startup complete")
        elif "Application shutdown complete" in line:
            rows.append("Application shutdown complete")
        elif "Shutting down" in line:
            rows.append("Shutting down")
    return "\n".join(rows[-12:]) or "No recent lifecycle or catalog events."


def start_backend():
    container = lookup("minimart-backend")
    if container.status == "running":
        return "Backend already running. Use Verify to check the catalog."
    if container.status != "exited":
        raise HTTPException(409, "Backend must be exited before starting it.")
    container.start()
    return "Backend start requested. Wait a few seconds, then click Verify."


ACTIONS = {
    "docker ps": lambda: status(False),
    "docker ps -a": lambda: status(True),
    "docker logs minimart-backend": logs,
    "docker start minimart-backend": start_backend,
}


def dispatch(payload):
    command = payload.get("command")
    if set(payload) != {"command"} or not isinstance(command, str) or command not in ACTIONS:
        raise HTTPException(400, "Unsupported command. Type help for the lab commands.")
    return {"output": ACTIONS[command]()}
