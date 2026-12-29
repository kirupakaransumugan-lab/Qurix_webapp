import asyncio
import shutil
import tempfile
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, Request
from fastapi.concurrency import run_in_threadpool
from starlette.datastructures import UploadFile

from ..analyze import FILE_TYPES as MODEL_TYPES, BadModel, analyze
from ..db import connect
from ..limits import MAX_FILE, RateLimit
from ..projects import log
from ..validation import UserError, file_type, new_code, read_quote
from .auth import find_user

router = APIRouter()
UPLOADS = Path(__file__).parents[2] / "uploads"
check_limit = RateLimit(30, 10, "Too many uploads. Please wait a few minutes and try again.")
send_limit = RateLimit(20, 60, "Too many requests. Please wait a while, or message us on WhatsApp.")
busy = asyncio.Semaphore(1)   # big models use a lot of memory, so measure one at a time (fits a 2 GB server)


@router.post("/api/quotes/analyze", dependencies=[Depends(check_limit)])
async def analyze_model(request: Request, type: str = ""):
    """The request body is the file itself; `type` is stl, obj or 3mf."""
    kind = type.lower()
    if kind not in MODEL_TYPES:
        raise UserError("Please upload an STL, OBJ or 3MF file.", 415)
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder) / f"model.{kind}"
        with path.open("wb") as f:
            async for chunk in request.stream():   # BodyLimit stops it at 120 MB
                f.write(chunk)
        if not path.stat().st_size:
            raise UserError("The file is empty.", 422)
        try:
            async with busy:
                return await run_in_threadpool(analyze, path, kind)
        except BadModel as err:
            raise UserError(str(err), 422)


def save_quote(q: dict, files: list[UploadFile], user_id: int | None, price=None, by_admin: bool = False) -> str:
    code = new_code("QR")
    saved = []
    try:
        for f in files:
            # A random name, so a customer's file name can't overwrite or point at anything
            path = UPLOADS / f"{uuid.uuid4()}{file_type(f.filename)}"
            saved.append(path)
            with path.open("wb") as out:
                shutil.copyfileobj(f.file, out)
        with connect() as cur:
            cur.execute("SELECT active FROM services WHERE name = %s", [q["service"]])
            service = cur.fetchone()
            if service and not service["active"] and not by_admin:
                raise UserError(f"We're not taking new {q['service']} jobs right now. Please ask us on WhatsApp.", 409)
            cur.execute(
                "INSERT INTO quotes (code, user_id, customer_name, phone, service, quantity, material, colour, quality, finishing, notes, budget, price, status)"
                " VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)",
                [code, user_id, q["name"], q["phone"], q["service"], q["quantity"], q["material"], q["colour"], q["quality"], q["finishing"], q["notes"],
                 q.get("budget"), price, "quoted" if price else "new"])
            quote_id = cur.lastrowid
            for f, path in zip(files, saved):
                cur.execute("INSERT INTO quote_files (quote_id, original_name, stored_name, size_bytes) VALUES (%s, %s, %s, %s)",
                            [quote_id, f.filename[-255:], path.name, path.stat().st_size])
            log(cur, "quote", f"New quote request {code} from {q['name']}", code)
    except BaseException:
        for path in saved:
            path.unlink(missing_ok=True)   # don't keep files nobody can find
        raise
    return code


@router.post("/api/quotes", status_code=201, dependencies=[Depends(send_limit)])
async def create_quote(request: Request, user: dict | None = Depends(find_user)):
    """A form with the fields in validation.read_quote and up to 5 "files". Logging in is optional."""
    async with request.form(max_files=5, max_fields=20) as form:
        files = [f for f in form.getlist("files") if isinstance(f, UploadFile)]
        if any(not file_type(f.filename) for f in files):
            raise UserError("We can't open that type of file.", 415)
        if any(f.size > MAX_FILE for f in files):
            raise UserError("A file is over 120 MB.", 413)
        quote = read_quote(form, len(files))
        return {"code": await run_in_threadpool(save_quote, quote, files, user["id"] if user else None)}


@router.get("/api/services")
def open_services():
    """The services customers can ask for right now."""
    with connect() as cur:
        cur.execute("SELECT name FROM services WHERE active")
        return {"services": [r["name"] for r in cur.fetchall()]}
