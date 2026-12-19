from datetime import date
from decimal import Decimal

import pytest

from app.main import app
from app.offers import best_price, percent_off
from app.routes.admin_products import check_offer
from app.routes.auth import find_user
from app.routes.orders import price_order
from app.validation import UserError

DAY = date(2027, 4, 14)


def product(price="1000", offer=None, ends=None, category="CNC Parts"):
    return {"id": "p", "name": "Part", "category": category, "in_stock": 1,
            "price": price and Decimal(price), "offer_price": offer and Decimal(offer), "offer_ends": ends}


def sale(percent, category="CNC Parts", label="Avurudu offer"):
    return {"label": label, "category": category, "percent": percent, "ends_on": DAY}


def test_no_offer_is_full_price():
    assert best_price(product(), [], DAY) == (Decimal("1000"), None)


def test_own_offer_until_its_last_day():
    assert best_price(product(offer="800", ends=DAY), [], DAY)[0] == Decimal("800")
    assert best_price(product(offer="800", ends=date(2027, 4, 13)), [], DAY)[0] == Decimal("1000")


def test_category_offer_only_for_its_category():
    assert best_price(product(), [sale(15)], DAY) == (Decimal("850.00"), {"label": "Avurudu offer", "ends": DAY})
    assert best_price(product(category="Materials"), [sale(15)], DAY)[0] == Decimal("1000")
    assert best_price(product(category="Materials"), [sale(10, category=None)], DAY)[0] == Decimal("900.00")   # whole shop


def test_offers_dont_add_up_the_lowest_price_wins():
    assert best_price(product(offer="800"), [sale(10)], DAY)[0] == Decimal("800")
    assert best_price(product(offer="950"), [sale(10)], DAY)[0] == Decimal("900.00")
    assert best_price(product(offer="800"), [sale(10), sale(30, category=None)], DAY)[0] == Decimal("700.00")


def test_cents_round_half_up():
    assert best_price(product("10.10"), [sale(15)], DAY)[0] == Decimal("8.59")   # 8.585
    assert percent_off(Decimal("3"), Decimal("2")) == 33


def test_no_price_means_no_offer():
    assert best_price(product(price=None, offer="5"), [sale(50)], DAY) == (None, None)


def test_orders_charge_the_offer_price():
    lines, subtotal = price_order({"p": 2}, [product(offer="800")], [sale(30)])
    assert lines[0]["price"] == Decimal("700.00") and subtotal == Decimal("1400.00")


@pytest.mark.parametrize("columns", [{"price": None, "offer_price": Decimal(5)}, {"price": Decimal(5), "offer_price": Decimal(5)},
                                     {"price": Decimal(5), "offer_price": Decimal(9)}])
def test_offer_must_be_below_the_price(columns):
    with pytest.raises(UserError):
        check_offer(columns)


@pytest.mark.parametrize("body", [
    {}, {"label": "Sale", "percent": 0, "startsOn": "2027-04-01", "endsOn": "2027-04-20"},
    {"label": "Sale", "percent": 95, "startsOn": "2027-04-01", "endsOn": "2027-04-20"},
    {"label": "Sale", "percent": "10", "startsOn": "2027-04-01", "endsOn": "2027-04-20"},
    {"label": "Sale", "percent": 10, "startsOn": "2027-04-20", "endsOn": "2027-04-01"},
    {"label": "Sale", "percent": 10, "startsOn": "14/04/2027", "endsOn": "2027-04-20"},
    {"label": " ", "percent": 10, "startsOn": "2027-04-01", "endsOn": "2027-04-20"},
], ids=str)
def test_bad_category_offers_are_refused(client, body):
    app.dependency_overrides[find_user] = lambda: {"id": 1, "role": "admin"}
    try:
        assert client.post("/api/admin/offers", json=body).status_code == 400
    finally:
        app.dependency_overrides.clear()
