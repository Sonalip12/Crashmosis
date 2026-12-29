from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import psycopg
from psycopg.rows import dict_row
from dotenv import load_dotenv
from pathlib import Path
from prometheus_client import make_asgi_app
import os

# Load environment variables
env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(env_path)

app = FastAPI(title="MiniMart API")

# Prometheus monitoring endpoint
metrics_app = make_asgi_app()

app.mount("/metrics", metrics_app)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_methods=["GET"],
)


# Database connection
def get_connection():
    return psycopg.connect(
        host=os.getenv("DB_HOST", "127.0.0.1"),
        port=os.getenv("DB_PORT", "5432"),
        dbname=os.environ["POSTGRES_DB"],
        user=os.environ["POSTGRES_USER"],
        password=os.environ["POSTGRES_PASSWORD"],
        connect_timeout=3,
        row_factory=dict_row
    )


# Backend health check
@app.get("/health")
def health_check():
    return {
        "service": "MiniMart Backend",
        "status": "healthy"
    }


# Database health check
@app.get("/db-health")
def database_health():
    try:
        with get_connection() as conn:
            with conn.cursor() as cursor:
                cursor.execute("SELECT 1")
                cursor.fetchone()

        return {
            "database": "PostgreSQL",
            "status": "healthy"
        }

    except psycopg.Error:
        raise HTTPException(
            status_code=503,
            detail="Database unavailable"
        )


# Fetch products from PostgreSQL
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
        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve products"
        )