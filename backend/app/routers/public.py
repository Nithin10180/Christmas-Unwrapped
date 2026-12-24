"""Public visitor routes: session, entry, re-login, editable display name,
one-time balanced gift claim, replay/download analytics, invitations, reverse city."""

from __future__ import annotations

import logging
import re
import time

from fastapi import APIRouter, HTTPException, Request, Response
import httpx

from backend.app.config import get_settings
from backend.app.models.schemas import (
    ClaimGiftRequest,
    CreateInvitationRequest,
    MarkOpenedRequest,
    ReverseCityRequest,
    UpdateDisplayNameRequest,
    VisitorEnterRequest,
    VisitorLoginRequest,
    is_valid_email,
    is_valid_ordinary_age,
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
    INVITE_SEEN_COOKIE,
    VISITOR_COOKIE,
    clear_visitor_cookie,
    set_admin_challenge_cookie,
    set_invite_seen_cookie,
    set_visitor_cookie,
)
from backend.app.services.visitor_service import (
    DuplicateNameError,
    InvalidCredentialsError,
    InvitationNotFoundError,
    VisitorNotFoundError,
    claim_gift_atomic,
    create_invitation,
    get_invitation,
    get_visitor_session,
    login_returning_visitor,
    mark_gift_opened,
    record_delivery_replay,
    record_greeting_download,
    register_new_visitor,
    update_visitor_display_name,
)
from backend.app.storage.base import PreconditionFailedError, StorageUnavailableError
from backend.app.storage.factory import get_blob_store

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["public"])
_SAFE_INVITE_ID_RE = re.compile(r"^[A-Za-z0-9_\-]{6,32}$")


def _client_rate_key(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    raw_ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else "unknown")
    return hash_identifier(raw_ip)


@router.get("/health")
async def health() -> dict[str, object]:
    settings = get_settings()
    storage_mode = (
        "vercel_blob"
        if settings.blob_read_write_token
        else ("local_dev" if settings.allow_local_file_store and not settings.is_vercel else "unconfigured")
    )
    return {"status": "ok", "storageMode": storage_mode, "eventId": settings.event_id}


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
    """Handle visitor registration, or privately initiate owner verification challenge."""
    settings = get_settings()
    store = get_blob_store()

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

    # Privately inspect special owner combination BEFORE ordinary age/email validation.
    # Never logs trigger or creates a visitor record.
    age_val = payload.age if isinstance(payload.age, int) else None
    if payload.email and is_admin_shortcut(payload.name, age_val, payload.email):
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

    # Ordinary visitor age range strictly 1..99 (100 is reserved for owner entry)
    if not is_valid_ordinary_age(age_val):
        raise HTTPException(
            status_code=422,
            detail="Please enter a valid age between 1 and 99, or leave it blank.",
        )

    if payload.email is not None and not is_valid_email(payload.email):
        raise HTTPException(
            status_code=422,
            detail="Please enter a valid email address, or leave it blank.",
        )

    existing_visitor_id = verify_cookie_value(request.cookies.get(VISITOR_COOKIE))
    try:
        visitor_id, session_view, recovery_code = await register_new_visitor(
            store,
            existing_visitor_id=existing_visitor_id,
            name=payload.name,
            age=age_val,
            email=payload.email,
            city=payload.city,
            device_category=payload.deviceCategory,
            minor_consent_confirmed=payload.minorConsentConfirmed,
            invite_id=payload.inviteId,
        )
    except DuplicateNameError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc

    set_visitor_cookie(response, sign_cookie_value(visitor_id))
    result: dict[str, object] = {"flow": "visitor", **session_view}
    if recovery_code:
        result["recoveryCode"] = recovery_code
    return result


@router.post("/visitor/login")
async def visitor_login(
    payload: VisitorLoginRequest,
    request: Request,
    response: Response,
) -> dict[str, object]:
    """Authenticate a returning visitor using normalised name + private recovery code."""
    settings = get_settings()
    store = get_blob_store()

    allowed, retry_after = await check_and_increment_rate_limit(
        store,
        "visitor_login",
        _client_rate_key(request),
        max_attempts=settings.login_rate_limit_max * 2,
        window_seconds=settings.login_rate_limit_window_seconds,
    )
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail="Too many sign-in attempts. Please wait a moment and try again.",
            headers={"Retry-After": str(retry_after)},
        )

    try:
        visitor_id, session_view = await login_returning_visitor(
            store,
            name=payload.name,
            recovery_code=payload.recoveryCode,
        )
    except InvalidCredentialsError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc

    set_visitor_cookie(response, sign_cookie_value(visitor_id))
    return session_view


