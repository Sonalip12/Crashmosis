from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="MiniMart API")

# Allow frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_methods=["GET"],
)


# Health Check API
@app.get("/health")
def health_check():
    return {
        "service": "MiniMart Backend",
        "status": "healthy"
    }


# Product Catalogue
products = [
    {
        "id": 0,
        "name": "Overtime jersey",
        "price": 1299,
        "category": "Clothing",
        "color": "Chilli red"
    },
    {
        "id": 1,
        "name": "All Star cap",
        "price": 599,
        "category": "Accessories",
        "color": "Midnight"
    },
    {
        "id": 2,
        "name": "Daydream headphones",
        "price": 2499,
        "category": "Tech",
        "color": "Oat milk"
    },
    {
        "id": 3,
        "name": "Circuit runners",
        "price": 2799,
        "category": "Shoes",
        "color": "Silver"
    },
    {
        "id": 4,
        "name": "Sling bag",
        "price": 899,
        "category": "Accessories",
        "color": "Cobalt"
    },
    {
        "id": 5,
        "name": "Cherry tee",
        "price": 799,
        "category": "Clothing",
        "color": "Butter"
    },
    {
        "id": 6,
        "name": "Oval shades",
        "price": 699,
        "category": "Accessories",
        "color": "Black"
    },
    {
        "id": 7,
        "name": "Wide leg jeans",
        "price": 1699,
        "category": "Clothing",
        "color": "Stonewash"
    },
    {
        "id": 8,
        "name": "Pocket digicam",
        "price": 3999,
        "category": "Tech",
        "color": "Cherry"
    }
]


# Products API
@app.get("/products")
def get_products():
    return products