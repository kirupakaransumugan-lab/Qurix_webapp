from decimal import Decimal

import pytest

from app.main import app
from app.routes.admin_products import photo_type, video_type
from app.routes.auth import find_user
from app.validation import UserError, price


def admin_requests():
    """Every admin request there is, also ones added later."""
    for path, methods in app.openapi()["paths"].items():
        if path.startswith("/api/admin"):
            for method in methods:
                yield method, path.replace("{user_id}", "2").replace("{file_id}", "2").replace("{", "").replace("}", "")


@pytest.fixture
def as_user():
    yield lambda user: app.dependency_overrides.update({find_user: lambda: user})
    app.dependency_overrides.clear()


def test_every_admin_request_needs_an_admin(client, as_user):
    requests = list(admin_requests())
    assert len(requests) >= 12
    for user, status in ((None, 401), ({"id": 1, "role": "user"}, 403)):
        as_user(user)
        for method, path in requests:
            body = {"json": {}} if method in ("post", "patch", "put") else {}
            assert getattr(client, method)(path, **body).status_code == status, (method, path)


@pytest.mark.parametrize("method, path, body, status", [
    ("patch", "jobs/QO-AAAAAA", {"status": "flying"}, 400), ("patch", "jobs/QO-AAAAAA", {"status": ["new"]}, 400),
    ("patch", "jobs/QO-AAAAAA", {"price": 5}, 400), ("patch", "jobs/XX-AAAAAA", {"status": "new"}, 404),
    ("post", "quotes", {"service": "CNC", "name": "Test", "phone": "0760000000", "quantity": 1, "notes": " "}, 400),
    ("post", "customers", {"name": "Test", "phone": "x"}, 400), ("patch", "services/CNC", {"active": "no"}, 400),
    ("post", "products", {"name": "Thing"}, 400), ("patch", "products/x", {}, 400), ("patch", "products/x", {"price": -1}, 400),
])
def test_bad_changes_are_refused(client, as_user, method, path, body, status):
    as_user({"id": 1, "role": "admin"})
    assert getattr(client, method)(f"/api/admin/{path}", json=body).status_code == status


def test_photos_are_checked_by_content(client, as_user):
    as_user({"id": 1, "role": "admin"})
    assert photo_type(b"\x89PNG\r\n\x1a\n...") == "png" and photo_type(b"RIFF1234WEBP") == "webp"
    assert client.put("/api/admin/products/x/image", content=b"<svg onload=alert(1)>").status_code == 415
    assert client.put("/api/admin/products/x/image", content=b"x" * (5 * 1024 * 1024 + 1)).status_code == 413
    assert client.get("/api/images/..%2f..%2f.env").status_code == 404


def test_videos_are_checked_by_content(client, as_user):
    as_user({"id": 1, "role": "admin"})
    assert video_type(b"\x00\x00\x00\x18ftypmp42....") == "mp4" and video_type(b"\x00\x00\x00\x14ftypqt  ..") == "mov"
    assert video_type(b"\x1a\x45\xdf\xa3....") == "webm" and video_type(b"<html>") is None
    assert client.post("/api/admin/products/x/media/video", content=b"MZ\x90 not a video").status_code == 415
    assert client.post("/api/admin/products/x/media/photo", content=b"<svg onload=alert(1)>").status_code == 415
    assert client.post("/api/admin/products/x/media/script", content=b"x").status_code == 404
    assert client.post("/api/admin/products/x/media/photo", content=b"x" * (5 * 1024 * 1024 + 1)).status_code == 413
    assert client.post("/api/admin/products/x/media/video", content=b"x" * (50 * 1024 * 1024 + 1)).status_code == 413
    assert client.get("/api/videos/..%2f..%2f.env").status_code == 404
    assert client.get("/api/videos/" + "a" * 36 + ".exe").status_code == 404


def test_customers_cant_upload_media(client, as_user):
    as_user({"id": 2, "role": "user"})
    assert client.post("/api/admin/products/x/media/photo", content=b"\xff\xd8\xff").status_code == 403



def test_prices():
    assert price("1500.50") == Decimal("1500.50") and price("") is None and price(None) is None
    for bad in (0, -5, "abc", "NaN", "Infinity", True, "1.005", 10_000_000, [1]):
        with pytest.raises(UserError):
            price(bad)