@router.patch("/visitor/display-name")
async def visitor_update_name(
    payload: UpdateDisplayNameRequest,
    request: Request,
) -> dict[str, object]:
    store = get_blob_store()
    visitor_id = verify_cookie_value(request.cookies.get(VISITOR_COOKIE))
    if not visitor_id:
        raise HTTPException(status_code=401, detail="Please sign in first.")
    try:
        return await update_visitor_display_name(
            store,
            visitor_id=visitor_id,
            new_name=payload.name,
        )
    except VisitorNotFoundError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except DuplicateNameError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@router.post("/visitor/logout")
async def visitor_logout(response: Response) -> dict[str, object]:
    """Sign out on this browser without deleting backend visitor record or gift assignment."""
    clear_visitor_cookie(response)
    return {"authenticated": False}


@router.post("/gift/claim")
@router.post("/gift/spin")  # Backward-compatible alias enforcing the ONE-gift rule
async def gift_claim(payload: ClaimGiftRequest, request: Request) -> dict[str, object]:
    store = get_blob_store()
    visitor_id = verify_cookie_value(request.cookies.get(VISITOR_COOKIE))
    if not visitor_id:
        raise HTTPException(
            status_code=401,
            detail="Please enter your name first to unwrap your surprise.",
        )
    try:
        return await claim_gift_atomic(
            store,
            visitor_id=visitor_id,
            request_id=payload.requestId,
            invite_id=payload.inviteId,
        )
    except VisitorNotFoundError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    except PreconditionFailedError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@router.post("/gift/opened")
@router.post("/gift/complete")  # Backward-compatible alias
async def gift_opened(_payload: MarkOpenedRequest, request: Request) -> dict[str, object]:
    store = get_blob_store()
    visitor_id = verify_cookie_value(request.cookies.get(VISITOR_COOKIE))
    if not visitor_id:
        raise HTTPException(status_code=401, detail="Visitor session not found.")
    try:
        return await mark_gift_opened(store, visitor_id)
    except VisitorNotFoundError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc


@router.post("/visitor/replay")
async def visitor_replay(request: Request) -> dict[str, object]:
    store = get_blob_store()
    visitor_id = verify_cookie_value(request.cookies.get(VISITOR_COOKIE))
    if not visitor_id:
        raise HTTPException(status_code=401, detail="Please sign in first.")
    try:
        return await record_delivery_replay(store, visitor_id)
    except VisitorNotFoundError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc


@router.post("/visitor/greeting-download")
async def visitor_greeting_download(request: Request) -> dict[str, object]:
    store = get_blob_store()
    visitor_id = verify_cookie_value(request.cookies.get(VISITOR_COOKIE))
    if not visitor_id:
        return {"recorded": False}
    try:
        return await record_greeting_download(store, visitor_id)
    except VisitorNotFoundError:
        return {"recorded": False}


@router.post("/invitations")
async def invitation_create(
    payload: CreateInvitationRequest,
    request: Request,
) -> dict[str, object]:
    settings = get_settings()
    store = get_blob_store()

    allowed, retry_after = await check_and_increment_rate_limit(
        store,
        "invite_create",
        _client_rate_key(request),
        max_attempts=settings.invite_rate_limit_max,
        window_seconds=settings.invite_rate_limit_window_seconds,
    )
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail="Too many invitations created recently. Please try again shortly.",
            headers={"Retry-After": str(retry_after)},
        )

    sender_visitor_id = verify_cookie_value(request.cookies.get(VISITOR_COOKIE))
    return await create_invitation(
        store,
        sender_name=payload.senderName,
        recipient_name=payload.recipientName,
        personal_message=payload.personalMessage,
        sender_visitor_id=sender_visitor_id,
    )


@router.get("/invitations/{invite_id}")
async def invitation_read(
    invite_id: str,
    request: Request,
    response: Response,
    preview: bool = False,
) -> dict[str, object]:
    if not _SAFE_INVITE_ID_RE.match(invite_id):
        raise HTTPException(status_code=404, detail="Invitation not found.")
    store = get_blob_store()
    seen_raw = request.cookies.get(INVITE_SEEN_COOKIE, "")
    seen_set = {s for s in seen_raw.split(",") if s}
    should_count = not preview and invite_id not in seen_set
    try:
        data = await get_invitation(store, invite_id, count_open=should_count)
    except InvitationNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    if should_count:
        seen_set.add(invite_id)
        trimmed = ",".join(list(seen_set)[-12:])
        set_invite_seen_cookie(response, trimmed)
    return data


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
                headers={"User-Agent": "ChristmasUnwrapped/2.0 (optional city lookup)"},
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
