import pytest


@pytest.mark.parametrize("url", ["/api/account", "/api/account/designs/1"])
def test_the_dashboard_needs_a_login(client, url):
    assert client.get(url).status_code == 401
