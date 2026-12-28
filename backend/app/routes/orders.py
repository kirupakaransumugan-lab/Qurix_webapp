from decimal import Decimal

from fastapi import APIRouter, Body, Depends

from .. import offers
from ..db import connect
from ..limits import RateLimit
from ..projects import log
from ..validation import UserError, new_code, read_order
from .auth import require_user
from .products import SELECT

router = APIRouter()
limit = RateLimit(20, 60, "Too many orders. Please wait a while, or message us on WhatsApp.")


def price_order(lines: dict[str, int], rows: list[dict], running: list[dict] = ()) -> tuple[list[dict], Decimal]:
    """Adds our names and prices, with today's offers. `rows` are fresh from the database; Decimal keeps the sums exact."""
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
        priced.append({"id": id_, "name": p["name"], "qty": qty, "price": offers.best_price(p, running)[0]})
    return priced, sum((l["price"] * l["qty"] for l in priced), Decimal(0))


def save_order(order: dict, user_id: int | None) -> dict:
    code = new_code("QO")
    with connect() as cur:   # the order and its items are saved together, or not at all
        running = offers.running(cur)
        cur.execute(f"{SELECT} AND id IN %s", [list(order["lines"])])
        lines, subtotal = price_order(order["lines"], cur.fetchall(), running)
        cur.execute(
            "INSERT INTO orders (code, user_id, customer_name, phone, delivery, address, note, subtotal) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)",
            [code, user_id, order["name"], order["phone"], order["delivery"], order["address"], order["note"], subtotal])
        order_id = cur.lastrowid
        cur.executemany(
            "INSERT INTO order_items (order_id, product_id, name, unit_price, qty) VALUES (%s, %s, %s, %s, %s)",
            [(order_id, l["id"], l["name"], l["price"], l["qty"]) for l in lines])
        log(cur, "order", f"New order {code} from {order['name']}", code)
    return {"code": code, "subtotal": float(subtotal),
            "lines": [{"name": l["name"], "qty": l["qty"], "price": float(l["price"])} for l in lines]}


@router.post("/api/orders", status_code=201, dependencies=[Depends(limit)])
def create_order(body: dict = Body(), user: dict = Depends(require_user)):
    """Body: { items: [{ id, qty }], name, phone, delivery, address, note }. Only a logged-in customer can order,
    so every order belongs to an account and shows up there."""
    return save_order(read_order(body), user["id"])
