import pytest

from app.loyalty import discount_pct

# Waiting for discount_pct to be written. Once it is, a wrong answer fails.
pytestmark = pytest.mark.xfail(raises=NotImplementedError)


@pytest.mark.parametrize("done, pct", [(0, 10), (9, 10), (10, 15), (19, 15), (20, 20), (500, 20)])
def test_discount(done, pct):
    assert discount_pct(done) == pct


def test_a_guest_gets_a_valid_discount():
    assert discount_pct(None) in (0, 10, 15, 20)
