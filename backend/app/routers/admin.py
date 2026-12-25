"""Private authenticated administrator endpoints (server-side sessions + CSRF + rate limit)."""

from __future__ import annotations

import re
import time
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response

from backend.app.config import get_settings
from backend.app.models.schemas import AdminVerifyRequest
from backend.app.security.auth import (
    check_and_increment_rate_limit,
    constant_time_equals,
    generate_token,
    hash_identifier,
    reset_rate_limit,
    sign_cookie_value,
    verify_cookie_value,
    verify_password,
    verify_totp,
)
from backend.app.security.cookies import (
    ADMIN_CHALLENGE_COOKIE,
    ADMIN_COOKIE,
    CSRF_COOKIE,
    clear_admin_challenge_cookie,
    clear_admin_session_cookie,
    set_admin_session_cookie,
    set_csrf_cookie,
)
from backend.app.services.export_service import build_csv_bytes, build_xlsx_bytes
from backend.app.services.gift_selector import ALL_GIFT_IDS
from backend.app.services.visitor_service import (
    delete_visitor_record,
    get_admin_dashboard_data,
    get_filtered_export_rows,
    get_gift_recipients,
)
from backend.app.storage.factory import get_blob_store

router = APIRouter(prefix="/api/admin", tags=["admin"])
_SAFE_VISITOR_ID_RE = re.compile(r"^[A-Za-z0-9_\-]{8,80}$")


def _client_rate_key(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    raw_ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else "unknown")
    return hash_identifier(raw_ip)


async def require_admin_session(request: Request) -> dict[str, Any]:
    """Verify server-side admin session cookie on every protected endpoint."""
    store = get_blob_store()
    session_id = verify_cookie_value(request.cookies.get(ADMIN_COOKIE))
    if not session_id:
        raise HTTPException(status_code=401, detail="Authentication required.")

    loaded = await store.get_json(f"admin_sessions/{session_id}.json")
    if loaded is None:
        raise HTTPException(status_code=401, detail="Authentication required.")

    session_data, _ = loaded
    now = time.time()
    if session_data.get("revoked") or now >= float(session_data.get("expiresAt", 0)):
        await store.delete(f"admin_sessions/{session_id}.json")
        raise HTTPException(status_code=401, detail="Authentication required.")

    return session_data


def _verify_csrf(request: Request, session_data: dict[str, Any]) -> None:
    csrf_header = request.headers.get("x-csrf-token", "")
    csrf_cookie = request.cookies.get(CSRF_COOKIE, "")
    expected_csrf = str(session_data.get("csrfToken", ""))
    if (
        not csrf_header
        or not csrf_cookie
        or not constant_time_equals(csrf_header, csrf_cookie)
        or not constant_time_equals(csrf_header, expected_csrf)
    ):
        raise HTTPException(status_code=403, detail="Invalid security token.")


@router.get("/status")
async def admin_status(request: Request) -> dict[str, object]:
    """Check whether a valid challenge or authenticated admin session exists."""
    settings = get_settings()
    store = get_blob_store()

    session_id = verify_cookie_value(request.cookies.get(ADMIN_COOKIE))
    if session_id:
        loaded = await store.get_json(f"admin_sessions/{session_id}.json")
        if loaded is not None:
            data, _ = loaded
            if not data.get("revoked") and time.time() < float(data.get("expiresAt", 0)):
                return {
                    "authenticated": True,
                    "challengeActive": False,
                    "totpRequired": bool(settings.admin_totp_secret),
                }

    challenge_id = verify_cookie_value(request.cookies.get(ADMIN_CHALLENGE_COOKIE))
    challenge_active = False
    if challenge_id:
        loaded = await store.get_json(f"admin_challenges/{challenge_id}.json")
        if loaded is not None:
            ch_data, _ = loaded
            if not ch_data.get("used") and time.time() < float(ch_data.get("expiresAt", 0)):
                challenge_active = True

    return {
        "authenticated": False,
        "challengeActive": challenge_active,
        "totpRequired": bool(settings.admin_totp_secret),
    }


