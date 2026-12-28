"""The Qurix API. Start it with: python -m app"""
import logging

import pymysql
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from .limits import BodyLimit, Protect
from .routes import account, admin, admin_billing, admin_offers, admin_products, auth, orders, products, quotes

log = logging.getLogger("uvicorn.error")
NO_TABLE = 1146
# can't connect, connection lost, login refused, too many connections, unknown database
DB_DOWN = {2003, 2006, 2013, 1040, 1044, 1045, 1049}

app = FastAPI(title="Qurix API")
app.add_middleware(BodyLimit)
app.add_middleware(Protect)   # outermost, so error answers get the headers too
for module in (products, orders, quotes, auth, account, admin, admin_products, admin_offers, admin_billing):
    app.include_router(module.router)
products.PHOTOS.mkdir(parents=True, exist_ok=True)   # inside uploads/, where quote files go
products.VIDEOS.mkdir(parents=True, exist_ok=True)


@app.get("/api/health")
def health():
    return {"ok": True}


# Customers see plain messages. Database details stay in our own log.
def error(status: int, message: str) -> JSONResponse:
    return JSONResponse({"error": message}, status)


@app.exception_handler(HTTPException)
async def known_error(_: Request, err: HTTPException):
    return error(err.status_code, err.detail)


@app.exception_handler(RequestValidationError)
async def unreadable(_: Request, err: RequestValidationError):
    return error(400, "We couldn't read that request.")


@app.exception_handler(pymysql.err.MySQLError)
async def database_error(_: Request, err: pymysql.err.MySQLError):
    code = err.args[0] if err.args else None
    log.error("Database error %s%s", code, ". Run: python -m app.setup_db" if code == NO_TABLE else "")
    if code in DB_DOWN:
        return error(503, "The shop is having a short break. Please try again soon.")
    return error(500, "Something went wrong on our side. Please try again.")


@app.exception_handler(Exception)
async def unexpected(_: Request, err: Exception):   # the server logs the details by itself
    return error(500, "Something went wrong on our side. Please try again.")
