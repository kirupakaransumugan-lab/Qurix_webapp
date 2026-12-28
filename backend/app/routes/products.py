import re
from pathlib import Path

from fastapi import APIRouter
from fastapi.responses import FileResponse

from .. import offers
from ..db import connect
from ..validation import UserError

router = APIRouter()
PHOTOS = Path(__file__).parents[2] / "uploads" / "products"   # photos added in the admin panel
VIDEOS = Path(__file__).parents[2] / "uploads" / "product-videos"
VIDEO_TYPES = {"mp4": "video/mp4", "webm": "video/webm", "mov": "video/quicktime"}


def media_url(kind: str, file: str) -> str:
    return f"/api/{'images' if kind == 'photo' else 'videos'}/{file}"


def media_of(cur, ids: list[str]) -> dict[str, list[dict]]:
    """Product id -> its extra photos and videos, oldest first: { id, type, url }."""
    if not ids:
        return {}
    cur.execute(f"SELECT id, product_id, kind, file FROM product_media WHERE product_id IN ({', '.join(['%s'] * len(ids))}) ORDER BY id", ids)
    found = {}
    for m in cur.fetchall():
        found.setdefault(m["product_id"], []).append({"id": m["id"], "type": m["kind"], "url": media_url(m["kind"], m["file"])})
    return found


def with_media(product: dict, media: list[dict]) -> dict:
    """Adds photos (main one first) and videos, as the shop's gallery shows them."""
    photos = [product["imageUrl"]] if product.get("imageUrl") else []
    photos += [m["url"] for m in media if m["type"] == "photo"]
    return product | {"photos": photos, "videos": [m["url"] for m in media if m["type"] == "video"]}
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
        rows = cur.fetchall()
        media = media_of(cur, [r["id"] for r in rows])
        return {"products": [with_media(to_product(r, running), media.get(r["id"], [])) for r in rows]}


@router.get("/api/images/{name}")
def photo(name: str):
    path = PHOTOS / name
    if not re.fullmatch(r"[0-9a-f-]{36}\.(jpg|png|webp)", name) or not path.is_file():
        raise UserError("We couldn't find that photo.", 404)
    return FileResponse(path, headers={"Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff"})


@router.get("/api/videos/{name}")
def video(name: str):
    """Answers Range requests, so the video can start before it's all downloaded and can be skipped through."""
    path = VIDEOS / name
    if not re.fullmatch(r"[0-9a-f-]{36}\.(mp4|webm|mov)", name) or not path.is_file():
        raise UserError("We couldn't find that video.", 404)
    return FileResponse(path, media_type=VIDEO_TYPES[name.rsplit(".", 1)[1]],
                        headers={"Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff"})
