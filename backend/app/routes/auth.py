import hashlib
import hmac
import logging
import re
import secrets
from datetime import datetime, timedelta, timezone

import pymysql
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import APIRouter, Body, Depends, Request, Response

from .. import google, mailer
from ..access import ANY, may
from ..db import connect
from ..limits import RateLimit
from ..projects import ACTOR, log
from ..validation import UserError, email, new_password, text

router = APIRouter()
server_log = logging.getLogger("uvicorn.error")
COOKIE = "qurix_session"
CHALLENGE = "qurix_challenge"   # which emailed code this browser is waiting for
TRUSTED = "qurix_browser"       # "Remember this browser": customers skip the code here for 30 days
DAYS = 30
ADMIN_HOURS = 12   # admins log in again every day, so a forgotten computer doesn't stay open
CODE_MINUTES = 10
TRIES = 5          # wrong codes before the code stops working
WAIT = timedelta(seconds=60)   # between two emails to one address
PER_HOUR = 5                   # emails to one address in an hour, so nobody can flood a mailbox
SITE_PER_HOUR = 60             # emails from the whole site in an hour: stays well under the cPanel mailbox's sending limit
DUPLICATE = 1062
login_limit = RateLimit(10, 15, "Too many attempts. Please wait 15 minutes and try again.")
register_limit = RateLimit(10, 60, "Too many new accounts. Please wait a while and try again.")
code_limit = RateLimit(30, 15, "Too many tries. Please wait 15 minutes and try again.")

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


# ---------- emailed codes ----------

def code_hash(challenge: str, code: str) -> str:
    """Both together: someone with a copy of the database still can't try the million codes without the browser's challenge."""
    return hashlib.sha256(f"{challenge}:{code}".encode()).hexdigest()


def masked(address: str) -> str:
    """s****@gmail.com: enough to recognise, not enough to give away the address."""
    name, _, domain = address.partition("@")
    return f"{name[:1]}{'*' * max(len(name) - 1, 3)}@{domain}"


def unusable_password() -> str:
    """For accounts made with Google: a hash of something random nobody knows, so a password login can never match."""
    return hasher.hash(secrets.token_hex(32))


def check_send_limit(cur, address: str):
    cur.execute("SELECT MAX(sent_at) AS last, COALESCE(SUM(sends), 0) AS sent FROM login_codes WHERE email = %s AND created_at > %s",
                [address, now() - timedelta(hours=1)])
    found = cur.fetchone()
    if found["last"] and now() - found["last"] < WAIT:
        raise UserError("We just sent you a code. Please wait a minute before asking for another one.", 429)
    if found["sent"] >= PER_HOUR:
        raise UserError("Too many codes were sent to this email. Please wait an hour and try again.", 429)
    cur.execute("SELECT COALESCE(SUM(sends), 0) AS sent FROM login_codes WHERE created_at > %s", [now() - timedelta(hours=1)])
    if cur.fetchone()["sent"] >= SITE_PER_HOUR:   # someone is making us email many addresses
        server_log.warning("Login codes paused: %s emails in the last hour", SITE_PER_HOUR)
        raise UserError("We're sending a lot of emails right now. Please try again in a few minutes.", 503)


def new_challenge(cur, request: Request, response: Response, purpose: str, address: str, **details) -> tuple[int, str]:
    """Saves a new code and gives this browser the challenge cookie. Returns (row id, code): send it with deliver(), after the save."""
    check_send_limit(cur, address)
    cur.execute("DELETE FROM login_codes WHERE created_at < %s", [now() - timedelta(days=1)])
    challenge, code = secrets.token_urlsafe(32), f"{secrets.randbelow(10 ** 6):06d}"
    cur.execute("INSERT INTO login_codes (challenge_hash, code_hash, purpose, user_id, email, name, password_hash, sent_at, expires_at, created_at)"
                " VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
                [token_hash(challenge), code_hash(challenge, code), purpose, details.get("user_id"), address,
                 details.get("name"), details.get("password_hash"), now(), now() + timedelta(minutes=CODE_MINUTES), now()])
    # Only sent to /api/auth/..., and only by this website
    response.set_cookie(CHALLENGE, challenge, max_age=CODE_MINUTES * 60, path="/api/auth", httponly=True, samesite="strict",
                        secure=request.url.scheme == "https")
    return cur.lastrowid, code


def deliver(row_id: int, address: str, code: str, purpose: str):
    """Emails the code. If that fails, the code is forgotten, so it doesn't count against the limits."""
    try:
        mailer.send_code(address, code, purpose, CODE_MINUTES)
    except UserError:
        with connect() as cur:
            cur.execute("DELETE FROM login_codes WHERE id = %s", [row_id])
        raise


