import os
from pathlib import Path
from time import perf_counter

import psycopg
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from prometheus_client import Counter, Histogram, make_asgi_app
from psycopg.rows import dict_row

env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(env_path)

app = FastAPI(title="MiniMart API")
metrics_app = make_asgi_app()
app.mount("/metrics", metrics_app)

# Keep the label set small. Only monitor GETs to the three API routes.
ROUTES = ("/products", "/health", "/db-health")
REQUESTS = Counter(
    "minimart_http_requests_total",
    "Completed API requests by route and HTTP status class.",
    ["route", "status_class"],
)
DURATION = Histogram(
    "minimart_http_request_duration_seconds",
    "API handling time in seconds, including database work.",
    ["route"],
    buckets=(0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10),
)

# Start at zero so Prometheus can measure the first request and first error.
for route in ROUTES:
    DURATION.labels(route)
    for status_class in ("2xx", "3xx", "4xx", "5xx"):
        REQUESTS.labels(route, status_class)


class HttpMetrics:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        path = scope.get("path")
        if (scope["type"] != "http" or scope["method"] != "GET"
                or path not in ROUTES):
            return await self.app(scope, receive, send)

        start = perf_counter()
        # Unhandled exceptions before a response starts count as server errors.
        status = 500

        async def record_status(message):
            nonlocal status
            if message["type"] == "http.response.start":
                status = message["status"]
            await send(message)

        try:
            await self.app(scope, receive, record_status)
        finally:
            DURATION.labels(path).observe(perf_counter() - start)
            REQUESTS.labels(path, f"{status // 100}xx").inc()


app.add_middleware(HttpMetrics)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET"],
)


def get_connection():
    return psycopg.connect(
        host=os.getenv("DB_HOST", "127.0.0.1"),
        port=os.getenv("DB_PORT", "5432"),
        dbname=os.environ["POSTGRES_DB"],
        user=os.environ["POSTGRES_USER"],
        password=os.environ["POSTGRES_PASSWORD"],
        connect_timeout=3,
        row_factory=dict_row,
    )


@app.get("/health")
def health_check():
    return {"service": "MiniMart Backend", "status": "healthy"}


@app.get("/db-health")
def database_health():
    try:
        with get_connection() as conn:
            with conn.cursor() as cursor:
                cursor.execute("SELECT 1")
                cursor.fetchone()
        return {"database": "PostgreSQL", "status": "healthy"}
    except psycopg.Error:
        raise HTTPException(status_code=503, detail="Database unavailable")


@app.get("/products")
def get_products():
    try:
        with get_connection() as conn:
            with conn.cursor() as cursor:
                cursor.execute(
                    "SELECT id, name, price, category, color "
                    "FROM products ORDER BY id"
                )
                return cursor.fetchall()
    except psycopg.Error:
        raise HTTPException(status_code=503, detail="Unable to retrieve products")
