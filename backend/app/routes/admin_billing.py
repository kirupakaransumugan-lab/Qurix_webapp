"""Bills and payments. Each request says which permission it needs; see auth.guard."""
from collections import defaultdict
from decimal import Decimal

from fastapi import APIRouter, Body, Depends

from .. import offers
from ..access import may
from ..billing import BILLABLE, METHODS, number, open_bill, read_items, status_of, totals
from ..db import connect
from ..projects import log
from ..validation import UserError, day, phone, price, text
from .auth import allow, guard, require_user

router = APIRouter(prefix="/api/admin/billing", dependencies=[Depends(guard)])


def load_bills(cur) -> list[dict]:
    """Newest first, with their items and payments. People are shown with their email, because anyone can change their own name."""
    today = offers.today()
    extra = ("UNIX_TIMESTAMP(x.created_at) AS created, UNIX_TIMESTAMP(x.cancelled_at) AS cancelled,"
             " (SELECT CONCAT(name, ' (', email, ')') FROM users WHERE id = x.created_by) AS creator,"
             " (SELECT CONCAT(name, ' (', email, ')') FROM users WHERE id = x.cancelled_by) AS canceller")
    cur.execute(f"SELECT x.*, {extra} FROM invoices x ORDER BY x.number DESC")
    bills = cur.fetchall()
    cur.execute("SELECT invoice_id, name, qty, unit_price FROM invoice_items ORDER BY id")
    items = defaultdict(list)
    for i in cur.fetchall():
        items[i["invoice_id"]].append({"name": i["name"], "qty": i["qty"], "price": float(i["unit_price"])})
    cur.execute(f"SELECT x.*, {extra} FROM payments x ORDER BY x.id")
    payments, paid = defaultdict(list), defaultdict(Decimal)
    for p in cur.fetchall():
        if not p["cancelled"]:
            paid[p["invoice_id"]] += p["amount"]
        payments[p["invoice_id"]].append({
            "id": p["id"], "amount": float(p["amount"]), "method": p["method"], "reference": p["reference"], "paidOn": p["paid_on"].isoformat(),
            "by": p["creator"], "created": p["created"], "cancelled": p["cancelled"], "cancelledBy": p["canceller"], "cancelReason": p["cancel_reason"]})
    return [{
        "id": b["id"], "number": number(b["number"]), "jobCode": b["job_code"], "customer": b["customer_name"], "phone": b["phone"], "address": b["address"],
        "note": b["note"], "items": items[b["id"]], "payments": payments[b["id"]], "subtotal": float(b["subtotal"]), "delivery": float(b["delivery"]),
        "discount": float(b["discount"]), "total": float(b["total"]), "paid": float(paid[b["id"]]), "balance": float(b["total"] - paid[b["id"]]),
        "dueOn": b["due_on"] and b["due_on"].isoformat(), "created": b["created"], "by": b["creator"],
        "cancelled": b["cancelled"], "cancelledBy": b["canceller"], "cancelReason": b["cancel_reason"],
        "status": status_of(b["total"], paid[b["id"]], b["due_on"], bool(b["cancelled"]), today),
    } for b in bills]


def jobs_to_bill(cur) -> list[dict]:
    """Confirmed work without a bill, with only what a bill needs: no files, notes or addresses."""
    found = []
    for table, amount, kind in (("orders", "subtotal", "order"), ("quotes", "price", "quote")):
        cur.execute(f"SELECT j.code, j.customer_name AS customer, j.phone, j.{amount} AS amount, UNIX_TIMESTAMP(j.created_at) AS created FROM {table} j"
                    f" WHERE j.status IN %s AND j.{amount} IS NOT NULL"
                    " AND NOT EXISTS (SELECT 1 FROM invoices i WHERE i.job_code = j.code AND i.cancelled_at IS NULL)", [BILLABLE[kind]])
        found += ({**j, "amount": float(j["amount"])} for j in cur.fetchall())
    return sorted(found, key=lambda j: j["created"], reverse=True)


@router.get("")
@allow("billing.view")
def billing(user: dict = Depends(require_user)):
    """`today` is Sri Lanka's date."""
    with connect() as cur:
        return {"bills": load_bills(cur), "jobs": jobs_to_bill(cur) if may(user, "billing.create") else [], "today": offers.today().isoformat()}