def code_sent(address: str, remember: bool = False) -> dict:
    """remember: the popup may offer "Remember this browser" (customers only)."""
    return {"code": "sent", "to": masked(address), "minutes": CODE_MINUTES, "remember": remember}


def trusted(cur, request: Request, user_id: int) -> bool:
    token = request.cookies.get(TRUSTED)
    if not token:
        return False
    cur.execute("SELECT 1 FROM trusted_browsers WHERE token_hash = %s AND user_id = %s AND expires_at > %s", [token_hash(token), user_id, now()])
    return cur.fetchone() is not None


def trust_browser(cur, user_id: int, request: Request, response: Response):
    token = secrets.token_urlsafe(32)
    cur.execute("DELETE FROM trusted_browsers WHERE expires_at < %s", [now()])
    cur.execute("INSERT INTO trusted_browsers (token_hash, user_id, expires_at) VALUES (%s, %s, %s)",
                [token_hash(token), user_id, now() + timedelta(days=DAYS)])
    response.set_cookie(TRUSTED, token, max_age=DAYS * 86400, path="/api/auth", httponly=True, samesite="lax",
                        secure=request.url.scheme == "https")


def forget_others(cur, user_id: int):
    """Someone who never proved they own this email may have made the account: log them out everywhere."""
    cur.execute("DELETE FROM sessions WHERE user_id = %s", [user_id])
    cur.execute("DELETE FROM trusted_browsers WHERE user_id = %s", [user_id])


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


@router.get("/api/auth/config")
def config():
    """What the login popup can offer. { google: client id or null }"""
    return {"google": google.client_id()}


@router.post("/api/auth/register", status_code=202, dependencies=[Depends(register_limit)])
def register(request: Request, response: Response, body: dict = Body()):
    """Body: { name, email, password, terms: true }. Nothing is made yet: a code goes to the email, and the account
    is made once it's typed in (POST /api/auth/code). So nobody can open an account with someone else's email."""
    name = text(body.get("name"), "your name", shortest=2, longest=100, required=True)
    address = email(body.get("email"))
    password = new_password(body.get("password"))
    if body.get("terms") is not True:
        raise UserError("Please agree to the Terms of Service and Privacy Policy.")
    hashed = hasher.hash(password)
    with connect() as cur:
        cur.execute("SELECT email_verified_at FROM users WHERE email = %s", [address])
        found = cur.fetchone()
        if found and found["email_verified_at"]:
            raise UserError("This email already has an account. Please log in.", 409)
        row_id, code = new_challenge(cur, request, response, "register", address, name=name, password_hash=hashed)
    deliver(row_id, address, code, "register")   # after the save, so a slow mail server holds no lock
    return code_sent(address, remember=True)


@router.post("/api/auth/login", dependencies=[Depends(login_limit)])
def login(request: Request, response: Response, body: dict = Body()):
    """Body: { email, password }. Right password: { code: "sent" } (type the emailed code next),
    or { user } at once for a customer on a browser they told us to remember."""
    address, password = body.get("email"), body.get("password")
    if not isinstance(address, str) or not isinstance(password, str) or len(password) > 128:
        raise UserError("Wrong email or password.", 401)
    with connect() as cur:
        cur.execute("SELECT id, name, email, role, password_hash, email_verified_at FROM users WHERE email = %s", [address.strip().lower()])
        user = cur.fetchone()
    try:
        hasher.verify(user["password_hash"] if user else NOBODY, password)
    except VerificationError:
        user = None
    if not user:
        raise UserError("Wrong email or password.", 401)
    with connect() as cur:
        # Admins and second admins get a code every time; customers only on a browser they haven't trusted
        if user["role"] == "user" and user["email_verified_at"] and trusted(cur, request, user["id"]):
            start_session(cur, user["id"], user["role"], request, response)
            return {"user": public(with_permissions(cur, user))}
        row_id, code = new_challenge(cur, request, response, "login", user["email"], user_id=user["id"])
    deliver(row_id, user["email"], code, "login")
    return code_sent(user["email"], remember=user["role"] == "user")


