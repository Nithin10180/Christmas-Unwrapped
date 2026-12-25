"""FastAPI application entrypoint for Christmas Unwrapped (Vercel Functions compatible)."""

from __future__ import annotations

import logging

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
import httpx

from backend.app.config import get_settings
from backend.app.routers import admin, public
from backend.app.storage.base import StorageError, StorageUnavailableError

# Ensure logs never print personal fields or request bodies
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
logging.getLogger("httpx").setLevel(logging.WARNING)
logger = logging.getLogger(__name__)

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


@app.exception_handler(httpx.TimeoutException)
async def handle_timeout(_request: Request, _exc: httpx.TimeoutException) -> JSONResponse:
    logger.warning("Upstream storage timeout on %s", _request.url.path)
    return JSONResponse(
        status_code=504,
        content={"detail": "Our Christmas workshop took too long to respond. Please tap again in a moment."},
    )


@app.exception_handler(StorageUnavailableError)
async def handle_storage_unavailable(_request: Request, exc: StorageUnavailableError) -> JSONResponse:
    return JSONResponse(
        status_code=503,
        content={"detail": str(exc)},
    )


@app.exception_handler(StorageError)
async def handle_storage_error(_request: Request, exc: StorageError) -> JSONResponse:
    logger.error("Storage error on %s: %s", _request.url.path, type(exc).__name__)
    return JSONResponse(
        status_code=502,
        content={"detail": "Unable to save or load your Christmas surprise right now. Please try again."},
    )


app.include_router(public.router)
app.include_router(admin.router)
