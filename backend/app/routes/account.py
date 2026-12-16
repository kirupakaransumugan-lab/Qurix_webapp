"""What a logged-in customer sees about themselves. Every query here must filter on their own user id."""
from collections import defaultdict

from fastapi import APIRouter, Depends
from fastapi.responses import FileResponse

from ..db import connect
from ..validation import UserError
from . import quotes
from .auth import require_user

router = APIRouter(prefix="/api/account")


@router.get("")
def my_account(user: dict = Depends(require_user)):
    """Their orders and quote requests, newest first. Times are in seconds since 1970, so time zones don't matter."""
    me = [user["id"]]
    with connect() as cur:
        cur.execute("SELECT UNIX_TIMESTAMP(created_at) AS t FROM users WHERE id = %s", me)
        since = cur.fetchone()["t"]
        cur.execute("SELECT id, code, status, delivery, address, note, subtotal, UNIX_TIMESTAMP(created_at) AS created"
                    " FROM orders WHERE user_id = %s", me)
        orders = cur.fetchall()
        cur.execute("SELECT i.order_id, i.name, i.qty, i.unit_price, p.image_url FROM order_items i"
                    " JOIN orders o ON o.id = i.order_id LEFT JOIN products p ON p.id = i.product_id"
                    " WHERE o.user_id = %s ORDER BY i.id", me)
        items = defaultdict(list)
        for i in cur.fetchall():
            items[i["order_id"]].append({"name": i["name"], "qty": i["qty"], "price": float(i["unit_price"]), "imageUrl": i["image_url"]})
        cur.execute("SELECT id, code, status, service, quantity, material, colour, quality, finishing, notes,"
                    " UNIX_TIMESTAMP(created_at) AS created FROM quotes WHERE user_id = %s", me)
        requests = cur.fetchall()
        cur.execute("SELECT f.id, f.quote_id, f.original_name, f.size_bytes FROM quote_files f"
                    " JOIN quotes q ON q.id = f.quote_id WHERE q.user_id = %s ORDER BY f.id", me)
        files = defaultdict(list)
        for f in cur.fetchall():
            files[f["quote_id"]].append({"id": f["id"], "name": f["original_name"], "size": f["size_bytes"]})
    projects = [{**o, "kind": "order", "subtotal": float(o["subtotal"]), "items": items[o["id"]]} for o in orders]
    projects += [{**q, "kind": "quote", "files": files[q["id"]]} for q in requests]
    for p in projects:
        del p["id"]   # customers use the code
    return {"memberSince": since, "projects": sorted(projects, key=lambda p: p["created"], reverse=True)}


@router.get("/designs/{file_id}")
def download_design(file_id: int, user: dict = Depends(require_user)):
    """A file they uploaded with a quote request."""
    with connect() as cur:
        cur.execute("SELECT f.original_name, f.stored_name FROM quote_files f JOIN quotes q ON q.id = f.quote_id"
                    " WHERE f.id = %s AND q.user_id = %s", [file_id, user["id"]])
        file = cur.fetchone()
    path = quotes.UPLOADS / file["stored_name"] if file else None
    if not path or not path.is_file():
        raise UserError("We couldn't find that file.", 404)   # the same answer for someone else's file
    # always a download: an uploaded file must never open as a page on our own site
    return FileResponse(path, filename=file["original_name"], media_type="application/octet-stream",
                        headers={"X-Content-Type-Options": "nosniff"})
