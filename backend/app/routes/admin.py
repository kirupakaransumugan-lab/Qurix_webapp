"""The admin panel. auth.guard protects every request here: main admins only, unless @allow names a permission."""
from fastapi import APIRouter, Body, Depends

from ..access import ANY, may, read_permissions
from ..billing import BILLABLE, open_bill
from ..db import connect
from ..limits import RateLimit
from ..projects import STATUSES, load_projects, log
from ..validation import UserError, email, phone, price, read_order, read_quote, text
from .account import send_file
from .auth import allow, check_password, guard, require_admin, require_user
from .orders import save_order
from .quotes import save_quote

router = APIRouter(prefix="/api/admin", dependencies=[Depends(guard)])
access_limit = RateLimit(20, 15, "Too many changes. Please wait 15 minutes and try again.")


@router.get("/data")
@allow(ANY)
def everything(user: dict = Depends(require_user)):
    """All the panel needs except products and bills. It works out its numbers from this, so they always agree.
    A second admin gets only the parts they may see; the rest stays empty."""
    answer = {"jobs": [], "users": [], "customers": [], "activity": [], "services": []}
    with connect() as cur:
        if may(user, "orders.view"):
            answer["jobs"] = load_projects(cur, "TRUE", [])
            cur.execute("SELECT id, name, phone, email, note, UNIX_TIMESTAMP(created_at) AS created FROM customers ORDER BY id DESC")
            answer["customers"] = cur.fetchall()
        if may(user, "catalog"):
            cur.execute("SELECT name, active FROM services ORDER BY name")
            answer["services"] = [{"name": s["name"], "active": bool(s["active"])} for s in cur.fetchall()]
        if user["role"] == "admin":
            cur.execute("SELECT user_id, permission FROM staff_permissions")
            given = cur.fetchall()
            cur.execute("SELECT id, name, email, role, UNIX_TIMESTAMP(created_at) AS created FROM users ORDER BY id DESC")
            answer["users"] = [u | {"permissions": [g["permission"] for g in given if g["user_id"] == u["id"]]} for u in cur.fetchall()]
            cur.execute("SELECT a.id, a.kind, a.code, a.message, u.name AS actor, u.email AS actorEmail, UNIX_TIMESTAMP(a.created_at) AS created"
                        " FROM activity a LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.id DESC LIMIT 100")
            answer["activity"] = cur.fetchall()
    return answer


@router.patch("/jobs/{code}")
@allow("orders.manage")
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
        bill = open_bill(cur, code) if amount != job["price"] or status not in BILLABLE[kind] else None
        if bill:
            raise UserError(f"{code} has bill {bill}. Cancel that bill first.", 409)
        if amount != job["price"]:
            cur.execute("UPDATE quotes SET price = %s WHERE code = %s", [amount, code])
            log(cur, "update", f"{code} priced at LKR {amount:,}" if amount else f"Price removed from {code}", code)
        if status != job["status"]:
            cur.execute(f"UPDATE {kind}s SET status = %s WHERE code = %s", [status, code])
            log(cur, "update", f"{code} moved to {STATUSES[kind][status]}", code)
    return {"code": code, "status": status}


@router.post("/orders", status_code=201)
@allow("orders.manage")
def add_order(body: dict = Body()):
    """An order taken by phone or at the workshop. The same body as POST /api/orders."""
    return save_order(read_order(body), None)


@router.post("/quotes", status_code=201)
@allow("orders.manage")
def add_quote(body: dict = Body()):
    """Body: { service, name, phone, quantity, notes, price }. With a price it starts as "Price ready"."""
    if not text(body.get("notes"), "the description", longest=2000):
        raise UserError("Please describe the job.")
    return {"code": save_quote(read_quote(body, 1), [], None, price(body.get("price")), by_admin=True)}


@router.get("/designs/{file_id}")
@allow("orders.view")
def download_design(file_id: int):
    """A file a customer uploaded. It comes from a stranger: scan it before opening."""
    with connect() as cur:
        cur.execute("SELECT original_name, stored_name FROM quote_files WHERE id = %s", [file_id])
        file = cur.fetchone()
    return send_file(file)


@router.post("/customers", status_code=201)
@allow("orders.manage")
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
@allow("catalog")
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


@router.patch("/users/{user_id}", dependencies=[Depends(access_limit)])
def change_role(user_id: int, body: dict = Body(), admin: dict = Depends(require_admin)):
    """Body: { role: "user", "staff" or "admin", permissions (for staff), password: your own }. Logs that person out everywhere."""
    role = body.get("role")
    if role not in ("user", "staff", "admin"):
        raise UserError('The role must be "user", "staff" or "admin".')
    if user_id == admin["id"]:
        raise UserError("You can't change your own role. Ask another admin.")   # so there is always one left
    permissions = read_permissions(body.get("permissions")) if role == "staff" else []
    if not body.get("password"):
        raise UserError("Please enter your own password to confirm.")
    with connect() as cur:
        # Asked again here: a computer left logged in isn't enough to hand out access
        if not check_password(cur, admin["id"], body["password"]):
            raise UserError("Your password is wrong. Nothing was changed.")
        # Locking every admin means two of them can't remove each other at the same moment
        cur.execute("SELECT id, name, email, role FROM users WHERE id = %s OR role = 'admin' ORDER BY id FOR UPDATE", [user_id])
        found = {u["id"]: u for u in cur.fetchall()}
        if found.get(admin["id"], {}).get("role") != "admin":
            raise UserError("Only admins can do that.", 403)
        user = found.get(user_id)
        if not user:
            raise UserError("There is no user with that id.", 404)
        cur.execute("UPDATE users SET role = %s WHERE id = %s", [role, user_id])
        cur.execute("DELETE FROM staff_permissions WHERE user_id = %s", [user_id])
        cur.executemany("INSERT INTO staff_permissions (user_id, permission) VALUES (%s, %s)", [(user_id, p) for p in permissions])
        cur.execute("DELETE FROM sessions WHERE user_id = %s", [user_id])
        what = {"user": "is now a normal customer", "admin": "is now a main admin",
                "staff": "is a second admin for: " + ", ".join(permissions)}[role]
        log(cur, "access", f"{user['email'][:40]} {what}")   # the email: people can change their name
    return {"user": user | {"role": role, "permissions": permissions}}
