"""What a second admin (role "staff") may do. The main admin ticks these under Users; the server checks them on every request.

Managing users, the activity log and reports are not in the list on purpose: only a main admin can do those,
so a second admin can never give themselves or anyone else more access."""
from .validation import UserError

ANY = "any"   # for a request every second admin may make; it must filter its own answer
# The same list, with explanations, is in frontend/src/lib/access.js
PERMISSIONS = {
    "billing.view": "See bills and payments",
    "billing.create": "Make bills",
    "billing.discount": "Give discounts on bills",
    "billing.payments": "Record payments",
    "billing.cancel": "Cancel bills and payments",
    "orders.view": "See orders, quotes and customers",
    "orders.manage": "Change orders, quotes and prices",
    "catalog": "Products, services and offers",
}
# Some things make no sense without another
NEEDS = {
    "billing.create": "billing.view", "billing.discount": "billing.create", "billing.payments": "billing.view",
    "billing.cancel": "billing.view", "orders.manage": "orders.view",
}


def may(user: dict, permission: str) -> bool:
    """A main admin may do everything; a second admin only what is ticked; anyone else nothing."""
    return user["role"] == "admin" or (user["role"] == "staff" and permission in user.get("permissions", ()))


def read_permissions(value) -> list[str]:
    if not isinstance(value, list) or not all(isinstance(p, str) and p in PERMISSIONS for p in value):
        raise UserError("Please choose from the list what this person can do.")
    chosen = set(value)
    for p in value:
        while p := NEEDS.get(p):
            chosen.add(p)
    if not chosen:
        raise UserError("Choose at least one thing this person can do.")
    return [p for p in PERMISSIONS if p in chosen]