def job_lines(cur, code: str) -> dict:
    """Customer and items of an order or quote, straight from the database. Locks it, so it can't change or be billed twice meanwhile."""
    kind = {"QO": "order", "QR": "quote"}.get(code[:2])
    if kind == "order":
        cur.execute("SELECT id, status, customer_name, phone, address FROM orders WHERE code = %s FOR UPDATE", [code])
    elif kind == "quote":
        cur.execute("SELECT id, status, customer_name, phone, NULL AS address, service, quantity, notes, price FROM quotes WHERE code = %s FOR UPDATE", [code])
    job = cur.fetchone() if kind else None
    if not job:
        raise UserError("There is no order or quote with that number.", 404)
    if job["status"] not in BILLABLE[kind]:
        raise UserError("This work isn't confirmed yet, or it was cancelled, so it can't be billed.", 409)
    bill = open_bill(cur, code)
    if bill:
        raise UserError(f"{code} already has bill {bill}.", 409)
    if kind == "order":
        cur.execute("SELECT name, qty, unit_price AS price FROM order_items WHERE order_id = %s ORDER BY id", [job["id"]])
        items = list(cur.fetchall())
    else:
        if job["price"] is None:
            raise UserError("This quote has no price yet.", 409)
        about = next((line.strip() for line in (job["notes"] or "").splitlines() if line.strip()), "")
        name = job["service"] + (f": {about}" if about else "")
        # The price is for the whole job, so it's one line
        items = [{"name": f"{name[:100]} ({job['quantity']} pcs)", "qty": 1, "price": job["price"]}]
    return {"customer": job["customer_name"], "phone": job["phone"], "address": job["address"], "items": items}


@router.post("/invoices", status_code=201)
@allow("billing.create")
def add_bill(body: dict = Body(), user: dict = Depends(require_user)):
    """Body: { jobCode } or { customer, phone, address, items: [{ name, qty, price }] }, and { delivery, discount, dueOn, note }.
    With a jobCode the customer, items and prices come from the database; any in the request are ignored."""
    delivery, discount = (None if body.get(k) in (0, "0") else price(body.get(k)) for k in ("delivery", "discount"))
    if discount and not may(user, "billing.discount"):
        raise UserError("You can't give discounts. Ask the main admin.", 403)
    due, note = day(body.get("dueOn"), "the date to pay by"), text(body.get("note"), "the note", longest=500)
    if due and due < offers.today():
        raise UserError("The date to pay by has already passed.")
    code = text(body.get("jobCode"), "the order number", longest=9)
    job = None if code else {
        "customer": text(body.get("customer"), "the customer's name", shortest=2, longest=100, required=True), "phone": phone(body.get("phone")),
        "address": text(body.get("address"), "the address", longest=500), "items": read_items(body.get("items"))}
    with connect() as cur:
        # One bill at a time, so numbers have no gaps or doubles. The lock ends with the connection, after saving.
        cur.execute("SELECT GET_LOCK('qurix_bill_number', 10) AS ok")
        if not cur.fetchone()["ok"]:
            raise UserError("Someone else is making a bill. Please try again.", 409)
        job = job or job_lines(cur, code)
        subtotal, total = totals(job["items"], delivery, discount)
        cur.execute("SELECT COALESCE(MAX(number), 0) + 1 AS n FROM invoices")
        n = cur.fetchone()["n"]
        cur.execute("INSERT INTO invoices (number, job_code, customer_name, phone, address, note, subtotal, delivery, discount, total, due_on, created_by)"
                    " VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
                    [n, code, job["customer"], job["phone"], job["address"], note, subtotal, delivery or 0, discount or 0, total, due, user["id"]])
        id_ = cur.lastrowid
        cur.executemany("INSERT INTO invoice_items (invoice_id, name, qty, unit_price) VALUES (%s, %s, %s, %s)",
                        [(id_, i["name"], i["qty"], i["price"]) for i in job["items"]])
        log(cur, "billing", f"Bill {number(n)} made for {job['customer']}: LKR {total:,.2f}" + (f", discount LKR {discount:,.2f}" if discount else ""), code)
    return {"id": id_, "number": number(n)}


