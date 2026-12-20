import hashlib
import secrets
from datetime import datetime, timedelta, timezone

import pymysql
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import APIRouter, Body, Depends, Request, Response

from ..access import ANY, may
from ..db import connect
from ..limits import RateLimit
from ..projects import ACTOR, log
from ..validation import UserError, email, new_password, text

router = APIRouter()
COOKIE = "qurix_session"
DAYS = 30
ADMIN_HOURS = 12   # admins log in again every day, so a forgotten computer doesn't stay open
DUPLICATE = 1062
login_limit = RateLimit(10, 15, "Too many attempts. Please wait 15 minutes and try again.")
register_limit = RateLimit(10, 60, "Too many new accounts. Please wait a while and try again.")

hasher = PasswordHasher()
NOBODY = hasher.hash(secrets.token_hex())   # checked when the email is unknown, so both answers take as long


def now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def public(user: dict) -> dict:
    return {k: user[k] for k in ("id", "name", "email", "role", "permissions")}


def with_permissions(cur, user: dict) -> dict:
    cur.execute("SELECT permission FROM staff_permissions WHERE user_id = %s", [user["id"]])
    return user | {"permissions": [r["permission"] for r in cur.fetchall()] if user["role"] == "staff" else []}


def check_password(cur, user_id: int, password) -> bool:
    cur.execute("SELECT password_hash FROM users WHERE id = %s", [user_id])
    try:
        return hasher.verify(cur.fetchone()["password_hash"], password if isinstance(password, str) and len(password) <= 128 else "")
    except VerificationError:
        return False


def start_session(cur, user_id: int, role: str, request: Request, response: Response):
    life = timedelta(days=DAYS) if role == "user" else timedelta(hours=ADMIN_HOURS)
    token = secrets.token_urlsafe(32)
    cur.execute("DELETE FROM sessions WHERE expires_at < %s", [now()])
    cur.execute("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (%s, %s, %s)",
                [token_hash(token), user_id, now() + life])
    # httponly: scripts on the page can't read it. lax: other websites can't use it to act as the customer.
    response.set_cookie(COOKIE, token, max_age=int(life.total_seconds()), httponly=True, samesite="lax", secure=request.url.scheme == "https")


def find_user(request: Request) -> dict | None:
    """The logged-in user, fresh from the database, so a new role or permission counts at once."""
    token = request.cookies.get(COOKIE)
    if not token:
        return None
    with connect() as cur:
        cur.execute("SELECT u.id, u.name, u.email, u.role FROM sessions s JOIN users u ON u.id = s.user_id"
                    " WHERE s.token_hash = %s AND s.expires_at > %s", [token_hash(token), now()])
        user = cur.fetchone()
        return user and with_permissions(cur, user)


def require_user(user: dict | None = Depends(find_user)) -> dict:
    if not user:
        raise UserError("Please log in first.", 401)
    return user


def require_admin(user: dict = Depends(require_user)) -> dict:
    if user["role"] != "admin":
        raise UserError("Only admins can do that.", 403)
    return user


def allow(*permissions: str):
    """Put it under @router.get(...): a second admin with any of these may make this request."""
    def mark(endpoint):
        endpoint.allowed = permissions
        return endpoint
    return mark


async def guard(request: Request, response: Response, user: dict = Depends(require_user)):
    """On every admin router. A request without @allow is for main admins only, so a forgotten one stays closed."""
    allowed = getattr(request.scope["endpoint"], "allowed", ())
    if user["role"] != "admin" and not (user["role"] == "staff" and (ANY in allowed or any(may(user, p) for p in allowed))):
        raise UserError("You don't have permission to do that. Ask the main admin." if user["role"] == "staff" else "Only admins can do that.", 403)
    ACTOR.set(user["id"])   # this must stay an async function, or the request itself won't see it
    response.headers["Cache-Control"] = "no-store"   # names, phones and money don't belong in a browser's cache


@router.post("/api/auth/register", status_code=201, dependencies=[Depends(register_limit)])
def register(request: Request, response: Response, body: dict = Body()):
    """Body: { name, email, password, terms: true }. Everyone starts as a normal user; a role in the body is ignored."""
    name = text(body.get("name"), "your name", shortest=2, longest=100, required=True)
    address = email(body.get("email"))
    password = new_password(body.get("password"))
    if body.get("terms") is not True:
        raise UserError("Please agree to the Terms of Service and Privacy Policy.")
    hashed = hasher.hash(password)
    with connect() as cur:
        try:
            cur.execute("INSERT INTO users (name, email, password_hash) VALUES (%s, %s, %s)", [name, address, hashed])
        except pymysql.err.IntegrityError as err:
            if err.args[0] != DUPLICATE:
                raise
            raise UserError("This email already has an account. Please log in.", 409)
        user_id = cur.lastrowid
        log(cur, "customer", f"New customer registered: {name}")
        start_session(cur, user_id, "user", request, response)
    return {"user": {"id": user_id, "name": name, "email": address, "role": "user", "permissions": []}}


@router.post("/api/auth/login", dependencies=[Depends(login_limit)])
def login(request: Request, response: Response, body: dict = Body()):
    """Body: { email, password }"""
    address, password = body.get("email"), body.get("password")
    if not isinstance(address, str) or not isinstance(password, str) or len(password) > 128:
        raise UserError("Wrong email or password.", 401)
    with connect() as cur:
        cur.execute("SELECT id, name, email, role, password_hash FROM users WHERE email = %s", [address.strip().lower()])
        user = cur.fetchone()
    try:
        hasher.verify(user["password_hash"] if user else NOBODY, password)
    except VerificationError:
        user = None
    if not user:
        raise UserError("Wrong email or password.", 401)
    with connect() as cur:
        start_session(cur, user["id"], user["role"], request, response)
        return {"user": public(with_permissions(cur, user))}


@router.post("/api/auth/logout")
def logout(request: Request, response: Response):
    token = request.cookies.get(COOKIE)
    if token:
        with connect() as cur:
            cur.execute("DELETE FROM sessions WHERE token_hash = %s", [token_hash(token)])
    response.delete_cookie(COOKIE)
    return {"ok": True}


@router.get("/api/auth/me")
def me(user: dict | None = Depends(find_user)):
    """{ user: null } when nobody is logged in."""
    return {"user": user}


@router.patch("/api/auth/me")
def rename(body: dict = Body(), user: dict = Depends(require_user)):
    """Body: { name }"""
    name = text(body.get("name"), "your name", shortest=2, longest=100, required=True)
    with connect() as cur:
        cur.execute("UPDATE users SET name = %s WHERE id = %s", [name, user["id"]])
    return {"user": user | {"name": name}}


@router.post("/api/auth/password", dependencies=[Depends(login_limit)])
def change_password(request: Request, body: dict = Body(), user: dict = Depends(require_user)):
    """Body: { current, password }. Every other device is logged out."""
    current, password = body.get("current"), new_password(body.get("password"))
    with connect() as cur:
        if not check_password(cur, user["id"], current):
            raise UserError("Your current password is wrong.")
        cur.execute("UPDATE users SET password_hash = %s WHERE id = %s", [hasher.hash(password), user["id"]])
        cur.execute("DELETE FROM sessions WHERE user_id = %s AND token_hash <> %s", [user["id"], token_hash(request.cookies[COOKIE])])
    return {"ok": True}