def finish(cur, row: dict, request: Request, response: Response) -> dict:
    """The code was right: make the account (new ones) and log in. Returns the user."""
    if row["purpose"] == "register":
        cur.execute("SELECT id, email_verified_at FROM users WHERE email = %s FOR UPDATE", [row["email"]])
        found = cur.fetchone()
        if found and found["email_verified_at"]:
            raise UserError("This email already has an account. Please log in.", 409)
        if found:   # an old account nobody ever proved: the email's real owner takes it over
            forget_others(cur, found["id"])
            cur.execute("UPDATE users SET name = %s, password_hash = %s, email_verified_at = %s WHERE id = %s",
                        [row["name"], row["password_hash"], now(), found["id"]])
            user_id = found["id"]
        else:
            try:
                cur.execute("INSERT INTO users (name, email, password_hash, email_verified_at) VALUES (%s, %s, %s, %s)",
                            [row["name"], row["email"], row["password_hash"], now()])
            except pymysql.err.IntegrityError as err:   # made a moment ago, by a second click or tab
                if err.args[0] != DUPLICATE:
                    raise
                raise UserError("This email already has an account. Please log in.", 409) from None
            user_id = cur.lastrowid
            log(cur, "customer", f"New customer registered: {row['name']}")
    else:
        user_id = row["user_id"]
        cur.execute("UPDATE users SET email_verified_at = COALESCE(email_verified_at, %s) WHERE id = %s", [now(), user_id])
    cur.execute("SELECT id, name, email, role FROM users WHERE id = %s", [user_id])
    user = cur.fetchone()
    if not user:
        raise UserError("This account no longer exists.", 401)
    start_session(cur, user["id"], user["role"], request, response)
    return public(with_permissions(cur, user))


def use_code(request: Request, body: dict, purposes: tuple[str, ...], when_right):
    """Checks the code against this browser's challenge. Right: marks it used and returns when_right(cur, row).
    Wrong: counts the try (5 at most). A wrong try is saved before the error, which would otherwise undo it."""
    challenge = request.cookies.get(CHALLENGE)
    code = body.get("code").strip() if isinstance(body.get("code"), str) else ""
    if not challenge:
        raise UserError("Your code has run out. Please start again.", 401)
    if not re.fullmatch(r"\d{6}", code):
        raise UserError("Please type the 6-digit code from the email.")
    left = None
    with connect() as cur:
        cur.execute(f"SELECT * FROM login_codes WHERE challenge_hash = %s AND used_at IS NULL AND expires_at > %s"
                    f" AND purpose IN ({', '.join(['%s'] * len(purposes))}) FOR UPDATE", [token_hash(challenge), now(), *purposes])
        row = cur.fetchone()
        if row and hmac.compare_digest(row["code_hash"], code_hash(challenge, code)):
            cur.execute("UPDATE login_codes SET used_at = %s WHERE id = %s", [now(), row["id"]])   # works once
            return when_right(cur, row)
        if row:
            tries = row["attempts"] + 1
            cur.execute("UPDATE login_codes SET attempts = %s, used_at = IF(%s >= %s, %s, NULL) WHERE id = %s",
                        [tries, tries, TRIES, now(), row["id"]])
            left = TRIES - tries
    if not left or left <= 0:
        raise UserError("This code doesn't work any more. Please start again to get a new one.", 401)
    raise UserError(f"That code is wrong. You can try {left} more time{'s' if left > 1 else ''}.", 400)


@router.post("/api/auth/code", dependencies=[Depends(code_limit)])
def enter_code(request: Request, response: Response, body: dict = Body()):
    """Body: { code, remember }. remember: true keeps this browser trusted for 30 days (customers only)."""
    def right(cur, row):
        user = finish(cur, row, request, response)
        if body.get("remember") is True and user["role"] == "user":
            trust_browser(cur, user["id"], request, response)
        response.delete_cookie(CHALLENGE, path="/api/auth")
        return {"user": user}
    return use_code(request, body, ("login", "register", "google"), right)


@router.post("/api/auth/forgot", dependencies=[Depends(register_limit)])
def forgot_password(request: Request, response: Response, body: dict = Body()):
    """Body: { email }. Emails a code for a new password; also how a Google account gets a password.
    The answer looks the same when there's no such account, and then nothing is sent."""
    address = email(body.get("email"))
    with connect() as cur:
        cur.execute("SELECT id FROM users WHERE email = %s", [address])
        user = cur.fetchone()
        if not user:   # a challenge that matches nothing, so the next step fails like a wrong code
            response.set_cookie(CHALLENGE, secrets.token_urlsafe(32), max_age=CODE_MINUTES * 60, path="/api/auth", httponly=True,
                                samesite="strict", secure=request.url.scheme == "https")
            return code_sent(address)
        row_id, code = new_challenge(cur, request, response, "reset", address, user_id=user["id"])
    deliver(row_id, address, code, "reset")
    return code_sent(address)


