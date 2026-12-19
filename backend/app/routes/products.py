import re
from pathlib import Path

from fastapi import APIRouter
from fastapi.responses import FileResponse

from .. import offers
from ..db import connect
from ..validation import UserError

router = APIRouter()
PHOTOS = Path(__file__).parents[2] / "uploads" / "products"   # photos added in the admin panel
SELECT = "SELECT id, name, category, description, price, offer_price, offer_ends, in_stock, badge, image_url, rating, reviews FROM products WHERE active"


def to_product(row: dict, running: list[dict] | None = None) -> dict:
    """Database row -> what the shop expects (see starter_products.py). Empty fields are left out, except price.

    With `running` (the category offers on today), price becomes what the customer pays and
    listPrice the full price. Without it, price stays the real price: the admin panel edits that one.
    """
    product = {
        "id": row["id"], "name": row["name"], "category": row["category"], "description": row["description"],
        "badge": row["badge"], "reviews": row["reviews"], "imageUrl": row["image_url"],
        "inStock": bool(row["in_stock"]),
        "rating": None if row["rating"] is None else float(row["rating"]),
    }
    product = {k: v for k, v in product.items() if v is not None}
    if running is None:
        return product | {"price": None if row["price"] is None else float(row["price"])}
    paid, offer = offers.best_price(row, running)
    if not offer:
        return product | {"price": None if paid is None else float(paid)}
    return product | {"price": float(paid), "listPrice": float(row["price"]), "percentOff": offers.percent_off(row["price"], paid),
                      "offer": {"label": offer["label"], "ends": offer["ends"] and offer["ends"].isoformat()}}


@router.get("/api/products")
def list_products():
    with connect() as cur:
        running = offers.running(cur)
        cur.execute(f"{SELECT} ORDER BY position DESC")   # newest first
        return {"products": [to_product(r, running) for r in cur.fetchall()]}


@router.get("/api/images/{name}")
def photo(name: str):
    path = PHOTOS / name
    if not re.fullmatch(r"[0-9a-f-]{36}\.(jpg|png|webp)", name) or not path.is_file():
        raise UserError("We couldn't find that photo.", 404)
    return FileResponse(path, headers={"Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff"})
