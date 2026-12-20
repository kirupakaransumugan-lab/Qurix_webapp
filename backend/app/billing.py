"""Bills. A saved bill is never edited or deleted: a wrong one is cancelled with a reason and made again, so nothing can quietly disappear."""
from datetime import date
from decimal import Decimal

from .validation import UserError, price, quantity, text

# Work that is confirmed and not cancelled can be billed
BILLABLE = {"order": ("confirmed", "in_production", "ready", "delivered"), "quote": ("accepted", "in_production", "ready", "completed")}
METHODS = {"cash": "Cash", "bank": "Bank transfer", "card": "Card", "other": "Other"}
MAX_TOTAL = Decimal("9999999999.99")   # what the column can hold


def number(n: int) -> str:
    return f"INV-{n:05d}"


def open_bill(cur, code: str) -> str | None:
    """The bill made for this order or quote, if there is one that isn't cancelled. Lock the job's row first."""
    cur.execute("SELECT number FROM invoices WHERE job_code = %s AND cancelled_at IS NULL", [code])
    found = cur.fetchone()
    return number(found["number"]) if found else None


def read_items(value) -> list[dict]:
    """The lines of a bill that isn't for an order or quote in the system."""
    if not isinstance(value, list) or not 1 <= len(value) <= 50 or not all(isinstance(i, dict) for i in value):
        raise UserError("Please add at least one item, and 50 at most.")
    items = []
    for i in value:
        each = price(i.get("price"))
        if each is None:
            raise UserError("Every item needs a price.")
        items.append({"name": text(i.get("name"), "the item's name", longest=120, required=True), "qty": quantity(i.get("qty")), "price": each})
    return items


def totals(items: list[dict], delivery: Decimal | None, discount: Decimal | None) -> tuple[Decimal, Decimal]:
    """(subtotal, what the customer pays)"""
    subtotal = sum((i["price"] * i["qty"] for i in items), Decimal(0))
    total = subtotal + (delivery or 0) - (discount or 0)
    if total <= 0:
        raise UserError("The discount must be smaller than the bill.")
    if max(subtotal, total) > MAX_TOTAL:
        raise UserError("That bill is too large.")
    return subtotal, total


def status_of(total: Decimal, paid: Decimal, due: date | None, cancelled: bool, today: date) -> str:
    if cancelled:
        return "cancelled"
    if paid >= total:
        return "paid"
    if due and due < today:
        return "overdue"
    return "part" if paid else "unpaid"