@router.post("/api/auth/reset", dependencies=[Depends(code_limit)])
def reset_password(request: Request, response: Response, body: dict = Body()):
    """Body: { code, password }. Right code: the new password is saved, every device is logged out
    and no browser is remembered any more, then this browser is logged in."""
    hashed = hasher.hash(new_password(body.get("password")))   # checked first, so a short password doesn't use up a try

    def right(cur, row):
        cur.execute("UPDATE users SET password_hash = %s, email_verified_at = COALESCE(email_verified_at, %s) WHERE id = %s",
                    [hashed, now(), row["user_id"]])
        forget_others(cur, row["user_id"])
        cur.execute("SELECT id, name, email, role FROM users WHERE id = %s", [row["user_id"]])
        user = cur.fetchone()
        if not user:
            raise UserError("This account no longer exists.", 401)
        start_session(cur, user["id"], user["role"], request, response)
        response.delete_cookie(CHALLENGE, path="/api/auth")
        return {"user": public(with_permissions(cur, user))}
    return use_code(request, body, ("reset",), right)


@router.post("/api/auth/code/resend", dependencies=[Depends(code_limit)])
def resend_code(request: Request):
    """A new code for the same login, at most once a minute. The old code stops working."""
    challenge = request.cookies.get(CHALLENGE)
    if not challenge:
        raise UserError("Your code has run out. Please log in again.", 401)
    with connect() as cur:
        cur.execute("SELECT id, email, purpose FROM login_codes WHERE challenge_hash = %s AND used_at IS NULL AND expires_at > %s FOR UPDATE",
                    [token_hash(challenge), now()])
        row = cur.fetchone()
        if not row:
            raise UserError("Your code has run out. Please log in again.", 401)
        check_send_limit(cur, row["email"])
        code = f"{secrets.randbelow(10 ** 6):06d}"
        cur.execute("UPDATE login_codes SET code_hash = %s, attempts = 0, sends = sends + 1, sent_at = %s, expires_at = %s WHERE id = %s",
                    [code_hash(challenge, code), now(), now() + timedelta(minutes=CODE_MINUTES), row["id"]])
    mailer.send_code(row["email"], code, row["purpose"], CODE_MINUTES)
    return code_sent(row["email"])


@router.post("/api/auth/google", dependencies=[Depends(login_limit)])
def google_login(request: Request, response: Response, body: dict = Body()):
    """Body: { credential } from Google's button. Customers are logged in at once; admins get an email code too."""
    person = google.check(body.get("credential"))
    with connect() as cur:
        cur.execute("SELECT id, name, email, role FROM users WHERE google_sub = %s", [person["sub"]])
        user = cur.fetchone()
        if not user:
            cur.execute("SELECT id, name, email, role, email_verified_at, google_sub FROM users WHERE email = %s FOR UPDATE", [person["email"]])
            user = cur.fetchone()
            if user and user["google_sub"]:
                raise UserError("This email is linked to a different Google account.", 409)
            if user:   # the same email: Google has confirmed it belongs to this person, so it's their account
                if not user["email_verified_at"]:
                    forget_others(cur, user["id"])   # whoever made it never proved the email, and their password goes too
                    cur.execute("UPDATE users SET password_hash = %s WHERE id = %s", [unusable_password(), user["id"]])
                cur.execute("UPDATE users SET google_sub = %s, email_verified_at = COALESCE(email_verified_at, %s) WHERE id = %s",
                            [person["sub"], now(), user["id"]])
            else:
                name = person["name"] if len(person["name"]) >= 2 else person["email"].split("@")[0][:100]
                try:
                    cur.execute("INSERT INTO users (name, email, password_hash, email_verified_at, google_sub) VALUES (%s, %s, %s, %s, %s)",
                                [name, person["email"], unusable_password(), now(), person["sub"]])
                except pymysql.err.IntegrityError as err:   # a second Google click at the same moment
                    if err.args[0] != DUPLICATE:
                        raise
                    raise UserError("Your account was just made. Please try again.", 409) from None
                user = {"id": cur.lastrowid, "name": name, "email": person["email"], "role": "user"}
                log(cur, "customer", f"New customer registered with Google: {name}")
        if user["role"] == "user":
            start_session(cur, user["id"], user["role"], request, response)
            return {"user": public(with_permissions(cur, user))}
        row_id, code = new_challenge(cur, request, response, "google", user["email"], user_id=user["id"])
    deliver(row_id, user["email"], code, "google")
    return code_sent(user["email"])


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
    """Body: { current, password }. Every other device is logged out, and no browser is remembered any more."""
    current, password = body.get("current"), new_password(body.get("password"))
    with connect() as cur:
        if not check_password(cur, user["id"], current):
            raise UserError("Your current password is wrong.")
        cur.execute("UPDATE users SET password_hash = %s WHERE id = %s", [hasher.hash(password), user["id"]])
        cur.execute("DELETE FROM sessions WHERE user_id = %s AND token_hash <> %s", [user["id"], token_hash(request.cookies[COOKIE])])
        cur.execute("DELETE FROM trusted_browsers WHERE user_id = %s", [user["id"]])   # every browser needs a code again
    return {"ok": True}