def lock_bill(cur, id_: int) -> dict:
    """The bill, locked, with what is paid so far. Every change to its payments goes through here, so two can't happen at once."""
    cur.execute("SELECT id, number, customer_name, total, cancelled_at FROM invoices WHERE id = %s FOR UPDATE", [id_])
    bill = cur.fetchone()
    if not bill:
        raise UserError("There is no bill with that number.", 404)
    cur.execute("SELECT COALESCE(SUM(amount), 0) AS paid FROM payments WHERE invoice_id = %s AND cancelled_at IS NULL", [id_])
    return bill | {"paid": cur.fetchone()["paid"]}


@router.post("/invoices/{invoice_id}/payments", status_code=201)
@allow("billing.payments")
def add_payment(invoice_id: int, body: dict = Body(), user: dict = Depends(require_user)):
    """Body: { amount, method, paidOn, reference, key }. `key` is any new random text: the same one sent twice is saved once."""
    amount, method = price(body.get("amount")), body.get("method")
    if amount is None:
        raise UserError("Please enter the amount.")
    if not isinstance(method, str) or method not in METHODS:
        raise UserError("Please choose how it was paid.")
    paid_on = day(body.get("paidOn"), "the day it was paid", required=True)
    if paid_on > offers.today():
        raise UserError("The payment date can't be in the future.")
    reference = text(body.get("reference"), "the reference", longest=100)
    key = text(body.get("key"), "the payment key", shortest=16, longest=64, required=True)
    with connect() as cur:
        bill = lock_bill(cur, invoice_id)
        cur.execute("SELECT id FROM payments WHERE request_key = %s AND invoice_id = %s", [key, invoice_id])
        saved = cur.fetchone()
        if saved:
            return {"id": saved["id"]}
        if bill["cancelled_at"]:
            raise UserError("This bill is cancelled.", 409)
        balance = bill["total"] - bill["paid"]
        if amount > balance:
            raise UserError(f"Only LKR {balance:,.2f} is left to pay on this bill." if balance else "This bill is already paid.", 409)
        cur.execute("INSERT INTO payments (invoice_id, request_key, amount, method, reference, paid_on, created_by) VALUES (%s, %s, %s, %s, %s, %s, %s)",
                    [invoice_id, key, amount, method, reference, paid_on, user["id"]])
        id_ = cur.lastrowid
        log(cur, "billing", f"Payment of LKR {amount:,.2f} ({METHODS[method]}) on {number(bill['number'])} from {bill['customer_name']}")
    return {"id": id_}


def reason(body: dict) -> str:
    return text(body.get("reason"), "the reason", shortest=3, longest=200, required=True)


@router.post("/invoices/{invoice_id}/cancel")
@allow("billing.cancel")
def cancel_bill(invoice_id: int, body: dict = Body(), user: dict = Depends(require_user)):
    """Body: { reason }. It stays in the list, marked as cancelled."""
    why = reason(body)
    with connect() as cur:
        bill = lock_bill(cur, invoice_id)
        if bill["cancelled_at"]:
            raise UserError("This bill is already cancelled.", 409)
        if bill["paid"]:
            raise UserError("This bill has payments. Cancel those first.", 409)
        cur.execute("UPDATE invoices SET cancelled_at = CURRENT_TIMESTAMP, cancelled_by = %s, cancel_reason = %s WHERE id = %s", [user["id"], why, invoice_id])
        log(cur, "billing", f"Bill {number(bill['number'])} (LKR {bill['total']:,.2f}) cancelled: {why}")
    return {"id": invoice_id}


@router.post("/invoices/{invoice_id}/payments/{payment_id}/cancel")
@allow("billing.cancel")
def cancel_payment(invoice_id: int, payment_id: int, body: dict = Body(), user: dict = Depends(require_user)):
    """Body: { reason }. It stays on the bill, crossed out."""
    why = reason(body)
    with connect() as cur:
        bill = lock_bill(cur, invoice_id)
        cur.execute("SELECT amount, cancelled_at FROM payments WHERE id = %s AND invoice_id = %s", [payment_id, invoice_id])
        payment = cur.fetchone()
        if not payment:
            raise UserError("There is no payment with that number.", 404)
        if payment["cancelled_at"]:
            raise UserError("This payment is already cancelled.", 409)
        cur.execute("UPDATE payments SET cancelled_at = CURRENT_TIMESTAMP, cancelled_by = %s, cancel_reason = %s WHERE id = %s", [user["id"], why, payment_id])
        log(cur, "billing", f"Payment of LKR {payment['amount']:,.2f} on {number(bill['number'])} cancelled: {why}")
    return {"id": payment_id}
