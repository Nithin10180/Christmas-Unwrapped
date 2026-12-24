"""Configuration loaded strictly from environment variables."""

from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache
import os
from pathlib import Path
import secrets

from dotenv import load_dotenv

# Load local .env if present (never committed). Never overrides real Vercel env vars.
_ROOT_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(_ROOT_DIR / ".env", override=False)
load_dotenv(_ROOT_DIR / "backend" / ".env", override=False)

# Ephemeral dev-only secret fallback when not in production and not on Vercel.
_EPHEMERAL_DEV_SECRET = secrets.token_urlsafe(48)


def _parse_bool(value: str | None, default: bool = False) -> bool:
    if value is None or value.strip() == "":
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _extract_store_id_from_token(token: str) -> str:
    # Format: vercel_blob_rw_<storeId>_<secret>
    if token.startswith("vercel_blob_rw_"):
        parts = token.split("_")
        if len(parts) >= 5 and parts[3]:
            return parts[3]
    return ""


@dataclass(frozen=True)
class Settings:
    app_env: str
    is_production: bool
    is_vercel: bool
    session_secret: str
    admin_entry_trigger: str
    admin_password_hash: str
    admin_totp_secret: str
    blob_read_write_token: str
    blob_store_id: str
    blob_private_base_url: str
    visitor_retention_days: int
    cookie_secure: bool
    allow_local_file_store: bool
    local_store_dir: Path
    event_id: str = "christmas_2026"
    invite_retention_days: int = 60
    admin_session_ttl_seconds: int = 60 * 60 * 8  # 8 hours
    admin_challenge_ttl_seconds: int = 60 * 5  # 5 minutes
    active_session_window_seconds: int = 60 * 15  # 15 minutes
    login_rate_limit_max: int = 5
    login_rate_limit_window_seconds: int = 60 * 15
    entry_rate_limit_max: int = 30
    entry_rate_limit_window_seconds: int = 60 * 5
    invite_rate_limit_max: int = 15
    invite_rate_limit_window_seconds: int = 60 * 10


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    app_env = os.environ.get("APP_ENV", "development").strip().lower()
    is_vercel = os.environ.get("VERCEL", "").strip() == "1"
    is_production = app_env == "production" or is_vercel

    session_secret = os.environ.get("SESSION_SECRET", "").strip()
    if not session_secret:
        if is_production:
            session_secret = ""
        else:
            session_secret = _EPHEMERAL_DEV_SECRET

    blob_token = os.environ.get("BLOB_READ_WRITE_TOKEN", "").strip()
    blob_store_id = (
        os.environ.get("BLOB_STORE_ID", "").strip()
        or _extract_store_id_from_token(blob_token)
    )
    blob_private_base_url = os.environ.get("BLOB_PRIVATE_BASE_URL", "").strip().rstrip("/")
    if not blob_private_base_url and blob_store_id:
        blob_private_base_url = f"https://{blob_store_id.lower()}.private.blob.vercel-storage.com"

    retention_raw = os.environ.get("VISITOR_RETENTION_DAYS", "30").strip()
    try:
        retention_days = max(1, min(365, int(retention_raw)))
    except ValueError:
        retention_days = 30

    cookie_secure = _parse_bool(os.environ.get("COOKIE_SECURE"), default=is_production)
    if is_production:
        cookie_secure = True

    allow_local_store = _parse_bool(
        os.environ.get("ALLOW_LOCAL_FILE_STORE"),
        default=not is_vercel and not is_production,
    )
    if is_vercel:
        allow_local_store = False

    local_dir_env = os.environ.get("LOCAL_STORE_DIR", "").strip()
    local_store_dir = Path(local_dir_env) if local_dir_env else _ROOT_DIR / ".local_data" / "blob"

    event_id = os.environ.get("CHRISTMAS_EVENT_ID", "christmas_2026").strip() or "christmas_2026"
    invite_ret_raw = os.environ.get("INVITE_RETENTION_DAYS", "60").strip()
    try:
        invite_retention_days = max(1, min(365, int(invite_ret_raw)))
    except ValueError:
        invite_retention_days = 60

    return Settings(
        app_env=app_env,
        is_production=is_production,
        is_vercel=is_vercel,
        session_secret=session_secret,
        admin_entry_trigger=os.environ.get("ADMIN_ENTRY_TRIGGER", "").strip(),
        admin_password_hash=os.environ.get("ADMIN_PASSWORD_HASH", "").strip(),
        admin_totp_secret=os.environ.get("ADMIN_TOTP_SECRET", "").strip(),
        blob_read_write_token=blob_token,
        blob_store_id=blob_store_id,
        blob_private_base_url=blob_private_base_url,
        visitor_retention_days=retention_days,
        cookie_secure=cookie_secure,
        allow_local_file_store=allow_local_store,
        local_store_dir=local_store_dir,
        event_id=event_id,
        invite_retention_days=invite_retention_days,
    )


def clear_settings_cache() -> None:
    """Used by automated tests when mutating environment variables."""
    get_settings.cache_clear()
