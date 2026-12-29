from decimal import Decimal

import pytest

from app.routes.orders import price_order
from app.starter_products import PRODUCTS
from app.validation import UserError, file_type, new_code, read_order, read_quote


def order(**changes):
    return {"items": [{"id": "a", "qty": 2}], "name": "Test Person", "phone": "+94 76 000 0000", "delivery": "pickup"} | changes


def row(id_, price, in_stock=1):
    return {"id": id_, "name": id_.title(), "price": price, "in_stock": in_stock}


SHOP = [row("a", Decimal("10.10")), row("b", Decimal("0.20")), row("gone", Decimal(5), 0), row("ask", None)]


def test_prices_sent_by_the_browser_are_ignored():
    lines = read_order(order(items=[{"id": "a", "qty": 2, "price": 1}], subtotal=1))["lines"]
    assert price_order(lines, SHOP)[1] == Decimal("20.20")


def test_decimals_add_up_exactly():
    assert price_order({"a": 1, "b": 1}, SHOP)[1] == Decimal("10.30")


@pytest.mark.parametrize("change", [
    {"items": []}, {"items": None}, {"items": [None]}, {"items": [{"id": {"x": 1}, "qty": 1}]},
    {"items": [{"id": "a", "qty": -1}]}, {"items": [{"id": "a", "qty": 1.5}]}, {"items": [{"id": "a", "qty": True}]},
    {"items": [{"id": "a", "qty": 1000}]}, {"items": [{"id": "a", "qty": 1}] * 2},
    {"items": [{"id": str(i), "qty": 1} for i in range(51)]},
    {"name": " "}, {"phone": "hello"}, {"phone": "12"}, {"delivery": "drone"}, {"delivery": "courier"},
], ids=str)
def test_bad_orders_are_refused(change):
    with pytest.raises(UserError) as err:
        read_order(order(**change))
    assert err.value.status_code == 400 and isinstance(err.value.detail, str)


def test_ordering_needs_an_account(client):
    r = client.post("/api/orders", json=order())
    assert r.status_code == 401 and r.json() == {"error": "Please log in first."}


@pytest.mark.parametrize("number", ["0771234567", "077 123 4567", "077-123-4567", "021 222 3333", "+94 77 123 4567", "+94771234567",
                                    "94771234567", "(077) 123 4567", "+44 20 7946 0958", "+1 415 555 0100"])
def test_good_phone_numbers(number):
    assert read_order(order(phone=number))["phone"] == " ".join(number.split())


@pytest.mark.parametrize("number", ["hello", "077 abc 4567", "07712345o7", "077123456", "07712345678", "771234567", "0071234567",
                                    "+94 07 123 4567", "+94 77 123 456", "+12", "++94771234567", "- 0771234567", "077 123 4567 ext 2"])
def test_bad_phone_numbers(number):
    with pytest.raises(UserError):
        read_order(order(phone=number))


@pytest.mark.parametrize("name", ["Sam Perera", "K. Kumar", "O'Neil", "Anne-Marie", "குமார் செல்வம்", "සමන් පෙරේරා", "Kumar & Sons (Pvt)"])
def test_good_names(name):
    assert read_order(order(name=name))["name"] == name


@pytest.mark.parametrize("name", ["Sam1", "12345", "<script>", "Sam@home", "--", "A", "Sam_P", "🙂🙂"])
def test_bad_names(name):
    with pytest.raises(UserError):
        read_order(order(name=name))


@pytest.mark.parametrize("id_", ["gone", "ask", "unknown"])
def test_products_that_cant_be_bought(id_):
    with pytest.raises(UserError) as err:
        price_order({id_: 1}, SHOP)
    assert err.value.status_code == 409


def test_unreadable_and_huge_requests(client):
    headers = {"content-type": "application/json"}
    assert client.post("/api/orders", content="{bad", headers=headers).json() == {"error": "We couldn't read that request."}
    assert client.post("/api/orders", content=b" " * 60_000, headers=headers).status_code == 413


def test_too_many_orders(client):
    for _ in range(20):
        client.post("/api/orders", json={})
    assert client.post("/api/orders", json={}).status_code == 429


def quote(**changes):
    return {"service": "CNC", "name": "Test Person", "phone": "0760000000", "quantity": "3", "notes": "A bracket"} | changes


@pytest.mark.parametrize("given, saved", [(None, None), ("", None), ("25000", 25000), ("1500.50", 1500.5)])
def test_a_budget_is_optional(given, saved):
    q = quote() if given is None else quote(budget=given)
    assert read_quote(q, 0)["budget"] == saved


@pytest.mark.parametrize("bad", ["-5", "0", "lots", "1e9", "12.345", True])
def test_bad_budgets_are_refused(bad):
    with pytest.raises(UserError, match="budget"):
        read_quote(quote(budget=bad), 0)


def test_a_quote_needs_a_file_or_a_description():
    assert read_quote(quote(), 0)["quantity"] == 3
    assert read_quote(quote(notes=""), 1)["notes"] is None
    with pytest.raises(UserError):
        read_quote(quote(notes=""), 0)


def test_print_options_are_only_for_3d_printing():
    with pytest.raises(UserError):
        read_quote(quote(service="3D Printing"), 0)
    assert read_quote(quote(service="3D Printing", material="PLA"), 1)["material"] == "PLA"
    assert read_quote(quote(material="PLA"), 1)["material"] is None


def test_refused_quotes_leave_no_files(client, tmp_path):
    assert client.post("/api/quotes", data=quote(), files={"files": ("page.html", b"x")}).status_code == 415
    assert client.post("/api/quotes", data=quote(phone="no"), files={"files": ("a.pdf", b"x")}).status_code == 400
    assert client.post("/api/quotes", data=quote(), files=[("files", ("a.pdf", b"x"))] * 6).status_code == 400
    assert client.post("/api/quotes", data=quote(), files={"files": ("a.pdf", b"x")}).status_code == 500   # the database fails
    assert not list(tmp_path.iterdir())


def test_file_types():
    assert file_type("Part.STEP") == ".step"
    assert file_type("model.stl.exe") is None and file_type("../x") is None


def test_codes_fit_the_database_column():
    assert len(new_code("QO")) == 9


def test_starter_products():
    assert len({p["id"] for p in PRODUCTS}) == len(PRODUCTS)
    for p in PRODUCTS:
        assert p["name"] and p["category"] and (p["price"] is None or p["price"] > 0) and isinstance(p["inStock"], bool)
