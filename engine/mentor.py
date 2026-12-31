"""Offline nearest-neighbour hint retrieval for the single-user Crashmosis lab."""
from collections import Counter
from math import log, sqrt
import re
import secrets
import night_ai
from fastapi import HTTPException

BANK = {
    "INC-001": [
        ('start where first investigate empty shop products missing', '',
         'The storefront loads its products separately. Run docker ps -a to see whether the API that supplies them is available.'),
        ('database db health postgres failed all checks', '',
         'All four checks depend on the API. If it is offline, even the database check fails before reaching PostgreSQL. Check the backend state first.'),
        ('containers docker running list missing service', 'docker ps',
         'docker ps only lists running containers. Use docker ps -a to reveal services that exited.'),
        ('exited backend stopped docker ps status', 'docker ps -a',
         'Compare the three states in docker ps -a. Exited means the service has stopped. The backend supplies the catalog and handles the database check.'),
        ('logs application shutdown complete process crash backend', 'docker logs minimart-backend',
         'Application shutdown complete means the API finished stopping. Earlier 200 entries describe past requests. Compare the last log event with docker ps -a.'),
        ('gateway proxy nginx 502 network', '',
         'A 502 means Nginx could not get a valid upstream response. When the direct API fails too, inspect the backend before editing the proxy.'),
        ('recovery verify healthy running again', 'docker start minimart-backend',
         'The backend can take a moment to accept requests after startup. Verify again and look for both product paths to pass.'),
    ],
    "INC-002": [
        ('start where first investigate empty shop products missing', '',
         'The direct API bypasses Nginx. When only the storefront fails, inspect the extra hop with show upstream.'),
        ('containers docker running status healthy', 'docker ps',
         'Running only confirms the container process exists. Use check proxy to test whether Nginx can actually retrieve products.'),
        ('gateway 502 error proxy nginx route', 'check proxy',
         'HTTP 502 means Nginx could not get a valid response from its upstream. A healthy direct API narrows the fault to the route between them. Run show upstream.'),
        ('upstream proxy destination address port configuration', 'show upstream',
         'The upstream is where Nginx sends /api/products. In proxy_pass the number after the hostname is the destination port. Compare it with show backend.'),
        ('backend port container api network', 'show backend',
         'The API’s listening port and Nginx’s destination port must match. Compare show backend with show upstream inside the lab. The port in your browser serves Crashmosis itself.'),
        ('syntax test valid nginx ok failed', 'nginx -t',
         'A syntax test checks whether Nginx can read the file. A wrong port can still be valid syntax. Use check proxy to test the live route.'),
        ('edited configuration changed still failed', 'set upstream 8000',
         'Editing the file alone leaves existing workers on their previous settings. Validate the file with nginx -t and check which action applies it to running workers.'),
        ('recovery verify reload healthy', 'nginx -s reload',
         'After a reload, check proxy tests the active configuration. A 200 with all nine products is the signal to Verify.'),
    ],
    "INC-003": [
        ('start where first investigate slow but healthy', '',
         'Passing checks mean requests succeeded. They can still be slow when another job competes for CPU. Use show cpu and compare it with show jobs.'),
        ('cpu limit cores quota percent usage', 'show cpu',
         'The percentage is relative to one core. A 0.50 CPU limit means 50% of one core can use the entire allowance. Check throttled periods as well.'),
        ('throttled periods throttling scheduler', 'show cpu',
         'Throttling means the container used its CPU allowance and had to wait. For example, 9 of 10 means it hit the limit in nine scheduling periods. Repeat show cpu to see if it persists.'),
        ('jobs batch running background process', 'show jobs',
         'The lab batch is a background workload sharing the API’s CPU budget. Use show jobs to distinguish that extra work from the catalog service you need to keep online.'),
        ('response latency time milliseconds ms products', 'check products',
         'The API can spend time waiting for CPU even when all nine products arrive. Compare several check products timings with show cpu. A single request cannot establish a slowdown.'),
        ('docker containers running status healthy', 'docker ps',
         'A running container can exhaust its CPU allowance. Use show cpu to see how often the scheduler makes it wait.'),
        ('recovery verify inactive stopped', 'stop batch',
         'With the extra workload gone, compare a fresh CPU sample with your earlier one. Verify checks both the catalog and whether the batch was stopped manually.'),
    ],
}


def terms(text):
    return Counter(re.findall(r"[a-z0-9]+", text.lower()))


documents = [terms(row[0]) for rows in BANK.values() for row in rows]
frequency = Counter(word for doc in documents for word in doc)
weights = {w: 1 + log((1+len(documents))/(1+n)) for w,n in frequency.items()}


def vector(text):
    raw = {w: n*weights[w] for w,n in terms(text).items() if w in weights}
    norm = sqrt(sum(v*v for v in raw.values())) or 1
    return {w:v/norm for w,v in raw.items()}


