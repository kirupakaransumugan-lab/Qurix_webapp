from fastapi import APIRouter

from ..db import connect

router = APIRouter()
SELECT = "SELECT id, name, category, description, price, in_stock, badge, image_url, rating, reviews FROM products WHERE active"


def to_product(row: dict) -> dict:
    """Database row -> what the shop expects (see starter_products.py). Empty fields are left out, except price."""
    product = {
        "id": row["id"], "name": row["name"], "category": row["category"], "description": row["description"],
        "badge": row["badge"], "reviews": row["reviews"], "imageUrl": row["image_url"],
        "inStock": bool(row["in_stock"]),
        "rating": None if row["rating"] is None else float(row["rating"]),
    }
    product = {k: v for k, v in product.items() if v is not None}
    return product | {"price": None if row["price"] is None else float(row["price"])}


@router.get("/api/products")
def list_products():
    with connect() as cur:
        cur.execute(f"{SELECT} ORDER BY position DESC")   # newest first
        return {"products": [to_product(r) for r in cur.fetchall()]}
