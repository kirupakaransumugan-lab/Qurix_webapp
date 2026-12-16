"""python -m app.setup_db - creates missing tables, and adds the starter products if the shop is empty."""
import re
from pathlib import Path

from .db import connect
from .starter_products import PRODUCTS

COLUMNS = ("id", "name", "category", "description", "price", "inStock", "badge", "imageUrl", "rating", "reviews")


def main():
    sql = re.sub(r"--.*", "", (Path(__file__).parent / "schema.sql").read_text("utf8"))
    with connect() as cur:
        cur.execute("SET sql_notes = 0")   # no warnings about tables that already exist
        for statement in filter(str.strip, sql.split(";")):
            cur.execute(statement)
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
