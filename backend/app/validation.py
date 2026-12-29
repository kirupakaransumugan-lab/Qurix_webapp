"""Checks on what customers type. Every message here is shown to them."""
import re
import secrets
import unicodedata
from datetime import date
from decimal import Decimal, InvalidOperation
from pathlib import PurePath

from fastapi import HTTPException

SERVICES = ("3D Printing", "CNC", "Welding", "Design")
FILE_TYPES = (".stl", ".obj", ".3mf", ".step", ".stp", ".iges", ".igs", ".dxf", ".dwg", ".pdf", ".jpg", ".jpeg", ".png")
MAX_LINES = 50


class UserError(HTTPException):
    """A problem the customer can fix."""

    def __init__(self, message: str, status: int = 400):
        super().__init__(status, message)


def text(value, label: str, *, longest: int, shortest: int = 1, required: bool = False) -> str | None:
    """The trimmed text, or None if it's empty and not required."""
    t = value.strip() if isinstance(value, str) else ""
    if not t:
        if required:
            raise UserError(f"Please enter {label}.")
        return None
    if len(t) < shortest:
        raise UserError(f"Please check {label}.")
    if len(t) > longest:
        raise UserError(f"Please shorten {label} ({longest} characters at most).")
    return t


def phone(value) -> str:
    """A Sri Lankan number (077 123 4567, 021 222 3333, +94 77 123 4567), or a foreign one starting with + and its country code."""
    t = text(value, "your phone number", longest=20, required=True)
    if not re.fullmatch(r"\+?[0-9(][0-9 ()-]*", t):
        raise UserError("Please use only numbers in your phone number, for example 077 123 4567.")
    digits = re.sub(r"[^0-9]", "", t)
    sri_lankan = (len(digits) == 10 and digits[0] == "0" and digits[1] != "0") or (len(digits) == 11 and digits[:2] == "94" and digits[2] != "0")
    foreign = t.startswith("+") and digits[:2] != "94" and 8 <= len(digits) <= 15
    if not (sri_lankan or foreign):
        raise UserError("Please check your phone number, for example 077 123 4567 or +94 77 123 4567.")
    return re.sub(r"\s+", " ", t)


def person_name(value, label: str = "your name") -> str:
    """Letters in any language (Tamil and Sinhala too), spaces and . ' - & ( ) , but no digits or other symbols."""
    t = re.sub(r"\s+", " ", text(value, label, shortest=2, longest=100, required=True) or "")
    allowed = all(ch.isalpha() or unicodedata.category(ch).startswith("M") or ch in " .'-&()," for ch in t)
    if not allowed or sum(ch.isalpha() for ch in t) < 2:
        raise UserError(f"Please check {label}: use letters only, without numbers or symbols.")
    return t


def email(value) -> str:
    t = text(value, "your email address", longest=254, required=True).lower()
    if not re.fullmatch(r"[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;.]+", t):
        raise UserError("Please check your email address.")
    return t


def new_password(value) -> str:
    """Kept exactly as typed: spaces count too."""
    if not isinstance(value, str) or len(value) < 8:
        raise UserError("Your password needs at least 8 characters.")
    if len(value) > 128:
        raise UserError("Your password can have 128 characters at most.")
    return value


def quantity(value) -> int:
    if isinstance(value, str) and re.fullmatch(r"[0-9]{1,3}", value):   # forms send numbers as text
        value = int(value)
    if type(value) is not int or not 1 <= value <= 999:
        raise UserError("Quantity must be between 1 and 999.")
    return value


def price(value) -> Decimal | None:
    """LKR, or None if it's empty."""
    if value is None or value == "":
        return None
    try:
        amount = Decimal(str(value))
        if isinstance(value, bool) or not amount.is_finite() or not 0 < amount < 10_000_000 or amount != round(amount, 2):
            raise InvalidOperation
    except InvalidOperation:
        raise UserError("Please check the price.")
    return amount


def budget(value) -> Decimal | None:
    """The customer's budget in LKR, or None if they left it empty."""
    try:
        return price(value)
    except UserError:
        raise UserError("Please write your budget as a number in rupees, for example 25000, or leave it empty.") from None


def day(value, label: str, *, required: bool = False) -> date | None:
    """A date as YYYY-MM-DD, or None if it's empty."""
    if value is None or value == "":
        if required:
            raise UserError(f"Please choose {label}.")
        return None
    try:
        found = date.fromisoformat(value) if isinstance(value, str) and len(value) == 10 else None
    except ValueError:
        found = None
    if not found or not 2020 <= found.year <= 2100:
        raise UserError(f"Please check {label}.")
    return found


def file_type(name: str | None) -> str | None:
    ext = PurePath(name or "").suffix.lower()
    return ext if ext in FILE_TYPES else None


LETTERS = "23456789ABCDEFGHJKMNPQRSTVWXYZ"   # no 0/O or 1/I/L: easy to read out on the phone


def new_code(prefix: str) -> str:
    """Random, so nobody can guess another customer's number."""
    return f"{prefix}-" + "".join(secrets.choice(LETTERS) for _ in range(6))


def read_order(body) -> dict:
    """Prices in the request are ignored on purpose."""
    body = body if isinstance(body, dict) else {}
    items, delivery = body.get("items"), body.get("delivery")
    if not isinstance(items, list) or not items:
        raise UserError("Your cart is empty.")
    if len(items) > MAX_LINES:
        raise UserError(f"An order can have {MAX_LINES} different products at most.")
    lines = {}
    for item in items:
        id_ = item.get("id") if isinstance(item, dict) else None
        if not isinstance(id_, str) or not id_:
            raise UserError("Something in your cart isn't right. Please add it again.")
        if id_ in lines:
            raise UserError("The same product is in your cart twice.")
        lines[id_] = quantity(item.get("qty"))
    if delivery not in ("pickup", "courier"):
        raise UserError("Please choose pickup or courier.")
    return {
        "lines": lines,   # product id -> quantity
        "delivery": delivery,
        "name": person_name(body.get("name")),
        "phone": phone(body.get("phone")),
        "address": text(body.get("address"), "your delivery address", shortest=5, longest=500, required=True) if delivery == "courier" else None,
        "note": text(body.get("note"), "your note", longest=1000),
    }


def read_quote(fields, file_count: int) -> dict:
    """`fields` are the form's text fields."""
    service = fields.get("service")
    if service not in SERVICES:
        raise UserError("Please choose a service.")
    printing = service == "3D Printing"
    notes = text(fields.get("notes"), "the description", longest=2000)
    if printing and not file_count:
        raise UserError("Please add your 3D file.")
    if not file_count and not notes:
        raise UserError("Please add a file or describe the job.")

    def option(key):
        return text(fields.get(key), f"the {key}", longest=40) if printing else None

    return {
        "service": service,
        "notes": notes,
        "name": person_name(fields.get("name")),
        "phone": phone(fields.get("phone")),
        "quantity": quantity(fields.get("quantity")),
        "material": option("material"),
        "colour": option("colour"),
        "quality": option("quality"),
        "finishing": fields.get("finishing") == "true" if printing else None,
        "budget": budget(fields.get("budget")),
    }
