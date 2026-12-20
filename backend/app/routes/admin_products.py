"""The shop's products, in the admin panel."""
import re
import uuid

from fastapi import APIRouter, Body, Depends, Request
from fastapi.concurrency import run_in_threadpool

from ..db import connect
from ..projects import log
from ..validation import UserError, day, price, text
from . import products
from .auth import allow, guard

router = APIRouter(prefix="/api/admin/products", dependencies=[Depends(guard)])
FIELDS = "id, name, category, description, price, offer_price, offer_ends, in_stock, badge, image_url, rating, reviews, active"
# what can be changed -> its column and its check
CHANGES = {
    "name": ("name", lambda v: text(v, "the name", longest=120, required=True)),
    "category": ("category", lambda v: text(v, "the category", longest=60, required=True)),
    "description": ("description", lambda v: text(v, "the description", longest=255)),
    "badge": ("badge", lambda v: text(v, "the badge", longest=20)),
    "price": ("price", price),
    "offerPrice": ("offer_price", price),
    "offerEnds": ("offer_ends", lambda v: day(v, "the last day of the offer")),
    "inStock": ("in_stock", bool),
    "active": ("active", bool),
}


def read_product(body: dict) -> dict:
    """Column -> value, only for what was sent."""
    return {column: check(body[key]) for key, (column, check) in CHANGES.items() if key in body}


def check_offer(product: dict):
    """`product` = the columns as they will be saved."""
    if product.get("offer_price") is None:
        return
    if product.get("price") is None:
        raise UserError("Set a price before adding an offer.")
    if product["offer_price"] >= product["price"]:
        raise UserError("The offer price must be lower than the normal price.")


def admin_view(row: dict) -> dict:
    """The real price and the offer as saved, for editing."""
    return products.to_product(row) | {
        "active": bool(row["active"]),
        "offerPrice": None if row["offer_price"] is None else float(row["offer_price"]),
        "offerEnds": row["offer_ends"] and row["offer_ends"].isoformat(),
    }


@router.get("")
@allow("catalog")
def all_products():
    """Hidden ones too, newest first."""
    with connect() as cur:
        cur.execute(f"SELECT {FIELDS} FROM products ORDER BY position DESC")
        return {"products": [admin_view(p) for p in cur.fetchall()]}


@router.post("", status_code=201)
@allow("catalog")
def add_product(body: dict = Body()):
    """Body: { name, category, description, badge, price, inStock, active }"""
    values = read_product({"name": None, "category": None} | body)
    check_offer(values)
    id_ = re.sub(r"[^a-z0-9]+", "-", values["name"].lower()).strip("-")[:50] or "product"
    with connect() as cur:
        cur.execute("SELECT 1 FROM products WHERE id = %s", [id_])
        if cur.fetchone():
            id_ += "-" + uuid.uuid4().hex[:6]
        cur.execute(f"INSERT INTO products (id, {', '.join(values)}) VALUES (%s{', %s' * len(values)})", [id_, *values.values()])
        if values.get("offer_price"):
            log(cur, "update", f"Offer on {values['name']}: LKR {values['offer_price']:,}")
    return {"id": id_}


@router.patch("/{id_}")
@allow("catalog")
def change_product(id_: str, body: dict = Body()):
    values = read_product(body)
    if not values:
        raise UserError("There is nothing to change.")
    with connect() as cur:
        cur.execute("SELECT name, price, offer_price FROM products WHERE id = %s FOR UPDATE", [id_])
        before = cur.fetchone()
        if not before:
            raise UserError("There is no product with that id.", 404)
        check_offer(before | values)   # a lower price can't slip under an offer that's already there
        cur.execute(f"UPDATE products SET {', '.join(c + ' = %s' for c in values)} WHERE id = %s", [*values.values(), id_])
        if "offer_price" in values and values["offer_price"] != before["offer_price"]:
            name = values.get("name", before["name"])
            log(cur, "update", f"Offer on {name}: LKR {values['offer_price']:,}" if values["offer_price"] else f"Offer ended on {name}")
    return {"id": id_}


def photo_type(data: bytes) -> str | None:
    """Looks inside the file: its name can't be trusted."""
    if data.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    return "webp" if data[:4] == b"RIFF" and data[8:12] == b"WEBP" else None


def save_photo(id_: str, data: bytes) -> str:
    kind = photo_type(data)
    if not kind:
        raise UserError("Please choose a JPG, PNG or WebP photo.", 415)
    path = products.PHOTOS / f"{uuid.uuid4()}.{kind}"
    with connect() as cur:
        cur.execute("SELECT image_url FROM products WHERE id = %s FOR UPDATE", [id_])
        product = cur.fetchone()
        if not product:
            raise UserError("There is no product with that id.", 404)
        path.write_bytes(data)
        cur.execute("UPDATE products SET image_url = %s WHERE id = %s", [f"/api/images/{path.name}", id_])
    old = product["image_url"] or ""
    if old.startswith("/api/images/"):
        (products.PHOTOS / old.rsplit("/", 1)[1]).unlink(missing_ok=True)
    return f"/api/images/{path.name}"


@router.put("/{id_}/image")
@allow("catalog")
async def change_photo(id_: str, request: Request):
    """The request body is the photo itself. BodyLimit stops it at 5 MB."""
    return {"imageUrl": await run_in_threadpool(save_photo, id_, await request.body())}
