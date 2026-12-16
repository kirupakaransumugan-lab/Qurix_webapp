from fastapi import APIRouter, Body, Depends

from ..db import connect
from ..validation import UserError
from .auth import require_admin

router = APIRouter(prefix="/api/admin")


@router.get("/users", dependencies=[Depends(require_admin)])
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
        cur.execute("UPDATE users SET role = %s WHERE id = %s", [role, user_id])
        cur.execute("SELECT id, name, email, role FROM users WHERE id = %s", [user_id])
        user = cur.fetchone()
    if not user:
        raise UserError("There is no user with that id.", 404)
    return {"user": user}
