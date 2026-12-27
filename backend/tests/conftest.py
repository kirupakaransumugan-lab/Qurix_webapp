from contextlib import contextmanager

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.routes import account, admin, admin_billing, admin_offers, admin_products, auth, orders, products, quotes


@pytest.fixture
def client(monkeypatch, tmp_path):
    """The API without MySQL: a test that reaches the database by accident fails."""
    @contextmanager
    def no_database():
        raise AssertionError("The database should not be used here")
        yield
    for module in (account, admin, admin_billing, admin_offers, admin_products, auth, orders, products, quotes):
        monkeypatch.setattr(module, "connect", no_database)
    monkeypatch.setattr(quotes, "UPLOADS", tmp_path)
    for rate in (orders.limit, quotes.check_limit, quotes.send_limit, auth.login_limit, auth.register_limit, auth.code_limit, admin.access_limit):
        rate.seen.clear()
    return TestClient(app, raise_server_exceptions=False)
