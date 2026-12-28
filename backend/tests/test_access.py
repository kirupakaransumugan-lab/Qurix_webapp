"""Second admins can do what was ticked for them, and nothing else."""
import re
from datetime import date
from decimal import Decimal

import pytest

from app.access import NEEDS, PERMISSIONS, may, read_permissions
from app.billing import read_items, status_of, totals
from app.main import app
from app.routes.auth import find_user
from app.validation import UserError

# Every admin request and who may make it. A new request must be added here, so nobody opens one by accident.
MAIN_ADMIN, ANY_STAFF = "main admin only", "any second admin"
WHO = {
    "get /data": ANY_STAFF, "get /users": MAIN_ADMIN, "patch /users/{user_id}": MAIN_ADMIN,
    "patch /jobs/{code}": "orders.manage", "post /orders": "orders.manage", "post /quotes": "orders.manage", "post /customers": "orders.manage",
    "get /designs/{file_id}": "orders.view",
    "patch /services/{name}": "catalog", "get /products": "catalog", "post /products": "catalog", "patch /products/{id_}": "catalog",
    "put /products/{id_}/image": "catalog", "post /products/{id_}/media/{kind}": "catalog", "delete /products/{id_}/media/{media_id}": "catalog", "get /offers": "catalog", "post /offers": "catalog", "patch /offers/{id_}": "catalog", "delete /offers/{id_}": "catalog",
    "get /billing": "billing.view", "post /billing/invoices": "billing.create", "post /billing/invoices/{invoice_id}/payments": "billing.payments",
    "post /billing/invoices/{invoice_id}/cancel": "billing.cancel", "post /billing/invoices/{invoice_id}/payments/{payment_id}/cancel": "billing.cancel",
}


@pytest.fixture
def as_user():
    yield lambda user: app.dependency_overrides.update({find_user: lambda: user})
    app.dependency_overrides.clear()


def staff(*permissions):
    return {"id": 5, "name": "Staff", "email": "s@example.com", "role": "staff", "permissions": list(permissions)}


def ask(client, request):
    method, path = request.split(" ")
    body = {"json": {}} if method in ("post", "patch", "put") else {}
    return getattr(client, method)("/api/admin" + re.sub(r"{\w+}", "2", path), **body)


def test_the_list_is_complete():
    real = {f"{m} {p.removeprefix('/api/admin')}" for p, methods in app.openapi()["paths"].items() if p.startswith("/api/admin") for m in methods}
    assert real == set(WHO)


@pytest.mark.parametrize("had", [(), *((p,) for p in PERMISSIONS), tuple(PERMISSIONS)], ids=lambda had: "+".join(had) or "nothing")
def test_second_admins_get_only_what_is_ticked(client, as_user, had):
    as_user(staff(*had))
    for request, needed in WHO.items():
        allowed = needed == ANY_STAFF or needed in had
        # an allowed one goes on to the (missing) database or to a check on the body
        assert (ask(client, request).status_code != 403) == allowed, request


def test_customers_cant_use_leftover_permissions(client, as_user):
    """Permissions only count together with the role."""
    as_user(staff(*PERMISSIONS) | {"role": "user"})
    for request in WHO:
        assert ask(client, request).status_code == 403, request


def test_discounts_need_their_own_permission(client, as_user):
    as_user(staff("billing.view", "billing.create"))
    assert client.post("/api/admin/billing/invoices", json={"jobCode": "QO-AAAAAA", "discount": 1}).status_code == 403


@pytest.mark.parametrize("body", [
    {"role": "staff"}, {"role": "staff", "permissions": []}, {"role": "staff", "permissions": ["users"]}, {"role": "staff", "permissions": "billing.view"},
    {"role": "staff", "permissions": [["billing.view"]]}, {"role": "admin"}, {"role": "staff", "permissions": ["billing.view"]}, {"role": ["admin"]},
], ids=str)
def test_bad_access_changes_are_refused(client, as_user, body):
    """The last ones are fine, except that the admin's own password is missing."""
    as_user({"id": 1, "role": "admin"})
    assert client.patch("/api/admin/users/2", json=body).status_code == 400


def test_permissions_bring_what_they_need():
    assert read_permissions(["billing.discount"]) == ["billing.view", "billing.create", "billing.discount"]
    assert set(NEEDS) | set(NEEDS.values()) <= set(PERMISSIONS)
    assert may({"role": "admin"}, "catalog") and not may(staff("catalog"), "billing.view")


@pytest.mark.parametrize("path, body", [
    ("invoices", {"customer": "Test", "phone": "0760000000", "items": []}), ("invoices", {"customer": "Test", "phone": "0760000000", "items": [{"name": "x", "qty": 1}]}),
    ("invoices", {"jobCode": "QO-AAAAAA", "delivery": -5}), ("invoices", {"jobCode": "QO-AAAAAA", "dueOn": "2020-01-01"}),
    ("invoices/2/payments", {"amount": -5, "method": "cash", "paidOn": "2026-01-01", "key": "k" * 20}),
    ("invoices/2/payments", {"amount": 5, "method": "gold", "paidOn": "2026-01-01", "key": "k" * 20}),
    ("invoices/2/payments", {"amount": 5, "method": "cash", "paidOn": "2099-01-01", "key": "k" * 20}),
    ("invoices/2/payments", {"amount": 5, "method": "cash", "paidOn": "2026-01-01"}),
    ("invoices/2/cancel", {}), ("invoices/2/payments/2/cancel", {"reason": " "}),
])
def test_bad_billing_is_refused(client, as_user, path, body):
    as_user({"id": 1, "role": "admin"})
    assert client.post("/api/admin/billing/" + path, json=body).status_code == 400


def test_safety_headers_and_hidden_docs(client):
    r = client.get("/api/health")
    assert r.headers["x-frame-options"] == "DENY" and r.headers["x-content-type-options"] == "nosniff"
    assert "frame-ancestors 'none'" in r.headers["content-security-policy"]
    assert client.get("/docs").status_code == 404 and client.get("/openapi.json").status_code == 404   # the test client isn't local
    assert client.get("/nothing").headers["x-frame-options"] == "DENY"


def test_bill_totals():
    items = read_items([{"name": "Gate", "qty": "2", "price": "1500.50"}, {"name": "Paint", "qty": 1, "price": 99}])
    assert totals(items, Decimal(500), Decimal(100)) == (Decimal("3100.00"), Decimal("3500.00"))
    with pytest.raises(UserError):
        totals(items, None, Decimal(3100))   # nothing left to pay


def test_bill_status():
    today, d = date(2026, 12, 19), Decimal
    assert status_of(d(100), d(0), None, False, today) == "unpaid" and status_of(d(100), d(40), today, False, today) == "part"
    assert status_of(d(100), d(40), date(2026, 12, 18), False, today) == "overdue" and status_of(d(100), d(100), date(2026, 1, 1), False, today) == "paid"
    assert status_of(d(100), d(0), date(2026, 1, 1), True, today) == "cancelled"
