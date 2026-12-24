"""FastAPI application entrypoint for Christmas Unwrapped (Vercel Functions compatible)."""

from __future__ import annotations

import logging

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from backend.app.config import get_settings
from backend.app.routers import admin, public
from backend.app.storage.base import StorageError, StorageUnavailableError

# Ensure logs never print personal fields or request bodies
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
logging.getLogger("httpx").setLevel(logging.WARNING)

settings = get_settings()

app = FastAPI(
    title="Christmas Unwrapped API",
    version="1.0.0",
    docs_url="/api/docs" if not settings.is_production else None,
    redoc_url=None,
    openapi_url="/api/openapi.json" if not settings.is_production else None,
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    if request.url.path.startswith("/api/"):
        response.headers.setdefault("Cache-Control", "no-store, no-cache, must-revalidate, private")
    return response


@app.exception_handler(StorageUnavailableError)
async def handle_storage_unavailable(_request: Request, exc: StorageUnavailableError) -> JSONResponse:
    return JSONResponse(
        status_code=503,
        content={"detail": str(exc)},
    )


@app.exception_handler(StorageError)
async def handle_storage_error(_request: Request, _exc: StorageError) -> JSONResponse:
    return JSONResponse(
        status_code=500,
        content={"detail": "A temporary storage issue occurred. Please try again."},
    )


app.include_router(public.router)
app.include_router(admin.router)
