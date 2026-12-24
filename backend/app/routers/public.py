"""Public visitor routes: session, entry (with hidden owner trigger), spin, reverse city."""

from __future__ import annotations

import logging
import time

from fastapi import APIRouter, HTTPException, Request, Response
import httpx

from backend.app.config import get_settings
from backend.app.models.schemas import (
    CompleteSpinRequest,
    ReverseCityRequest,
    SpinRequest,
    VisitorEnterRequest,
    is_valid_email,
)
from backend.app.security.auth import (
    check_and_increment_rate_limit,
    generate_token,
    hash_identifier,
    is_admin_shortcut,
    sign_cookie_value,
    verify_cookie_value,
)
from backend.app.security.cookies import (
    VISITOR_COOKIE,
    set_admin_challenge_cookie,
    set_visitor_cookie,
)
from backend.app.services.visitor_service import (
    SpinConflictError,
    VisitorNotFoundError,
    complete_spin_atomic,
    enter_visitor,
    get_visitor_session,
    spin_gift_atomic,
)
from backend.app.storage.base import StorageUnavailableError
from backend.app.storage.factory import get_blob_store

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["public"])


def _client_rate_key(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    raw_ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else "unknown")
    return hash_identifier(raw_ip)


@router.get("/health")
async def health() -> dict[str, object]:
    settings = get_settings()
    storage_mode = "vercel_blob" if settings.blob_read_write_token else (
        "local_dev" if settings.allow_local_file_store and not settings.is_vercel else "unconfigured"
    )
    return {"status": "ok", "storageMode": storage_mode}


@router.get("/session")
async def read_session(request: Request) -> dict[str, object]:
    store = get_blob_store()
    visitor_id = verify_cookie_value(request.cookies.get(VISITOR_COOKIE))
    return await get_visitor_session(store, visitor_id)


@router.post("/visitor/enter")
async def visitor_enter(
    payload: VisitorEnterRequest,
    request: Request,
    response: Response,
) -> dict[str, object]:
    """Handle normal visitor entry, or privately initiate owner verification challenge."""
    settings = get_settings()
    store = get_blob_store()

    # Rate-limit entries politely without logging PII
    allowed, retry_after = await check_and_increment_rate_limit(
        store,
        "entry",
        _client_rate_key(request),
        max_attempts=settings.entry_rate_limit_max,
        window_seconds=settings.entry_rate_limit_window_seconds,
    )
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail="Too many requests right now. Please try again in a moment.",
            headers={"Retry-After": str(retry_after)},
        )

    # Privately inspect special owner combination BEFORE ordinary email validation.
    # Never logs trigger or personal fields; never creates a visitor record.
    if payload.email and is_admin_shortcut(payload.name, payload.age, payload.email):
        challenge_id = generate_token(24)
        await store.put_json(
            f"admin_challenges/{challenge_id}.json",
            {
                "challengeId": challenge_id,
                "createdAt": time.time(),
                "expiresAt": time.time() + settings.admin_challenge_ttl_seconds,
                "used": False,
            },
            if_absent=True,
        )
        set_admin_challenge_cookie(response, sign_cookie_value(challenge_id))
        return {"flow": "verify"}

    # Ordinary visitor email validation
    if payload.email is not None and not is_valid_email(payload.email):
        raise HTTPException(
            status_code=422,
            detail="Please enter a valid email address, or leave it blank.",
        )

    existing_visitor_id = verify_cookie_value(request.cookies.get(VISITOR_COOKIE))
    visitor_id, session_view = await enter_visitor(
        store,
        existing_visitor_id=existing_visitor_id,
        name=payload.name,
        age=payload.age if isinstance(payload.age, int) else None,
        email=payload.email,
        city=payload.city,
        device_category=payload.deviceCategory,
        minor_consent_confirmed=payload.minorConsentConfirmed,
    )
    set_visitor_cookie(response, sign_cookie_value(visitor_id))
    return {"flow": "visitor", **session_view}


@router.post("/gift/spin")
async def gift_spin(payload: SpinRequest, request: Request) -> dict[str, object]:
    store = get_blob_store()
    visitor_id = verify_cookie_value(request.cookies.get(VISITOR_COOKIE))
    if not visitor_id:
        raise HTTPException(
            status_code=401,
            detail="Please enter your name first to unwrap your surprise.",
        )
    try:
        return await spin_gift_atomic(store, visitor_id, payload.requestId)
    except VisitorNotFoundError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except SpinConflictError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@router.post("/gift/complete")
async def gift_complete(payload: CompleteSpinRequest, request: Request) -> dict[str, object]:
    store = get_blob_store()
    visitor_id = verify_cookie_value(request.cookies.get(VISITOR_COOKIE))
    if not visitor_id:
        raise HTTPException(status_code=401, detail="Visitor session not found.")
    try:
        return await complete_spin_atomic(store, visitor_id, payload.requestId)
    except VisitorNotFoundError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc


@router.post("/location/resolve-city")
async def resolve_city(payload: ReverseCityRequest) -> dict[str, str | None]:
    """Optional one-time city lookup from coordinates WITHOUT persisting raw GPS."""
    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            res = await client.get(
                "https://nominatim.openstreetmap.org/reverse",
                params={
                    "format": "jsonv2",
                    "lat": f"{payload.latitude:.3f}",
                    "lon": f"{payload.longitude:.3f}",
                    "zoom": "10",
                    "addressdetails": "1",
                },
                headers={"User-Agent": "ChristmasUnwrapped/1.0 (optional city lookup)"},
            )
            if res.status_code != 200:
                return {"city": None}
            data = res.json()
            address = data.get("address") or {}
            city = (
                address.get("city")
                or address.get("town")
                or address.get("village")
                or address.get("municipality")
                or address.get("state_district")
                or address.get("county")
                or address.get("state")
            )
            return {"city": str(city)[:80] if city else None}
    except (httpx.HTTPError, ValueError, StorageUnavailableError):
        return {"city": None}
