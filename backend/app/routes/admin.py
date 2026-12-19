"""The admin panel. The router itself checks for an admin, so every request added here is protected."""
from fastapi import APIRouter, Body, Depends

from ..db import connect
from ..projects import STATUSES, load_projects, log
from ..validation import UserError, email, phone, price, read_order, read_quote, text
from .account import send_file
from .auth import require_admin
from .orders import save_order
from .quotes import save_quote

router = APIRouter(prefix="/api/admin", dependencies=[Depends(require_admin)])


@router.get("/data")
def everything():
    """All the panel needs except products. It works out its numbers from this, so they always agree."""
    with connect() as cur:
        jobs = load_projects(cur, "TRUE", [])
        cur.execute("SELECT id, name, email, role, UNIX_TIMESTAMP(created_at) AS created FROM users ORDER BY id DESC")
        users = cur.fetchall()
        cur.execute("SELECT id, name, phone, email, note, UNIX_TIMESTAMP(created_at) AS created FROM customers ORDER BY id DESC")
        customers = cur.fetchall()
        cur.execute("SELECT id, kind, code, message, UNIX_TIMESTAMP(created_at) AS created FROM activity ORDER BY id DESC LIMIT 100")
        activity = cur.fetchall()
        cur.execute("SELECT name, active FROM services ORDER BY name")
        services = [{"name": s["name"], "active": bool(s["active"])} for s in cur.fetchall()]
    return {"jobs": jobs, "users": users, "customers": customers, "activity": activity, "services": services}


@router.patch("/jobs/{code}")
def change_job(code: str, body: dict = Body()):
    """Body: { status } and, for a quote, { price }"""
    kind = {"QO": "order", "QR": "quote"}.get(code[:2])
    if not kind:
        raise UserError("There is no order or quote with that number.", 404)
    status = body.get("status")
    if status is not None and (not isinstance(status, str) or status not in STATUSES[kind]):
        raise UserError("That status doesn't exist.")
    if "price" in body and kind == "order":
        raise UserError("An order's total comes from its products.")
    with connect() as cur:   # FOR UPDATE: two admins can't change it at the same moment
        cur.execute("SELECT status, subtotal AS price FROM orders WHERE code = %s FOR UPDATE" if kind == "order"
                    else "SELECT status, price FROM quotes WHERE code = %s FOR UPDATE", [code])
        job = cur.fetchone()
        if not job:
            raise UserError("There is no order or quote with that number.", 404)
        amount = price(body["price"]) if "price" in body else job["price"]
        status = status or job["status"]
        if kind == "quote" and amount is None and status not in ("new", "declined"):
            raise UserError("Please set a price first.")
        if amount != job["price"]:
            cur.execute("UPDATE quotes SET price = %s WHERE code = %s", [amount, code])
            log(cur, "update", f"{code} priced at LKR {amount:,}" if amount else f"Price removed from {code}", code)
        if status != job["status"]:
            cur.execute(f"UPDATE {kind}s SET status = %s WHERE code = %s", [status, code])
            log(cur, "update", f"{code} moved to {STATUSES[kind][status]}", code)
    return {"code": code, "status": status}


@router.post("/orders", status_code=201)
def add_order(body: dict = Body()):
    """An order taken by phone or at the workshop. The same body as POST /api/orders."""
    return save_order(read_order(body), None)


@router.post("/quotes", status_code=201)
def add_quote(body: dict = Body()):
    """Body: { service, name, phone, quantity, notes, price }. With a price it starts as "Price ready"."""
    if not text(body.get("notes"), "the description", longest=2000):
        raise UserError("Please describe the job.")
    return {"code": save_quote(read_quote(body, 1), [], None, price(body.get("price")), by_admin=True)}


@router.get("/designs/{file_id}")
def download_design(file_id: int):
    """A file a customer uploaded. It comes from a stranger: scan it before opening."""
    with connect() as cur:
        cur.execute("SELECT original_name, stored_name FROM quote_files WHERE id = %s", [file_id])
        file = cur.fetchone()
    return send_file(file)


@router.post("/customers", status_code=201)
def add_customer(body: dict = Body()):
    """Body: { name, phone, email, note }"""
    name = text(body.get("name"), "the name", shortest=2, longest=100, required=True)
    values = [name, phone(body.get("phone")), email(body["email"]) if body.get("email") else None,
              text(body.get("note"), "the note", longest=1000)]
    with connect() as cur:
        cur.execute("INSERT INTO customers (name, phone, email, note) VALUES (%s, %s, %s, %s)", values)
        log(cur, "customer", f"Customer added: {name}")
    return {"ok": True}


@router.patch("/services/{name}")
def switch_service(name: str, body: dict = Body()):
    """Body: { active: true } or { active: false }"""
    active = body.get("active")
    if not isinstance(active, bool):
        raise UserError("Please choose on or off.")
    with connect() as cur:
        if cur.execute("UPDATE services SET active = %s WHERE name = %s", [active, name]):   # 0 if nothing changed
            log(cur, "update", f"{name} requests turned {'on' if active else 'off'}")
    return {"ok": True}


@router.get("/users")
def list_users():
    with connect() as cur:
        cur.execute("SELECT id, name, email, role, created_at FROM users ORDER BY id DESC")
        return {"users": cur.fetchall()}


@router.patch("/users/{user_id}")
def change_role(user_id: int, body: dict = Body(), admin: dict = Depends(require_admin)):
    """Body: { role: "admin" } or { role: "user" }"""
    role = body.get("role")
    if role not in ("user", "admin"):
        raise UserError('The role must be "user" or "admin".')
    if user_id == admin["id"]:
        raise UserError("You can't change your own role. Ask another admin.")   # so there is always one left
    with connect() as cur:
        changed = cur.execute("UPDATE users SET role = %s WHERE id = %s", [role, user_id])
        cur.execute("SELECT id, name, email, role FROM users WHERE id = %s", [user_id])
        user = cur.fetchone()
        if changed:
            log(cur, "update", f"{user['name']} is now {'an admin' if role == 'admin' else 'a normal user'}")
    if not user:
        raise UserError("There is no user with that id.", 404)
    return {"user": user}
