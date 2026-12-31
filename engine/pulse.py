"""Read-only observations. These never decide whether a user has solved a case."""
from time import monotonic, time
from math import isfinite
import re
import requests
from requests.exceptions import RequestException
from docker.errors import DockerException
from fastapi import HTTPException
from lab_console import lookup


def catalog(path):
    begin = monotonic()
    try:
        r = requests.get("http://127.0.0.1:" + path, timeout=1.5, allow_redirects=False)
    except RequestException:
        return None
    result = dict(code=r.status_code, ms=round((monotonic()-begin)*1000), count=None)
    if r.status_code == 200:
        try:
            rows = r.json()
            if isinstance(rows, list) and all(isinstance(x, dict) and "name" in x and "price" in x for x in rows):
                result["count"] = len(rows)
        except ValueError:
            pass
    return result


def history(cpu):
    end = int(time()) // 5 * 5
    query = 'probe_success{job="blackbox-products",endpoint=~"Direct Backend|Through Nginx"}'
    if cpu:
        cid = lookup("minimart-backend").id
        if not isinstance(cid,str) or not re.fullmatch("[a-f0-9]{64}",cid):
            return {}
        query = '100 * rate(container_cpu_usage_seconds_total{job="cadvisor",cpu="total",id="/docker/'+cid+'"}[30s])'
    r = requests.get("http://127.0.0.1:9090/api/v1/query_range",
                     params=dict(query=query,start=end-120,end=end,step=5),
                     timeout=2, allow_redirects=False)
    r.raise_for_status()
    series = {}
    for row in r.json()["data"]["result"]:
        label = "CPU" if cpu else row["metric"]["endpoint"]
        values = [None]*25
        for stamp, raw in row["values"]:
            i = 24 + int((stamp-end)/5)
            if 0 <= i <= 24 and isfinite(float(raw)):
                values[i] = round(float(raw),2)
        if any(v is not None for v in values):
            series[label] = values
    return series


def snapshot(case):
    if case not in ("INC-001","INC-002","INC-003"):
        raise HTTPException(404,"Unknown case")
    try:
        chart = history(case == "INC-003")
    except (RequestException, KeyError, TypeError, ValueError, DockerException, HTTPException):
        chart = {}
    return dict(chart=chart, direct=catalog("8000/products"), shop=catalog("8080/api/products"))
