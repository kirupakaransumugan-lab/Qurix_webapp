"""MySQL connection. Settings come from backend/.env."""
import os
from contextlib import contextmanager
from pathlib import Path

import pymysql
from dotenv import load_dotenv

load_dotenv(Path(__file__).parent.parent / ".env")
NEEDED = ("DB_HOST", "DB_PORT", "DB_USER", "DB_PASSWORD", "DB_NAME")
LOCAL = ("localhost", "127.0.0.1", "::1")


@contextmanager
def connect():
    """Gives a cursor. Saves everything at the end, or nothing at all if something fails."""
    missing = [k for k in NEEDED if not os.getenv(k)]
    if missing:
        raise RuntimeError(f"Missing in backend/.env: {', '.join(missing)}")
    host = os.environ["DB_HOST"]
    con = pymysql.connect(
        host=host, port=int(os.environ["DB_PORT"]), user=os.environ["DB_USER"],
        password=os.environ["DB_PASSWORD"], database=os.environ["DB_NAME"],
        charset="utf8mb4", cursorclass=pymysql.cursors.DictCursor, connect_timeout=5,
        # A database on another computer must use an encrypted, verified connection
        **({} if host in LOCAL else {"ssl_verify_cert": True, "ssl_verify_identity": True}),
    )
    try:
        with con.cursor() as cur:
            yield cur
        con.commit()
    finally:
        con.close()   # closing without commit undoes everything
