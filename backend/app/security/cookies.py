"""Cookie helpers keeping all session & CSRF cookies secure and HttpOnly."""

from __future__ import annotations

from fastapi import Response

from backend.app.config import get_settings

VISITOR_COOKIE = "cu_visitor"
ADMIN_COOKIE = "cu_admin_session"
ADMIN_CHALLENGE_COOKIE = "cu_admin_challenge"
CSRF_COOKIE = "cu_csrf"
INVITE_SEEN_COOKIE = "cu_inv_seen"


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


def clear_visitor_cookie(response: Response) -> None:
    settings = get_settings()
    response.delete_cookie(
        key=VISITOR_COOKIE,
        path="/",
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
    )


def set_invite_seen_cookie(response: Response, invite_list: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=INVITE_SEEN_COOKIE,
        value=invite_list,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        path="/",
        max_age=86400 * 7,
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
        httponly=False,
        secure=settings.cookie_secure,
        samesite="strict",
        path="/",
        max_age=settings.admin_session_ttl_seconds,
    )
