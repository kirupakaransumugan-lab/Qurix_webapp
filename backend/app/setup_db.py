"""python -m app.setup_db - creates missing tables and columns, and adds the starter products if the shop is empty."""
import re
from pathlib import Path

from .db import connect
from .starter_products import PRODUCTS
from .validation import SERVICES

COLUMNS = ("id", "name", "category", "description", "price", "inStock", "badge", "imageUrl", "rating", "reviews")

# Changes for databases made before these were in schema.sql: (table, column, what its type must contain, change)
UPGRADES = [
    *((t, "user_id", "int", f"ALTER TABLE {t} ADD COLUMN user_id INT NULL AFTER code,"
       " ADD FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL") for t in ("orders", "quotes")),
    ("quotes", "status", "completed", "ALTER TABLE quotes MODIFY status"
     " ENUM('new','quoted','accepted','declined','in_production','ready','completed') NOT NULL DEFAULT 'new'"),
    ("quotes", "price", "decimal", "ALTER TABLE quotes ADD COLUMN price DECIMAL(12,2) NULL AFTER notes"),
    ("quotes", "budget", "decimal", "ALTER TABLE quotes ADD COLUMN budget DECIMAL(12,2) NULL AFTER notes"),
    ("products", "offer_price", "decimal", "ALTER TABLE products ADD COLUMN offer_price DECIMAL(10,2) NULL AFTER price"),
    ("products", "offer_ends", "date", "ALTER TABLE products ADD COLUMN offer_ends DATE NULL AFTER offer_price"),
    ("users", "role", "staff", "ALTER TABLE users MODIFY role ENUM('user','admin','staff') NOT NULL DEFAULT 'user'"),
    ("activity", "kind", "access", "ALTER TABLE activity MODIFY kind ENUM('order','quote','update','customer','billing','access') NOT NULL"),
    ("users", "email_verified_at", "datetime", "ALTER TABLE users ADD COLUMN email_verified_at DATETIME NULL AFTER password_hash"),
    ("users", "google_sub", "varchar", "ALTER TABLE users ADD COLUMN google_sub VARCHAR(255) NULL UNIQUE AFTER email_verified_at"),
    ("activity", "actor_id", "int", "ALTER TABLE activity ADD COLUMN actor_id INT NULL AFTER message,"
     " ADD FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL"),
]


def upgrade(cur):
    for table, column, needed, change in UPGRADES:
        cur.execute("SELECT COLUMN_TYPE AS type FROM information_schema.COLUMNS"
                    " WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = %s AND COLUMN_NAME = %s", [table, column])
        found = cur.fetchone()
        if not found or needed not in found["type"]:
            cur.execute(change)
            print(f"Updated {table}.{column}.")


def main():
    sql = re.sub(r"--.*", "", (Path(__file__).parent / "schema.sql").read_text("utf8"))
    with connect() as cur:
        cur.execute("SET sql_notes = 0")   # no warnings about tables that already exist
        for statement in filter(str.strip, sql.split(";")):
            cur.execute(statement)
        upgrade(cur)
        cur.executemany("INSERT IGNORE INTO services (name) VALUES (%s)", [[s] for s in SERVICES])
        print("Tables are ready.")
        cur.execute("SELECT COUNT(*) AS n FROM products")
        n = cur.fetchone()["n"]
        if n:
            print(f"The shop already has {n} products, so none were added.")
            return
        # Last one first: the newest product gets the highest position
        cur.executemany(
            "INSERT INTO products (id, name, category, description, price, in_stock, badge, image_url, rating, reviews)"
            " VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
            [[p.get(c) for c in COLUMNS] for p in reversed(PRODUCTS)])
        print(f"Added {len(PRODUCTS)} starter products.")


if __name__ == "__main__":
    main()