@router.post("/verify")
async def admin_verify(
    payload: AdminVerifyRequest,
    request: Request,
    response: Response,
) -> dict[str, object]:
    """Second-factor password (+ optional TOTP) verification after hidden shortcut."""
    settings = get_settings()
    store = get_blob_store()

    # Check authentication configuration FIRST (503 if unset/invalid — never burns rate-limit tokens!)
    if not settings.admin_password_hash or not settings.admin_password_hash.startswith("$argon2"):
        response.headers["X-Auth-Error"] = "auth_unconfigured"
        raise HTTPException(
            status_code=503,
            detail="Authentication service is temporarily unavailable.",
            headers={"X-Auth-Error": "auth_unconfigured"},
        )

    # Check challenge cookie BEFORE consuming a rate-limit attempt so expired users get accurate feedback
    challenge_id = verify_cookie_value(request.cookies.get(ADMIN_CHALLENGE_COOKIE))
    if not challenge_id:
        raise HTTPException(
            status_code=401,
            detail="Your verification session has expired. Please return to the entry screen and try again.",
            headers={"X-Auth-Error": "challenge_expired"},
        )

    loaded = await store.get_json(f"admin_challenges/{challenge_id}.json")
    if loaded is None:
        clear_admin_challenge_cookie(response)
        raise HTTPException(
            status_code=401,
            detail="Your verification session has expired. Please return to the entry screen and try again.",
            headers={"X-Auth-Error": "challenge_expired"},
        )
    ch_data, _ = loaded
    if ch_data.get("used") or time.time() >= float(ch_data.get("expiresAt", 0)):
        await store.delete(f"admin_challenges/{challenge_id}.json")
        clear_admin_challenge_cookie(response)
        raise HTTPException(
            status_code=401,
            detail="Your verification session has expired. Please return to the entry screen and try again.",
            headers={"X-Auth-Error": "challenge_expired"},
        )

    rate_key = _client_rate_key(request)
    allowed, retry_after = await check_and_increment_rate_limit(
        store,
        "admin_verify",
        rate_key,
        max_attempts=settings.login_rate_limit_max,
        window_seconds=settings.login_rate_limit_window_seconds,
    )
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail="Too many verification attempts. Please try again later.",
            headers={"Retry-After": str(retry_after), "X-Auth-Error": "rate_limited"},
        )

    if not verify_password(payload.password, settings.admin_password_hash):
        raise HTTPException(
            status_code=401,
            detail="Verification failed. Please check your password and try again.",
            headers={"X-Auth-Error": "invalid_credentials"},
        )

    if settings.admin_totp_secret:
        if not payload.otp or not verify_totp(settings.admin_totp_secret, payload.otp):
            raise HTTPException(
                status_code=401,
                detail="Verification failed. Please check your one-time code and try again.",
                headers={"X-Auth-Error": "invalid_credentials"},
            )

    # Consume one-time challenge & reset rate limiter
    await store.delete(f"admin_challenges/{challenge_id}.json")
    clear_admin_challenge_cookie(response)
    await reset_rate_limit(store, "admin_verify", rate_key)

    session_id = generate_token(32)
    csrf_token = generate_token(24)
    now = time.time()
    await store.put_json(
        f"admin_sessions/{session_id}.json",
        {
            "sessionId": session_id,
            "csrfToken": csrf_token,
            "createdAt": now,
            "expiresAt": now + settings.admin_session_ttl_seconds,
            "revoked": False,
        },
        if_absent=True,
    )

    set_admin_session_cookie(response, sign_cookie_value(session_id))
    set_csrf_cookie(response, csrf_token)
    return {"authenticated": True}


@router.get("/dashboard")
async def admin_dashboard(
    search: str = Query(default="", max_length=80),
    date: str = Query(default="", max_length=12),
    city: str = Query(default="", max_length=80),
    device: str = Query(default="", max_length=20),
    gift: str = Query(default="", max_length=20),
    status: str = Query(default="", max_length=20),
    page: int = Query(default=1, ge=1, le=500),
    pageSize: int = Query(default=20, ge=1, le=100),
    rebuild: bool = Query(default=False),
    _session: dict[str, Any] = Depends(require_admin_session),
) -> dict[str, Any]:
    store = get_blob_store()
    return await get_admin_dashboard_data(
        store,
        search=search,
        date_filter=date,
        city=city,
        device=device,
        gift=gift,
        status=status,
        page=page,
        page_size=pageSize,
        force_rebuild=rebuild,
    )


@router.get("/gifts/{gift_id}/recipients")
async def admin_gift_recipients(
    gift_id: str,
    _session: dict[str, Any] = Depends(require_admin_session),
) -> dict[str, Any]:
    if gift_id not in ALL_GIFT_IDS:
        raise HTTPException(status_code=400, detail="Invalid gift identifier.")
    store = get_blob_store()
    recipients = await get_gift_recipients(store, gift_id)
    return {"giftId": gift_id, "recipients": recipients}


@router.delete("/visitors/{visitor_id}")
async def admin_delete_visitor(
    visitor_id: str,
    request: Request,
    session_data: dict[str, Any] = Depends(require_admin_session),
) -> dict[str, object]:
    _verify_csrf(request, session_data)
    if not _SAFE_VISITOR_ID_RE.match(visitor_id):
        raise HTTPException(status_code=400, detail="Invalid visitor identifier.")
    store = get_blob_store()
    deleted = await delete_visitor_record(store, visitor_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Visitor record not found.")
    return {"deleted": True, "visitorId": visitor_id}


@router.get("/export/{fmt}")
async def admin_export(
    fmt: str,
    search: str = Query(default="", max_length=80),
    date: str = Query(default="", max_length=12),
    city: str = Query(default="", max_length=80),
    device: str = Query(default="", max_length=20),
    gift: str = Query(default="", max_length=20),
    status: str = Query(default="", max_length=20),
    _session: dict[str, Any] = Depends(require_admin_session),
) -> Response:
    fmt_clean = fmt.strip().lower()
    if fmt_clean not in {"csv", "xlsx"}:
        raise HTTPException(status_code=400, detail="Unsupported export format.")
    store = get_blob_store()
    rows = await get_filtered_export_rows(
        store,
        search=search,
        date_filter=date,
        city=city,
        device=device,
        gift=gift,
        status=status,
    )
    if fmt_clean == "csv":
        data = build_csv_bytes(rows)
        return Response(
            content=data,
            media_type="text/csv; charset=utf-8",
            headers={
                "Content-Disposition": 'attachment; filename="christmas-unwrapped-visitors.csv"',
                "Cache-Control": "no-store",
            },
        )
    data = build_xlsx_bytes(rows)
    return Response(
        content=data,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={
            "Content-Disposition": 'attachment; filename="christmas-unwrapped-visitors.xlsx"',
            "Cache-Control": "no-store",
        },
    )


@router.post("/logout")
async def admin_logout(
    request: Request,
    response: Response,
    session_data: dict[str, Any] = Depends(require_admin_session),
) -> dict[str, object]:
    _verify_csrf(request, session_data)
    store = get_blob_store()
    session_id = session_data.get("sessionId")
    if session_id:
        await store.delete(f"admin_sessions/{session_id}.json")
    clear_admin_session_cookie(response)
    clear_admin_challenge_cookie(response)
    response.delete_cookie(key=CSRF_COOKIE, path="/")
    return {"authenticated": False}