# Access is serialized by main.exclusive. State lasts for this engine process.
sessions = {}


def begin(case, result):
    sessions[case] = dict(token=secrets.token_hex(12), used=[], answers=[], sources=[], questions={}, actions=[], active=True, checks=result.get("checks",{}).copy())
    return result


def observed(case, command, result):
    session = sessions.get(case)
    if session and session["active"]:
        if "sample" in result:
            session["checks"]["sample"] = result["sample"]
        if command == "docker ps -a" and case != "INC-001":
            command = "docker ps"
        session["actions"] = (session["actions"] + [command])[-12:]
    return result


def finish(case, result):
    if case not in sessions:
        return result
    sessions[case]["checks"] = result.get("checks",result).copy()
    if sessions[case]["checks"].get("recovered"):
        sessions[case]["active"] = False
    return result


def view(case):
    s = sessions.get(case)
    if not s:
        return {"active":False, "hints":[], "remaining":0, "token":""}
    return {"gemini":night_ai.enabled(),"sources":list(s["sources"]),"active":s["active"], "hints":list(s["answers"]),
            "remaining":3-len(s["used"]), "token":s["token"]}


def ask(case, payload):
    s = sessions.get(case)
    if not s or not s["active"] or payload.get("token") != s["token"]:
        raise HTTPException(409,"Attempt changed. Reopen the case to refresh.")
    if len(s["used"]) >= 3:
        raise HTTPException(429,"All three hints have been used.")
    if payload.get("number") != len(s["used"])+1:
        raise HTTPException(409,"Hint history changed. Reopen the case to refresh.")
    q = payload.get("question","")
    if not isinstance(q,str) or len(q)>200:
        raise HTTPException(400,"Keep your question under 200 characters.")
    # Cache only questions that earned a hint in this attempt. Blank requests
    # deliberately advance to the next clue. Preserve order and numeric tokens.
    key = tuple(re.findall(r"\w+", q.casefold()))
    if key in s["questions"]:
        n = s["questions"][key]
        return {**view(case), "notice": f"See hint {n} above for your earlier answer. No extra hint used."}
    # Match explicit symptoms before using similarity and command history.
    patterns = {
        "INC-001": [(r"database|postgres|all .*fail|every|\bdb\b",1),(r"502|gateway|nginx",5),(r"log|shutdown",4),(r"exit|stopped",3)],
        "INC-002": [(r"syntax|nginx -t",5),(r"502|bad gateway",2),(r"upstream|proxy_pass",3),(r"port|800[01]",4),(r"running",1)],
        "INC-003": [(r"thrott|period",2),(r"slow|latency|delay|\bms\b",4),(r"job|batch|workload",3),(r"quota|core|50|limit|percent",1)]
    }
    intent = next((i for pattern,i in patterns[case] if re.search(pattern,q.lower())),None)
    query = vector(q)
    if not night_ai.enabled() and q.strip() and intent is None and not any(
        set(terms(keys)).intersection(query) for keys,_,_ in BANK[case]
    ) and not re.search(r"help|hint|stuck|fix|what to do|next|solve|why|issue",q.lower()):
        topics = {"INC-001":"API health, PostgreSQL or container states",
                  "INC-002":"502 errors, ports or Nginx configuration",
                  "INC-003":"CPU limits, latency or background jobs"}
        return {**view(case),"notice":f"That topic is outside this offline guide. Try {topics[case]}. No hint used."}
    scores = {}
    for i,(keywords,action,_) in enumerate(BANK[case]):
        if i in s["used"]:
            continue
        recent = s["actions"][::-1]
        if action in ("docker start minimart-backend","set upstream 8000","nginx -s reload","stop batch") and action not in recent:
            continue
        similarity = sum(query.get(w,0)*v for w,v in vector(keywords).items())
        progress = 0.24/(1+recent.index(action)) if action in recent else 0
        scores[i] = similarity + progress + (2 if intent == i else 0)
    index = max(scores,key=scores.get)
    answer = BANK[case][index][2]
    checks = s["checks"]
    sample = checks.get("sample") or {}
    if case == "INC-003" and index in (1,2,4) and "throttled" in sample:
        answer = f'Last sample · {sample["usage"]}% of one core, {sample["throttled"]}/{sample["periods"]} periods throttled. ' + answer
    if case == "INC-002" and index in (0,2,3,4) and checks.get("products_available") and checks.get("nginx_working") is False:
        answer = "Last check · Direct API passed, Nginx failed. " + answer
    answer, source = night_ai.hint(case, s, q, answer)
    if answer is None:
        return {**view(case), "notice":"Ask about the current MiniMart incident. No hint used."}
    s["sources"].append(source)
    s["used"].append(index)
    s["answers"].append(answer)
    if key:
        s["questions"][key] = len(s["answers"])
    return view(case)
