import requests


def check_service(url, check_products=False):
    try:
        response = requests.get(url, timeout=5)

        if response.status_code != 200:
            return False

        data = response.json()

        if check_products:
            return (
                isinstance(data, list)
                and len(data) == 9
                and all(
                    isinstance(product, dict)
                    and "name" in product
                    and "price" in product
                    for product in data
                )
            )

        return (
            isinstance(data, dict)
            and data.get("status") == "healthy"
        )

    except (requests.RequestException, ValueError):
        return False


def verify_recovery():
    backend = check_service(
        "http://127.0.0.1:8000/health"
    )

    database = check_service(
        "http://127.0.0.1:8000/db-health"
    )

    products = check_service(
        "http://127.0.0.1:8000/products",
        check_products=True
    )

    nginx = check_service(
        "http://127.0.0.1:8080/api/products",
        check_products=True
    )

    recovered = all([
        backend,
        database,
        products,
        nginx
    ])

    return {
        "backend_healthy": backend,
        "database_healthy": database,
        "products_available": products,
        "nginx_working": nginx,
        "recovered": recovered
    }