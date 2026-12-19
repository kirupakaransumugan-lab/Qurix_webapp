"""What a logged-in customer sees about themselves. Every query here must filter on their own user id."""
from fastapi import APIRouter, Depends
from fastapi.responses import FileResponse

from ..db import connect
from ..projects import load_projects
from ..validation import UserError
from . import quotes
from .auth import require_user

router = APIRouter(prefix="/api/account")


@router.get("")
def my_account(user: dict = Depends(require_user)):
    """Their orders and quote requests, newest first."""
    with connect() as cur:
        cur.execute("SELECT UNIX_TIMESTAMP(created_at) AS t FROM users WHERE id = %s", [user["id"]])
        return {"memberSince": cur.fetchone()["t"], "projects": load_projects(cur, "j.user_id = %s", [user["id"]])}


def send_file(file: dict | None) -> FileResponse:
    path = quotes.UPLOADS / file["stored_name"] if file else None
    if not path or not path.is_file():
        raise UserError("We couldn't find that file.", 404)   # the same answer for someone else's file
    # always a download: an uploaded file must never open as a page on our own site
    return FileResponse(path, filename=file["original_name"], media_type="application/octet-stream",
                        headers={"X-Content-Type-Options": "nosniff"})


@router.get("/designs/{file_id}")
def download_design(file_id: int, user: dict = Depends(require_user)):
    """A file they uploaded with a quote request."""
    with connect() as cur:
        cur.execute("SELECT f.original_name, f.stored_name FROM quote_files f JOIN quotes q ON q.id = f.quote_id"
                    " WHERE f.id = %s AND q.user_id = %s", [file_id, user["id"]])
        file = cur.fetchone()
    return send_file(file)
