"""Cookie helpers keeping all session & CSRF cookies secure and HttpOnly."""

from __future__ import annotations

from fastapi import Response

from backend.app.config import get_settings

VISITOR_COOKIE = "cu_visitor"
ADMIN_COOKIE = "cu_admin_session"
ADMIN_CHALLENGE_COOKIE = "cu_admin_challenge"
CSRF_COOKIE = "cu_csrf"


def set_visitor_cookie(response: Response, signed_value: str) -> None:
    settings = get_settings()
    max_age = settings.visitor_retention_days * 86400
    response.set_cookie(
        key=VISITOR_COOKIE,
        value=signed_value,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        path="/",
        max_age=max_age,
    )


def set_admin_challenge_cookie(response: Response, signed_value: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=ADMIN_CHALLENGE_COOKIE,
        value=signed_value,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="strict",
        path="/api/admin",
        max_age=settings.admin_challenge_ttl_seconds,
    )


def clear_admin_challenge_cookie(response: Response) -> None:
    settings = get_settings()
    response.delete_cookie(
        key=ADMIN_CHALLENGE_COOKIE,
        path="/api/admin",
        httponly=True,
        secure=settings.cookie_secure,
        samesite="strict",
    )


def set_admin_session_cookie(response: Response, signed_value: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=ADMIN_COOKIE,
        value=signed_value,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="strict",
        path="/",
        max_age=settings.admin_session_ttl_seconds,
    )


def clear_admin_session_cookie(response: Response) -> None:
    settings = get_settings()
    response.delete_cookie(
        key=ADMIN_COOKIE,
        path="/",
        httponly=True,
        secure=settings.cookie_secure,
        samesite="strict",
    )


def set_csrf_cookie(response: Response, token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=CSRF_COOKIE,
        value=token,
        httponly=False,  # Readable by same-origin JS to send X-CSRF-Token header
        secure=settings.cookie_secure,
        samesite="strict",
        path="/",
        max_age=settings.admin_session_ttl_seconds,
    )
