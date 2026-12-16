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
| `GET /api/products` | The shop's products |
| `POST /api/orders` | Saves an order. Names and prices always come from the database |
| `POST /api/quotes` | Saves a quote request and its files |
| `POST /api/quotes/analyze?type=stl` | Measures a 3D model |
| `POST /api/auth/register` | Creates a normal user and logs them in |
| `POST /api/auth/login`, `/logout` | Logs in or out, using a cookie |
| `GET /api/auth/me` | Who is logged in |
| `GET /api/account` | The customer's own orders and quote requests, for the dashboard |
| `GET /api/account/designs/{id}` | Downloads a file they uploaded |
| `GET /api/admin/users` | Admins only: every user |
| `PATCH /api/admin/users/{id}` | Admins only: changes a user's role |

## Admins

Everyone who registers is a normal user. Make the first admin in MySQL Workbench:

```sql
UPDATE users SET role = 'admin' WHERE email = 'you@example.com';
```

That admin can then change others from Postman (body: raw, JSON). Postman keeps the login cookie by itself.

1. `POST http://localhost:3001/api/auth/login` with `{ "email": "you@example.com", "password": "..." }`
2. `GET http://localhost:3001/api/admin/users` to find the person's `id`
3. `PATCH http://localhost:3001/api/admin/users/5` with `{ "role": "admin" }` (or `"user"`)

## Everyday jobs

There is no admin page yet, so use MySQL Workbench. Product changes show on the next page load.

```sql
-- new orders, newest first
SELECT o.code, o.created_at, o.customer_name, o.phone, o.delivery, o.address, o.subtotal, i.qty, i.name
FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.status = 'new' ORDER BY o.id DESC;

-- new quote requests; the files are in backend/uploads/ under stored_name
SELECT q.*, f.original_name, f.stored_name
FROM quotes q LEFT JOIN quote_files f ON f.quote_id = q.id WHERE q.status = 'new' ORDER BY q.id DESC;

-- move a job along; the customer sees it on their dashboard
-- orders: new, confirmed, in_production, ready, delivered, cancelled
UPDATE orders SET status = 'in_production' WHERE code = 'QO-7K3M9P';
-- quotes: new, quoted, accepted, declined, in_production, ready, completed
UPDATE quotes SET status = 'quoted' WHERE code = 'QR-4T8WXN';

-- change a price, stock, or hide a product
UPDATE products SET price = 1500 WHERE id = 'phone-stand';
UPDATE products SET in_stock = FALSE WHERE id = 'phone-stand';
UPDATE products SET active = FALSE WHERE id = 'phone-stand';

-- add a product (photo in frontend/public/products/)
INSERT INTO products (id, name, category, description, price, image_url)
VALUES ('cable-clip', 'Cable Clip', '3D Printed', '3D Printed · PLA', 150, '/products/cable-clip.webp');
```

Orders and quotes sent while logged in belong to that account. Sent while logged out, they don't show on any dashboard.

Back up both the database and `backend/uploads/`. Uploaded files come from strangers: scan them before opening.
