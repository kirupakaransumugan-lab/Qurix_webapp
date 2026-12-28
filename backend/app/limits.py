"""Keeps one visitor from overloading the server."""
import time
from collections import defaultdict, deque

from fastapi import Request

from .validation import UserError

MB = 1024 * 1024
MAX_FILE = 120 * MB
MAX_PHOTO = 5 * MB
MAX_VIDEO = 50 * MB


class RateLimit:
    """Use as Depends(RateLimit(...)). Counts per visitor, in memory, so it resets on restart."""

    def __init__(self, times: int, minutes: int, message: str):
        self.times, self.seconds, self.message = times, minutes * 60, message
        self.seen = defaultdict(deque)

    async def __call__(self, request: Request):
        now = time.monotonic()
        if len(self.seen) > 10_000:   # forget visitors whose time is up
            self.seen = defaultdict(deque, {k: v for k, v in self.seen.items() if now - v[-1] < self.seconds})
        hits = self.seen[request.client.host if request.client else ""]
        while hits and now - hits[0] >= self.seconds:
            hits.popleft()
        if len(hits) >= self.times:
            raise UserError(self.message, 429)
        hits.append(now)


LOCAL = ("127.0.0.1", "::1", "localhost")
DOCS = ("/docs", "/docs/oauth2-redirect", "/redoc", "/openapi.json")
HEADERS = [
    (b"x-content-type-options", b"nosniff"),               # a file is only ever what its type says
    (b"x-frame-options", b"DENY"),                          # no other site can show us inside a frame
    (b"referrer-policy", b"same-origin"),
    (b"content-security-policy", b"default-src 'none'; frame-ancestors 'none'"),   # the API sends data, never pages
]


class Protect:
    """Safety headers on every answer, and the list of requests (/docs) only for the computer the server runs on."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        if scope["path"] in DOCS and (scope.get("client") or ("",))[0] not in LOCAL:
            scope = {**scope, "path": "/api/not-found"}   # answered like any unknown address

        docs = scope["path"] in DOCS   # the /docs page needs its own scripts, so it can't have the strict policy

        async def with_headers(message):
            if message["type"] == "http.response.start":
                given = {k.lower() for k, _ in message.get("headers", [])} | ({b"content-security-policy"} if docs else set())
                message["headers"] = [*message.get("headers", []), *(h for h in HEADERS if h[0] not in given)]
            await send(message)

        await self.app(scope, receive, with_headers)


class BodyLimit:
    """Stops reading a request once it's too big, even if it lied about its size."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        path = scope["path"]
        limit = (MAX_FILE if path == "/api/quotes/analyze" else 5 * MAX_FILE + MB if path == "/api/quotes"
                 else MAX_PHOTO if path.startswith("/api/admin/products/") and path.endswith(("/image", "/media/photo"))
                 else MAX_VIDEO if path.startswith("/api/admin/products/") and path.endswith("/media/video") else 50 * 1024)
        got = 0

        async def limited():
            nonlocal got
            message = await receive()
            got += len(message.get("body", b""))
            if got > limit:
                raise UserError("The photo can be 5 MB at most." if limit == MAX_PHOTO else "The video can be 50 MB at most." if limit == MAX_VIDEO else
                                "That's too large. Files can be 120 MB at most." if limit > MB else "That request is too large.", 413)
            return message

        await self.app(scope, limited, send)
