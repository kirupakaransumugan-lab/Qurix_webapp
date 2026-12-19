"""Offers. A product can have its own offer price, and a whole category can get % off for a season.

Offers don't add up: the customer pays the lowest price any running offer gives.
The shop list and orders both use best_price(), so what the cart shows is what the order charges.
"""
from datetime import date, datetime, timedelta, timezone
from decimal import ROUND_HALF_UP, Decimal

SRI_LANKA = timezone(timedelta(hours=5, minutes=30))   # no summer time, so a fixed offset is right
CENT = Decimal("0.01")


def today() -> date:
    """Today in Sri Lanka: an offer that ends on the 14th runs until midnight here, wherever the server is."""
    return datetime.now(SRI_LANKA).date()


def running(cur, day: date | None = None) -> list[dict]:
    """Category offers that are switched on and running today. category None = every product."""
    day = day or today()
    cur.execute("SELECT label, category, percent, ends_on FROM category_offers"
                " WHERE active AND starts_on <= %s AND ends_on >= %s", [day, day])
    return cur.fetchall()


def best_price(row: dict, offers: list[dict], day: date | None = None) -> tuple[Decimal | None, dict | None]:
    """(what the customer pays, the offer that gave it). The offer is None when it's the full price."""
    price = row["price"]
    if price is None:
        return None, None
    day = day or today()
    best, why = price, None
    own, ends = row.get("offer_price"), row.get("offer_ends")
    if own is not None and own < price and (ends is None or ends >= day):
        best, why = own, {"label": None, "ends": ends}
    for offer in offers:
        if offer["category"] in (None, row.get("category")):
            cut = (price * (100 - offer["percent"]) / 100).quantize(CENT, ROUND_HALF_UP)
            if cut < best:
                best, why = cut, {"label": offer["label"], "ends": offer["ends_on"]}
    return best, why


def percent_off(price: Decimal, paid: Decimal) -> int:
    """Whole percent, for the "-15%" tag."""
    return int(((price - paid) * 100 / price).quantize(Decimal(1), ROUND_HALF_UP))
