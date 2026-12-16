# Qurix backend

Python + FastAPI + MySQL. Settings come from `backend/.env` (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`).

Set up once, from the `backend` folder:

    python -m venv .venv
    .venv\Scripts\python -m pip install -r requirements-dev.txt
    .venv\Scripts\python -m app.setup_db      # creates the tables and starter products; safe to run again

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

## Everyday jobs

There is no admin page yet, so use MySQL Workbench. Product changes show on the next page load.

```sql
-- new orders, newest first
SELECT o.code, o.created_at, o.customer_name, o.phone, o.delivery, o.address, o.subtotal, i.qty, i.name
FROM orders o JOIN order_items i ON i.order_id = o.id WHERE o.status = 'new' ORDER BY o.id DESC;

-- new quote requests; the files are in backend/uploads/ under stored_name
SELECT q.*, f.original_name, f.stored_name
FROM quotes q LEFT JOIN quote_files f ON f.quote_id = q.id WHERE q.status = 'new' ORDER BY q.id DESC;

-- change a price, stock, or hide a product
UPDATE products SET price = 1500 WHERE id = 'phone-stand';
UPDATE products SET in_stock = FALSE WHERE id = 'phone-stand';
UPDATE products SET active = FALSE WHERE id = 'phone-stand';

-- add a product (photo in frontend/public/products/)
INSERT INTO products (id, name, category, description, price, image_url)
VALUES ('cable-clip', 'Cable Clip', '3D Printed', '3D Printed · PLA', 150, '/products/cable-clip.webp');
```

Back up both the database and `backend/uploads/`. Uploaded files come from strangers: scan them before opening.
