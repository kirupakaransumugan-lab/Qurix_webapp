from decimal import Decimal

from fastapi import APIRouter, Body, Depends

from ..db import connect
from ..limits import RateLimit
from ..validation import UserError, new_code, read_order
from .auth import find_user
from .products import SELECT

router = APIRouter()
limit = RateLimit(20, 60, "Too many orders. Please wait a while, or message us on WhatsApp.")


def price_order(lines: dict[str, int], rows: list[dict]) -> tuple[list[dict], Decimal]:
    """Adds our names and prices. `rows` are fresh from the database; Decimal keeps the sums exact."""
    by_id = {r["id"]: r for r in rows}
    priced = []
    for id_, qty in lines.items():
        p = by_id.get(id_)
        if not p:
            raise UserError("A product in your cart is no longer sold. Please remove it.", 409)
        if not p["in_stock"]:
            raise UserError(f"{p['name']} is out of stock. Please remove it.", 409)
        if p["price"] is None:
            raise UserError(f"{p['name']} has no price yet. Please ask us on WhatsApp.", 409)
        priced.append({"id": id_, "name": p["name"], "qty": qty, "price": p["price"]})
    return priced, sum((l["price"] * l["qty"] for l in priced), Decimal(0))


@router.post("/api/orders", status_code=201, dependencies=[Depends(limit)])
def create_order(body: dict = Body(), user: dict | None = Depends(find_user)):
    """Body: { items: [{ id, qty }], name, phone, delivery, address, note }. Logging in is optional."""
    order = read_order(body)
    code = new_code("QO")
    with connect() as cur:   # the order and its items are saved together, or not at all
        cur.execute(f"{SELECT} AND id IN %s", [list(order["lines"])])
        lines, subtotal = price_order(order["lines"], cur.fetchall())
        cur.execute(
            "INSERT INTO orders (code, user_id, customer_name, phone, delivery, address, note, subtotal) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)",
            [code, user["id"] if user else None, order["name"], order["phone"], order["delivery"], order["address"], order["note"], subtotal])
        order_id = cur.lastrowid
        cur.executemany(
            "INSERT INTO order_items (order_id, product_id, name, unit_price, qty) VALUES (%s, %s, %s, %s, %s)",
            [(order_id, l["id"], l["name"], l["price"], l["qty"]) for l in lines])
    return {"code": code, "subtotal": float(subtotal),
            "lines": [{"name": l["name"], "qty": l["qty"], "price": float(l["price"])} for l in lines]}
