"""Category offers in the admin panel: % off a whole category, or the whole shop, between two dates."""
from fastapi import APIRouter, Body, Depends

from .. import offers
from ..db import connect
from ..projects import log
from ..validation import UserError, day, text
from .auth import allow, guard

router = APIRouter(prefix="/api/admin/offers", dependencies=[Depends(guard)])
FIELDS = "id, label, category, percent, starts_on, ends_on, active"


def percent(value) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or not 1 <= value <= 90:
        raise UserError("The offer must be between 1% and 90% off.")
    return value


CHANGES = {
    "label": ("label", lambda v: text(v, "the offer name", longest=60, required=True)),
    "category": ("category", lambda v: text(v, "the category", longest=60)),   # empty = every product
    "percent": ("percent", percent),
    "startsOn": ("starts_on", lambda v: day(v, "the first day", required=True)),
    "endsOn": ("ends_on", lambda v: day(v, "the last day", required=True)),
    "active": ("active", bool),
}


def read_offer(body: dict) -> dict:
    return {column: check(body[key]) for key, (column, check) in CHANGES.items() if key in body}


def check_dates(offer: dict):
    if offer["ends_on"] < offer["starts_on"]:
        raise UserError("The last day can't be before the first day.")


def to_offer(row: dict) -> dict:
    return {"id": row["id"], "label": row["label"], "category": row["category"], "percent": row["percent"],
            "startsOn": row["starts_on"].isoformat(), "endsOn": row["ends_on"].isoformat(), "active": bool(row["active"])}


def describe(offer: dict) -> str:
    return f"{offer['label']}: {offer['percent']}% off {offer['category'] or 'everything'}"


@router.get("")
@allow("catalog")
def all_offers():
    """Newest first. `today` is Sri Lanka's date, so the panel says Running / Starts soon / Ended the same way the shop decides."""
    with connect() as cur:
        cur.execute(f"SELECT {FIELDS} FROM category_offers ORDER BY starts_on DESC, id DESC")
        return {"offers": [to_offer(r) for r in cur.fetchall()], "today": offers.today().isoformat()}


@router.post("", status_code=201)
@allow("catalog")
def add_offer(body: dict = Body()):
    """Body: { label, category (empty = everything), percent, startsOn, endsOn, active }"""
    values = read_offer({"label": None, "percent": None, "startsOn": None, "endsOn": None} | body)
    check_dates(values)
    with connect() as cur:
        cur.execute(f"INSERT INTO category_offers ({', '.join(values)}) VALUES ({', '.join(['%s'] * len(values))})", list(values.values()))
        log(cur, "update", "New offer " + describe(values))
        return {"id": cur.lastrowid}


@router.patch("/{id_}")
@allow("catalog")
def change_offer(id_: int, body: dict = Body()):
    values = read_offer(body)
    if not values:
        raise UserError("There is nothing to change.")
    with connect() as cur:
        cur.execute(f"SELECT {FIELDS} FROM category_offers WHERE id = %s FOR UPDATE", [id_])
        before = cur.fetchone()
        if not before:
            raise UserError("There is no offer with that id.", 404)
        after = before | values
        check_dates(after)
        cur.execute(f"UPDATE category_offers SET {', '.join(c + ' = %s' for c in values)} WHERE id = %s", [*values.values(), id_])
        if "active" in values and values["active"] != bool(before["active"]):
            log(cur, "update", f"Offer {'turned on' if values['active'] else 'turned off'}: {after['label']}")
        elif values.keys() - {"active"}:
            log(cur, "update", "Offer changed " + describe(after))
    return {"id": id_}


@router.delete("/{id_}")
@allow("catalog")
def delete_offer(id_: int):
    with connect() as cur:
        cur.execute(f"SELECT {FIELDS} FROM category_offers WHERE id = %s FOR UPDATE", [id_])
        offer = cur.fetchone()
        if not offer:
            raise UserError("There is no offer with that id.", 404)
        cur.execute("DELETE FROM category_offers WHERE id = %s", [id_])
        log(cur, "update", f"Offer deleted: {offer['label']}")
    return {"id": id_}
