"""Security utilities: Argon2id password verification, HMAC cookies, TOTP, CSRF."""

from __future__ import annotations

import base64
import hashlib
import hmac
import secrets
import struct
import time

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError

from backend.app.config import get_settings
from backend.app.storage.base import BlobStore

_ph = PasswordHasher(time_cost=3, memory_cost=65536, parallelism=2, hash_len=32, salt_len=16)


def hash_password(plain_password: str) -> str:
    """Hash a password with Argon2id."""
    return _ph.hash(plain_password)


def verify_password(plain_password: str, stored_hash: str) -> bool:
    """Verify an Argon2id password hash safely."""
    if not plain_password or not stored_hash:
        return False
    try:
        return _ph.verify(stored_hash, plain_password)
    except (VerifyMismatchError, InvalidHashError, Exception):
        return False


def constant_time_equals(a: str, b: str) -> bool:
    if not a or not b:
        return False
    return hmac.compare_digest(a.encode("utf-8"), b.encode("utf-8"))


def verify_totp(secret_b32: str, code: str, *, window: int = 1, period: int = 30) -> bool:
    """RFC 6238 TOTP verification without external dependencies."""
    cleaned_code = code.strip().replace(" ", "")
    if len(cleaned_code) != 6 or not cleaned_code.isdigit():
        return False
    normalized_secret = secret_b32.strip().replace(" ", "").upper()
    if not normalized_secret:
        return False
    padding = "=" * ((8 - (len(normalized_secret) % 8)) % 8)
    try:
        key = base64.b32decode(normalized_secret + padding, casefold=True)
    except Exception:
        return False

    counter = int(time.time()) // period
    for delta in range(-window, window + 1):
        msg = struct.pack(">Q", counter + delta)
        digest = hmac.new(key, msg, hashlib.sha1).digest()
        offset = digest[-1] & 0x0F
        truncated = struct.unpack(">I", digest[offset : offset + 4])[0] & 0x7FFFFFFF
        otp = str(truncated % 1_000_000).zfill(6)
        if hmac.compare_digest(otp, cleaned_code):
            return True
    return False


def _get_signing_key() -> bytes:
    settings = get_settings()
    if not settings.session_secret:
        raise RuntimeError("SESSION_SECRET must be configured in production")
    return settings.session_secret.encode("utf-8")


def sign_cookie_value(payload: str) -> str:
    """Sign a cookie payload with HMAC-SHA256."""
    sig = hmac.new(_get_signing_key(), payload.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{payload}.{sig}"


def verify_cookie_value(cookie_value: str | None) -> str | None:
    """Verify an HMAC-SHA256 signed cookie value and return the payload or None."""
    if not cookie_value or "." not in cookie_value:
        return None
    payload, sig = cookie_value.rsplit(".", 1)
    if not payload or not sig:
        return None
    try:
        expected = hmac.new(_get_signing_key(), payload.encode("utf-8"), hashlib.sha256).hexdigest()
    except RuntimeError:
        return None
    if hmac.compare_digest(sig, expected):
        return payload
    return None


def hash_identifier(raw_value: str) -> str:
    """One-way keyed hash for rate-limit keys (never stores raw IP)."""
    try:
        key = _get_signing_key()
    except RuntimeError:
        key = b"fallback-rate-limit-key"
    return hmac.new(key, raw_value.encode("utf-8"), hashlib.sha256).hexdigest()[:32]


def generate_token(nbytes: int = 24) -> str:
    return secrets.token_urlsafe(nbytes)


def is_admin_shortcut(name: str, age: int | None, email_or_trigger: str) -> bool:
    """Check whether the hidden owner shortcut matches privately on the backend.

    Never hardcodes the trigger value and never logs it.
    """
    settings = get_settings()
    expected_trigger = settings.admin_entry_trigger
    if not expected_trigger:
        return False
    name_matches = constant_time_equals(name.strip().casefold(), "nithin")
    age_matches = age == 100
    trigger_matches = constant_time_equals(email_or_trigger.strip(), expected_trigger)
    return name_matches and age_matches and trigger_matches


async def check_and_increment_rate_limit(
    store: BlobStore,
    bucket: str,
    identifier_hash: str,
    *,
    max_attempts: int,
    window_seconds: int,
) -> tuple[bool, int]:
    """Server-side rate limiter backed by the private blob store."""
    now = time.time()
    pathname = f"rate_limits/{bucket}_{identifier_hash}.json"

    def _update(current: dict | None) -> tuple[dict, tuple[bool, int]]:
        if not current or now >= float(current.get("resetAt", 0)):
            updated = {"count": 1, "resetAt": now + window_seconds}
            return updated, (True, 0)
        count = int(current.get("count", 0))
        reset_at = float(current.get("resetAt", now + window_seconds))
        if count >= max_attempts:
            return current, (False, max(1, int(reset_at - now)))
        updated = {"count": count + 1, "resetAt": reset_at}
        return updated, (True, 0)

    _, outcome, _ = await store.update_json_atomic(pathname, _update, max_retries=3)
    return outcome


async def reset_rate_limit(store: BlobStore, bucket: str, identifier_hash: str) -> None:
    pathname = f"rate_limits/{bucket}_{identifier_hash}.json"
    await store.delete(pathname)
