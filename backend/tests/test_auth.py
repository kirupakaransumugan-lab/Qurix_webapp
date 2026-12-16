import pytest

from app.main import app
from app.routes.auth import find_user
from app.validation import email

GOOD = {"name": "Test Person", "email": "a@example.com", "password": "long enough", "terms": True}


@pytest.mark.parametrize("change", [
    {"name": ""}, {"email": "no-at-sign"}, {"email": "a@b"}, {"email": None}, {"password": "short"},
    {"password": None}, {"password": "x" * 129}, {"terms": False}, {"terms": "yes"},
], ids=str)
def test_bad_registrations_are_refused(client, change):
    r = client.post("/api/auth/register", json=GOOD | change)
    assert r.status_code == 400 and isinstance(r.json()["error"], str)


def test_email_is_tidied():
    assert email("  Me@Example.COM ") == "me@example.com"


def test_nobody_is_logged_in(client):
    assert client.get("/api/auth/me").json() == {"user": None}


def test_too_many_logins(client):
    for _ in range(10):
        assert client.post("/api/auth/login", json={}).status_code == 401
    assert client.post("/api/auth/login", json={}).status_code == 429


@pytest.mark.parametrize("user, status", [(None, 401), ({"id": 1, "role": "user"}, 403)])
def test_admin_requests_need_an_admin(client, user, status):
    app.dependency_overrides[find_user] = lambda: user
    try:
        assert client.get("/api/admin/users").status_code == status
        assert client.patch("/api/admin/users/2", json={"role": "admin"}).status_code == status
    finally:
        app.dependency_overrides.clear()


def test_admins_cant_lock_themselves_out(client):
    app.dependency_overrides[find_user] = lambda: {"id": 1, "role": "admin"}
    try:
        assert client.patch("/api/admin/users/1", json={"role": "user"}).status_code == 400
        assert client.patch("/api/admin/users/2", json={"role": "boss"}).status_code == 400
    finally:
        app.dependency_overrides.clear()
