# Qurix backend

Python + FastAPI + MySQL. Settings come from `backend/.env` (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`).

Set up once, from the `backend` folder:

    python -m venv .venv
    .venv\Scripts\python -m pip install -r requirements-dev.txt
    .venv\Scripts\python -m app.setup_db      # creates or updates the tables; safe to run again

Run:

    .venv\Scripts\python -m app               # http://localhost:3001, add --reload while changing code
    .venv\Scripts\python -m pytest

Try every request at http://localhost:3001/docs

## API

| Request | What it does |
|---|---|
| `GET /api/products` | The shop's products. `price` is what the customer pays today; with an offer, `listPrice` is the full price |
| `POST /api/orders` | Saves an order. Names and prices always come from the database |
| `POST /api/quotes` | Saves a quote request and its files |
| `POST /api/quotes/analyze?type=stl` | Measures a 3D model |
| `POST /api/auth/register` | Creates a normal user and logs them in |
| `POST /api/auth/login`, `/logout` | Logs in or out, using a cookie |
| `GET /api/auth/me` | Who is logged in |
| `GET /api/account` | The customer's own orders and quote requests, for the dashboard |
| `GET /api/account/designs/{id}` | Downloads a file they uploaded |
| `PATCH /api/auth/me`, `POST /api/auth/password` | Changes your own name or password |
| `GET /api/services` | The services customers can ask for right now |
| `/api/admin/...` | The admin panel, admins only. Every request is listed at `/docs` |

## Admins

Everyone who registers is a normal user. Make the first admin in MySQL Workbench:

```sql
UPDATE users SET role = 'admin' WHERE email = 'you@example.com';
```

Log out and in again, and you land in the admin panel (`/admin`). Other admins are added there, under Users.
Postman works too: `POST /api/auth/login` first (it keeps the cookie), then any `/api/admin/...` request.

## How the panel counts

- **Orders**: shop orders, plus quotes the customer accepted. Before that they are under Quotes.
- **Active projects**: confirmed or accepted, in production, or ready.
- **Revenue**: every confirmed order and accepted quote, on the day it was ordered, before delivery and discounts. Payments aren't tracked.
- **Customers**: everyone who ordered, asked for a quote, registered, or was added by hand, matched by account and phone number.

## Everyday jobs

Use the admin panel for orders, quotes, prices, products, stock, photos and offers.

Offers: a product can have its own offer price (on the product's page), and Offers gives % off a category or the whole shop between two dates. They don't add up: the customer pays the lowest price. Dates are Sri Lanka dates.
After updating the code, run `python -m app.setup_db` again: it adds new tables and columns.

Orders and quotes sent while logged in belong to that account. Sent while logged out, they don't show on any dashboard.

Back up both the database and `backend/uploads/`. Uploaded files come from strangers: scan them before opening.
