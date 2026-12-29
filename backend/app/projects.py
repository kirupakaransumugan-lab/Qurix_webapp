"""Orders and quote requests, as the customer dashboard and the admin panel show them."""
from collections import defaultdict
from contextvars import ContextVar

ACTOR = ContextVar("actor", default=None)   # the admin behind this request; auth.guard fills it in

# The same names as in frontend/src/lib/projects.js
STATUSES = {
    "order": {"new": "Order received", "confirmed": "Confirmed", "in_production": "In production", "ready": "Ready",
              "delivered": "Completed", "cancelled": "Cancelled"},
    "quote": {"new": "In review", "quoted": "Price ready", "accepted": "Accepted", "in_production": "In production",
              "ready": "Ready", "completed": "Completed", "declined": "Declined"},
}


def log(cur, kind: str, message: str, code: str | None = None):
    """Adds a line to "Recent activity". Use the cursor of the change itself, so both are saved or neither."""
    cur.execute("INSERT INTO activity (kind, code, message, actor_id) VALUES (%s, %s, %s, %s)", [kind, code, message[:255], ACTOR.get()])


def load_projects(cur, where: str, args: list) -> list[dict]:
    """Newest first. In `where`, j is the order or quote: "j.user_id = %s" for one customer, "TRUE" for all.
    Never put anything a visitor sent into `where` itself. Times are in seconds since 1970."""
    cur.execute("SELECT j.id, j.code, j.status, j.customer_name AS customer, j.phone, j.user_id AS userId, j.delivery, j.address, j.note,"
                f" j.subtotal, UNIX_TIMESTAMP(j.created_at) AS created FROM orders j WHERE {where}", args)
    orders = cur.fetchall()
    cur.execute("SELECT i.order_id, i.name, i.qty, i.unit_price, p.image_url FROM order_items i JOIN orders j ON j.id = i.order_id"
                f" LEFT JOIN products p ON p.id = i.product_id WHERE {where} ORDER BY i.id", args)
    items = defaultdict(list)
    for i in cur.fetchall():
        items[i["order_id"]].append({"name": i["name"], "qty": i["qty"], "price": float(i["unit_price"]), "imageUrl": i["image_url"]})
    cur.execute("SELECT j.id, j.code, j.status, j.customer_name AS customer, j.phone, j.user_id AS userId, j.service, j.quantity, j.material,"
                f" j.colour, j.quality, j.finishing, j.notes, j.budget, j.price, UNIX_TIMESTAMP(j.created_at) AS created FROM quotes j WHERE {where}", args)
    quotes = cur.fetchall()
    cur.execute("SELECT f.id, f.quote_id, f.original_name, f.size_bytes FROM quote_files f JOIN quotes j ON j.id = f.quote_id"
                f" WHERE {where} ORDER BY f.id", args)
    files = defaultdict(list)
    for f in cur.fetchall():
        files[f["quote_id"]].append({"id": f["id"], "name": f["original_name"], "size": f["size_bytes"]})
    projects = [{**o, "kind": "order", "subtotal": float(o["subtotal"]), "items": items[o["id"]]} for o in orders]
    projects += [{**q, "kind": "quote", "price": None if q["price"] is None else float(q["price"]),
                  "budget": None if q["budget"] is None else float(q["budget"]), "files": files[q["id"]]} for q in quotes]
    for p in projects:
        del p["id"]   # people use the code
    return sorted(projects, key=lambda p: p["created"], reverse=True)
