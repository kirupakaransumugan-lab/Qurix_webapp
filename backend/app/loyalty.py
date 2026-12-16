"""Loyalty discount. Not used by orders yet: it needs customer accounts."""


def discount_pct(orders_done: int | None) -> int:
    """Whole percentage off the order being placed now.

    Order number 1-10 -> 10, 11-20 -> 15, 21 and above -> 20.

    orders_done = orders already completed, NOT counting this one.
    None = guest checkout.
    """
    # TODO(human)
    raise NotImplementedError
