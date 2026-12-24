"""Event-scoped visitor persistence, normalised name reservations, one-gift balanced claims,
recovery codes, personalised invitations, legacy migration, retention, and admin analytics."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
import hashlib
import logging
import secrets
from typing import Any
import unicodedata

from backend.app.config import get_settings
from backend.app.security.auth import hash_password, verify_password
from backend.app.services.gift_selector import (
    ALL_GIFT_IDS,
    GIFT_SLOT_INDEX,
    gift_id_to_number,
    select_balanced_gift,
)
from backend.app.storage.base import BlobStore, PreconditionFailedError

logger = logging.getLogger(__name__)

IST = timezone(timedelta(hours=5, minutes=30), name="IST")
INDEX_PATH = "index/visitors_summary.json"
RECOVERY_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"


class DuplicateNameError(RuntimeError):
    """Raised when a normalised display name is already reserved for this event."""


class VisitorNotFoundError(RuntimeError):
    """Raised when a visitor record is missing or expired."""


class InvalidCredentialsError(RuntimeError):
    """Raised on neutral returning-visitor verification failure."""


class InvitationNotFoundError(RuntimeError):
    """Raised when a personalised invitation is missing or expired."""


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def to_iso(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).isoformat()


def parse_iso(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except ValueError:
        return None


def format_ist_parts(iso_str: str | None) -> tuple[str, str]:
    dt = parse_iso(iso_str)
    if dt is None:
        return ("—", "—")
    ist_dt = dt.astimezone(IST)
    return (ist_dt.strftime("%Y-%m-%d"), ist_dt.strftime("%I:%M:%S %p IST"))


def normalize_name(raw_name: str) -> str:
    """Unicode NFKC + trim + collapse whitespace + casefold."""
    nfc = unicodedata.normalize("NFKC", raw_name)
    collapsed = " ".join(nfc.strip().split())
    return collapsed.casefold()


def name_reservation_path(event_id: str, raw_name: str) -> str:
    digest = hashlib.sha256(normalize_name(raw_name).encode("utf-8")).hexdigest()[:32]
    return f"events/{event_id}/names/{digest}.json"


def distribution_path(event_id: str) -> str:
    return f"events/{event_id}/distribution.json"


def sharing_stats_path(event_id: str) -> str:
    return f"events/{event_id}/sharing_stats.json"


def invitation_path(invite_id: str) -> str:
    return f"invitations/{invite_id}.json"


def visitor_path(visitor_id: str) -> str:
    return f"visitors/{visitor_id}.json"


def generate_recovery_code() -> str:
    """Generate an unambiguous readable private recovery code (CU-XXXX-XXXX-XXXX)."""
    groups = [
        "".join(secrets.choice(RECOVERY_ALPHABET) for _ in range(4))
        for _ in range(3)
    ]
    return f"CU-{'-'.join(groups)}"


def _normalize_recovery_input(code: str) -> str:
    return code.strip().upper().replace(" ", "")


def _is_expired(record: dict[str, Any], now: datetime) -> bool:
    expires = parse_iso(record.get("expiresAt"))
    return expires is not None and now >= expires


def _migrate_legacy_record(record: dict[str, Any]) -> dict[str, Any]:
    """Safely migrate legacy multi-spin records to the one-gift-per-visitor model.

    Preserves the FIRST awarded gift and keeps historical arrays intact without deleting data.
    """
    if record.get("assignedGiftId"):
        return record
    history = record.get("selectedGiftHistory")
    if isinstance(history, list) and history:
        first_entry = history[0]
        if isinstance(first_entry, dict) and first_entry.get("giftId") in GIFT_SLOT_INDEX:
            gid = first_entry["giftId"]
            updated = dict(record)
            updated["assignedGiftId"] = gid
            updated["assignedGiftNumber"] = gift_id_to_number(gid)
            updated["assignedAt"] = first_entry.get("selectedAt") or record.get("entryAt")
            updated["claimStatus"] = "claimed"
            updated["deliveryStatus"] = "delivered"
            updated["giftOpened"] = True
            updated["openedAt"] = first_entry.get("selectedAt") or record.get("lastActivityAt")
            updated["migratedFromMultiSpin"] = True
            return updated
    return record


def _build_summary_entry(record: dict[str, Any]) -> dict[str, Any]:
    migrated = _migrate_legacy_record(record)
    assigned_gid = migrated.get("assignedGiftId")
    return {
        "visitorId": migrated["visitorId"],
        "name": migrated.get("name", ""),
        "age": migrated.get("age"),
        "email": migrated.get("email"),
        "city": migrated.get("city"),
        "deviceCategory": migrated.get("deviceCategory", "unknown"),
        "entryAt": migrated.get("entryAt"),
        "lastActivityAt": migrated.get("lastActivityAt"),
        "visitCount": int(migrated.get("visitCount", 1)),
        "reloginCount": int(migrated.get("reloginCount", 0)),
        "assignedGiftId": assigned_gid,
        "assignedGiftNumber": gift_id_to_number(assigned_gid) if assigned_gid else None,
        "claimStatus": "claimed" if assigned_gid else "unclaimed",
        "deliveryStatus": migrated.get("deliveryStatus") or ("delivered" if assigned_gid else "pending"),
        "giftOpened": bool(migrated.get("giftOpened", False)),
        "assignedAt": migrated.get("assignedAt"),
        "openedAt": migrated.get("openedAt"),
        "replayCount": int(migrated.get("replayCount", 0)),
        "greetingDownloadCount": int(migrated.get("greetingDownloadCount", 0)),
        "claimedViaInviteId": migrated.get("claimedViaInviteId"),
        "expiresAt": migrated.get("expiresAt"),
    }


def _public_session_view(record: dict[str, Any]) -> dict[str, Any]:
    migrated = _migrate_legacy_record(record)
    assigned_gid = migrated.get("assignedGiftId")
    gift_obj = None
    if assigned_gid in GIFT_SLOT_INDEX:
        gift_obj = {
            "giftId": assigned_gid,
            "giftNumber": gift_id_to_number(assigned_gid),
            "slotIndex": GIFT_SLOT_INDEX[assigned_gid],
            "assignedAt": migrated.get("assignedAt"),
            "opened": bool(migrated.get("giftOpened", False)),
            "openedAt": migrated.get("openedAt"),
            "deliveryStatus": migrated.get("deliveryStatus") or "delivered",
        }
    return {
        "authenticated": True,
        "eventId": migrated.get("eventId") or get_settings().event_id,
        "visitor": {
            "visitorId": migrated["visitorId"],
            "name": migrated.get("name", ""),
            "hasEntered": True,
            "hasClaimedGift": gift_obj is not None,
            "reloginCount": int(migrated.get("reloginCount", 0)),
            "hasRecoveryCode": bool(migrated.get("recoveryCodeHash")),
        },
        "assignedGift": gift_obj,
    }


async def _upsert_index_entry(store: BlobStore, record: dict[str, Any]) -> None:
    entry = _build_summary_entry(record)

    def _update(current: dict[str, Any] | None) -> tuple[dict[str, Any], None]:
        items = dict((current or {}).get("visitors") or {})
        items[entry["visitorId"]] = entry
        return {"updatedAt": to_iso(utc_now()), "visitors": items}, None

    try:
        await store.update_json_atomic(INDEX_PATH, _update, max_retries=8)
    except PreconditionFailedError:
        logger.warning("Index update conflict; admin refresh can rebuild index.")


async def _remove_index_entry(store: BlobStore, visitor_id: str) -> None:
    def _update(current: dict[str, Any] | None) -> tuple[dict[str, Any], None]:
        items = dict((current or {}).get("visitors") or {})
        items.pop(visitor_id, None)
        return {"updatedAt": to_iso(utc_now()), "visitors": items}, None

    try:
        await store.update_json_atomic(INDEX_PATH, _update, max_retries=8)
    except PreconditionFailedError:
        logger.warning("Index removal conflict; admin refresh can rebuild index.")


async def _bump_sharing_counter(store: BlobStore, field: str, delta: int = 1) -> None:
    settings = get_settings()
    path = sharing_stats_path(settings.event_id)

    def _update(current: dict[str, Any] | None) -> tuple[dict[str, Any], None]:
        data = dict(current or {})
        data[field] = max(0, int(data.get(field, 0)) + delta)
        data["updatedAt"] = to_iso(utc_now())
        return data, None

    try:
        await store.update_json_atomic(path, _update, max_retries=8)
    except PreconditionFailedError:
        logger.warning("Sharing stats update conflict for %s", field)


async def get_visitor_session(store: BlobStore, visitor_id: str | None) -> dict[str, Any]:
    if not visitor_id:
        return {"authenticated": False, "visitor": None, "assignedGift": None}
    loaded = await store.get_json(visitor_path(visitor_id))
    if loaded is None:
        return {"authenticated": False, "visitor": None, "assignedGift": None}
    record, _ = loaded
    if _is_expired(record, utc_now()):
        await store.delete(visitor_path(visitor_id))
        await _remove_index_entry(store, visitor_id)
        return {"authenticated": False, "visitor": None, "assignedGift": None}
    return _public_session_view(record)


async def register_new_visitor(
    store: BlobStore,
    *,
    existing_visitor_id: str | None,
    name: str,
    age: int | None,
    email: str | None,
    city: str | None,
    device_category: str,
    minor_consent_confirmed: bool,
    invite_id: str | None = None,
) -> tuple[str, dict[str, Any], str | None]:
    """Register a new visitor with atomic normalised name reservation & private recovery code.

    If `existing_visitor_id` already points to a valid visitor in this session,
    updates their session activity WITHOUT allowing duplicate gift claims.
    Returns `(visitor_id, session_view, plaintext_recovery_code_once)`.
    """
    settings = get_settings()
    now = utc_now()
    now_iso = to_iso(now)
    expires_iso = to_iso(now + timedelta(days=settings.visitor_retention_days))

    # Minor privacy protection: do not retain contact/location for under-13 without consent
    safe_email = email
    safe_city = city
    if age is not None and age < 13 and not minor_consent_confirmed:
        safe_email = None
        safe_city = None

    # Returning visitor already holding an active authenticated session cookie
    if existing_visitor_id:
        loaded = await store.get_json(visitor_path(existing_visitor_id))
        if loaded is not None and not _is_expired(loaded[0], now):
            existing_rec = loaded[0]

            def _touch(cur: dict[str, Any] | None) -> tuple[dict[str, Any], None]:
                base = _migrate_legacy_record(dict(cur or existing_rec))
                base["lastActivityAt"] = now_iso
                base["visitCount"] = int(base.get("visitCount", 1)) + 1
                base["deviceCategory"] = device_category
                base["expiresAt"] = expires_iso
                if not base.get("name"):
                    base["name"] = name
                return base, None

            saved, _, _ = await store.update_json_atomic(visitor_path(existing_visitor_id), _touch)
            await _upsert_index_entry(store, saved)
            return existing_visitor_id, _public_session_view(saved), None

    # Atomically reserve normalised name for this event (if_absent=True prevents races!)
    visitor_id = secrets.token_urlsafe(24)
    res_path = name_reservation_path(settings.event_id, name)
    try:
        await store.put_json(
            res_path,
            {
                "visitorId": visitor_id,
                "eventId": settings.event_id,
                "reservedAt": now_iso,
            },
            if_absent=True,
        )
    except PreconditionFailedError as exc:
        raise DuplicateNameError(
            "This name is already registered. Sign in again or choose a different display name."
        ) from exc

    recovery_code = generate_recovery_code()
    recovery_hash = hash_password(_normalize_recovery_input(recovery_code))

    record = {
        "visitorId": visitor_id,
        "eventId": settings.event_id,
        "name": name,
        "normalizedNameHash": hashlib.sha256(normalize_name(name).encode("utf-8")).hexdigest()[:32],
        "age": age,
        "email": safe_email,
        "city": safe_city,
        "deviceCategory": device_category,
        "entryAt": now_iso,
        "lastActivityAt": now_iso,
        "visitCount": 1,
        "reloginCount": 0,
        "recoveryCodeHash": recovery_hash,
        "assignedGiftId": None,
        "assignedGiftNumber": None,
        "assignedAt": None,
        "claimStatus": "unclaimed",
        "deliveryStatus": "pending",
        "giftOpened": False,
        "openedAt": None,
        "replayCount": 0,
        "greetingDownloadCount": 0,
        "claimedViaInviteId": invite_id or None,
        "claimLockRequestId": None,
        "expiresAt": expires_iso,
    }

    try:
        await store.put_json(visitor_path(visitor_id), record, if_absent=True)
    except Exception:
        await store.delete(res_path)
        raise

    await _upsert_index_entry(store, record)
    return visitor_id, _public_session_view(record), recovery_code


async def login_returning_visitor(
    store: BlobStore,
    *,
    name: str,
    recovery_code: str,
) -> tuple[str, dict[str, Any]]:
    """Verify returning visitor using normalised name reservation + Argon2id recovery code."""
    settings = get_settings()
    res_path = name_reservation_path(settings.event_id, name)
    res_loaded = await store.get_json(res_path)
    if res_loaded is None:
        raise InvalidCredentialsError("Unable to verify your details. Please check your name and recovery code.")

    visitor_id = str(res_loaded[0].get("visitorId", ""))
    if not visitor_id:
        raise InvalidCredentialsError("Unable to verify your details. Please check your name and recovery code.")

    vis_loaded = await store.get_json(visitor_path(visitor_id))
    if vis_loaded is None or _is_expired(vis_loaded[0], utc_now()):
        raise InvalidCredentialsError("Unable to verify your details. Please check your name and recovery code.")

    stored_hash = str(vis_loaded[0].get("recoveryCodeHash", ""))
    if not stored_hash or not verify_password(_normalize_recovery_input(recovery_code), stored_hash):
        raise InvalidCredentialsError("Unable to verify your details. Please check your name and recovery code.")

    now = utc_now()
    now_iso = to_iso(now)
    expires_iso = to_iso(now + timedelta(days=settings.visitor_retention_days))

    def _update(cur: dict[str, Any] | None) -> tuple[dict[str, Any], None]:
        base = _migrate_legacy_record(dict(cur or vis_loaded[0]))
        base["lastActivityAt"] = now_iso
        base["visitCount"] = int(base.get("visitCount", 1)) + 1
        base["reloginCount"] = int(base.get("reloginCount", 0)) + 1
        base["expiresAt"] = expires_iso
        return base, None

    saved, _, _ = await store.update_json_atomic(visitor_path(visitor_id), _update)
    await _upsert_index_entry(store, saved)
    return visitor_id, _public_session_view(saved)


async def update_visitor_display_name(
    store: BlobStore,
    *,
    visitor_id: str,
    new_name: str,
) -> dict[str, Any]:
    """Update authenticated visitor's display name while preserving ID, gift, and history."""
    settings = get_settings()
    now_iso = to_iso(utc_now())
    loaded = await store.get_json(visitor_path(visitor_id))
    if loaded is None or _is_expired(loaded[0], utc_now()):
        raise VisitorNotFoundError("Visitor session not found or expired.")

    old_record = loaded[0]
    old_name = str(old_record.get("name", ""))
    old_norm = normalize_name(old_name)
    new_norm = normalize_name(new_name)

    if old_norm != new_norm:
        new_res_path = name_reservation_path(settings.event_id, new_name)
        try:
            await store.put_json(
                new_res_path,
                {
                    "visitorId": visitor_id,
                    "eventId": settings.event_id,
                    "reservedAt": now_iso,
                },
                if_absent=True,
            )
        except PreconditionFailedError as exc:
            raise DuplicateNameError(
                "This name is already registered. Please choose a different display name."
            ) from exc

    def _update(cur: dict[str, Any] | None) -> tuple[dict[str, Any], None]:
        base = _migrate_legacy_record(dict(cur or old_record))
        base["name"] = new_name
        base["normalizedNameHash"] = hashlib.sha256(new_norm.encode("utf-8")).hexdigest()[:32]
        base["lastActivityAt"] = now_iso
        return base, None

    saved, _, _ = await store.update_json_atomic(visitor_path(visitor_id), _update)
    if old_norm != new_norm and old_name:
        await store.delete(name_reservation_path(settings.event_id, old_name))
    await _upsert_index_entry(store, saved)
    return _public_session_view(saved)


async def claim_gift_atomic(
    store: BlobStore,
    *,
    visitor_id: str,
    request_id: str,
    invite_id: str | None = None,
) -> dict[str, Any]:
    """Claim the visitor's SINGLE lucky gift using balanced CSPRNG randomisation.

    Strict guarantees:
    - If visitor already has an assignedGiftId (or migrated legacy gift), ALWAYS returns
      that exact gift with idempotentReplay=True (never awards a second gift!).
    - Concurrent claim requests for the same visitor cannot consume two gifts.
    - Uses atomic ETag conditional writes on event distribution state.
    """
    settings = get_settings()
    now = utc_now()
    now_iso = to_iso(now)
    expires_iso = to_iso(now + timedelta(days=settings.visitor_retention_days))
    v_path = visitor_path(visitor_id)

    # Step 1: Check existing assignment / acquire idempotent claim lock on visitor blob
    def _precheck(cur: dict[str, Any] | None) -> tuple[dict[str, Any], tuple[str, dict[str, Any]]]:
        if cur is None or _is_expired(cur, now):
            raise VisitorNotFoundError("Visitor session not found or expired.")
        migrated = _migrate_legacy_record(dict(cur))
        if migrated.get("assignedGiftId"):
            return migrated, ("already_assigned", migrated)
        # Lock claim slot briefly against simultaneous different requestIds
        existing_lock = migrated.get("claimLockRequestId")
        if existing_lock and existing_lock != request_id:
            lock_at = parse_iso(migrated.get("claimLockAt"))
            if lock_at and (now - lock_at).total_seconds() < 15:
                return migrated, ("locked", migrated)
        migrated["claimLockRequestId"] = request_id
        migrated["claimLockAt"] = now_iso
        migrated["lastActivityAt"] = now_iso
        if invite_id and not migrated.get("claimedViaInviteId"):
            migrated["claimedViaInviteId"] = invite_id
        return migrated, ("proceed", migrated)

    _, (state, snapshot), _ = await store.update_json_atomic(v_path, _precheck)

    if state == "already_assigned":
        view = _public_session_view(snapshot)
        return {
            "gift": view["assignedGift"],
            "assignedGift": view["assignedGift"],
            "visitor": view["visitor"],
            "idempotentReplay": True,
        }

    if state == "locked":
        raise PreconditionFailedError("A gift selection is already in progress. Please wait a moment.")

    # Step 2: Atomically draw ONE balanced gift from event distribution state
    dist_p = distribution_path(settings.event_id)

    def _draw(cur: dict[str, Any] | None) -> tuple[dict[str, Any], dict[str, str]]:
        recent = list((cur or {}).get("recentAssignments") or [])
        counts = dict((cur or {}).get("counts") or {gid: 0 for gid in ALL_GIFT_IDS})
        assigned_map = dict((cur or {}).get("visitorAssignments") or {})
        # If this visitor somehow already drew in distribution state, return exact same gift
        if visitor_id in assigned_map:
            existing_gid = assigned_map[visitor_id]
            return cur or {}, {
                "giftId": existing_gid,
                "giftNumber": gift_id_to_number(existing_gid),
            }
        selection = select_balanced_gift(recent_assignments=recent, counts=counts)
        assigned_map[visitor_id] = selection.gift_id
        # Bound map size gracefully for very large events while keeping dedup reliable
        if len(assigned_map) > 5000:
            oldest_key = next(iter(assigned_map))
            assigned_map.pop(oldest_key, None)
        next_dist = {
            "eventId": settings.event_id,
            "recentAssignments": selection.updated_recent,
            "counts": selection.updated_counts,
            "totalClaims": int((cur or {}).get("totalClaims", 0)) + 1,
            "visitorAssignments": assigned_map,
            "updatedAt": now_iso,
        }
        return next_dist, {
            "giftId": selection.gift_id,
            "giftNumber": selection.gift_number,
        }

    _, chosen, _ = await store.update_json_atomic(dist_p, _draw, max_retries=16)
    chosen_gid = chosen["giftId"]
    chosen_num = chosen["giftNumber"]

    # Step 3: Persist immutable gift assignment onto visitor record
    def _finalize(cur: dict[str, Any] | None) -> tuple[dict[str, Any], None]:
        base = _migrate_legacy_record(dict(cur or snapshot))
        if not base.get("assignedGiftId"):
            base["assignedGiftId"] = chosen_gid
            base["assignedGiftNumber"] = chosen_num
            base["assignedAt"] = now_iso
            base["claimStatus"] = "claimed"
            base["deliveryStatus"] = "delivered"
            base["giftOpened"] = False
        base["claimLockRequestId"] = None
        base["claimLockAt"] = None
        base["lastActivityAt"] = now_iso
        base["expiresAt"] = expires_iso
        return base, None

    saved, _, _ = await store.update_json_atomic(v_path, _finalize)
    await _upsert_index_entry(store, saved)

    if saved.get("claimedViaInviteId"):
        await _bump_sharing_counter(store, "giftsClaimedViaInvites", 1)

    view = _public_session_view(saved)
    return {
        "gift": view["assignedGift"],
        "assignedGift": view["assignedGift"],
        "visitor": view["visitor"],
        "idempotentReplay": False,
    }


async def mark_gift_opened(
    store: BlobStore,
    visitor_id: str,
) -> dict[str, Any]:
    """Mark the visitor's already-assigned gift as opened after Santa completes delivery."""
    now_iso = to_iso(utc_now())

    def _update(cur: dict[str, Any] | None) -> tuple[dict[str, Any], None]:
        if cur is None or _is_expired(cur, utc_now()):
            raise VisitorNotFoundError("Visitor session not found or expired.")
        base = _migrate_legacy_record(dict(cur))
        if base.get("assignedGiftId") and not base.get("giftOpened"):
            base["giftOpened"] = True
            base["openedAt"] = now_iso
            base["deliveryStatus"] = "opened"
        base["lastActivityAt"] = now_iso
        return base, None

    saved, _, _ = await store.update_json_atomic(visitor_path(visitor_id), _update)
    await _upsert_index_entry(store, saved)
    return _public_session_view(saved)


async def record_delivery_replay(store: BlobStore, visitor_id: str) -> dict[str, Any]:
    now_iso = to_iso(utc_now())

    def _update(cur: dict[str, Any] | None) -> tuple[dict[str, Any], None]:
        if cur is None or _is_expired(cur, utc_now()):
            raise VisitorNotFoundError("Visitor session not found or expired.")
        base = _migrate_legacy_record(dict(cur))
        base["replayCount"] = int(base.get("replayCount", 0)) + 1
        base["lastActivityAt"] = now_iso
        return base, None

    saved, _, _ = await store.update_json_atomic(visitor_path(visitor_id), _update)
    await _upsert_index_entry(store, saved)
    await _bump_sharing_counter(store, "deliveryReplays", 1)
    return _public_session_view(saved)


async def record_greeting_download(store: BlobStore, visitor_id: str) -> dict[str, Any]:
    now_iso = to_iso(utc_now())

    def _update(cur: dict[str, Any] | None) -> tuple[dict[str, Any], None]:
        if cur is None or _is_expired(cur, utc_now()):
            raise VisitorNotFoundError("Visitor session not found or expired.")
        base = _migrate_legacy_record(dict(cur))
        base["greetingDownloadCount"] = int(base.get("greetingDownloadCount", 0)) + 1
        base["lastActivityAt"] = now_iso
        return base, None

    saved, _, _ = await store.update_json_atomic(visitor_path(visitor_id), _update)
    await _upsert_index_entry(store, saved)
    await _bump_sharing_counter(store, "greetingDownloads", 1)
    return {"recorded": True}


async def create_invitation(
    store: BlobStore,
    *,
    sender_name: str,
    recipient_name: str | None,
    personal_message: str | None,
    sender_visitor_id: str | None,
) -> dict[str, Any]:
    """Create an independent personalised share invitation with unguessable ID."""
    settings = get_settings()
    now = utc_now()
    invite_id = secrets.token_urlsafe(9).replace("-", "x").replace("_", "y")[:12]
    expires_at = now + timedelta(days=settings.invite_retention_days)

    record = {
        "inviteId": invite_id,
        "eventId": settings.event_id,
        "senderName": sender_name,
        "recipientName": recipient_name,
        "personalMessage": personal_message,
        "senderVisitorId": sender_visitor_id,
        "createdAt": to_iso(now),
        "expiresAt": to_iso(expires_at),
        "openedCount": 0,
    }
    await store.put_json(invitation_path(invite_id), record, if_absent=True)
    await _bump_sharing_counter(store, "invitationsCreated", 1)
    return {
        "inviteId": invite_id,
        "sharePath": f"/s/{invite_id}",
        "expiresAt": record["expiresAt"],
        "senderName": sender_name,
        "recipientName": recipient_name,
        "personalMessage": personal_message,
    }


async def get_invitation(
    store: BlobStore,
    invite_id: str,
    *,
    count_open: bool = False,
) -> dict[str, Any]:
    loaded = await store.get_json(invitation_path(invite_id))
    if loaded is None:
        raise InvitationNotFoundError("Invitation not found or expired.")
    record, _ = loaded
    if _is_expired(record, utc_now()):
        await store.delete(invitation_path(invite_id))
        raise InvitationNotFoundError("Invitation not found or expired.")

    if count_open:
        def _inc(cur: dict[str, Any] | None) -> tuple[dict[str, Any], None]:
            base = dict(cur or record)
            base["openedCount"] = int(base.get("openedCount", 0)) + 1
            return base, None

        try:
            await store.update_json_atomic(invitation_path(invite_id), _inc, max_retries=4)
            await _bump_sharing_counter(store, "invitationsOpened", 1)
        except PreconditionFailedError:
            pass

    return {
        "inviteId": record["inviteId"],
        "senderName": record.get("senderName", "Nithin"),
        "recipientName": record.get("recipientName"),
        "personalMessage": record.get("personalMessage"),
        "expiresAt": record.get("expiresAt"),
    }


async def rebuild_visitors_index(store: BlobStore) -> dict[str, dict[str, Any]]:
    now = utc_now()
    paths = await store.list_paths("visitors/")
    visitors_map: dict[str, dict[str, Any]] = {}
    for path in paths:
        if not path.endswith(".json"):
            continue
        loaded = await store.get_json(path)
        if loaded is None:
            continue
        record, _ = loaded
        if not isinstance(record, dict) or not record.get("visitorId"):
            continue
        if _is_expired(record, now):
            await store.delete(path)
            continue
        visitors_map[record["visitorId"]] = _build_summary_entry(record)

    payload = {"updatedAt": to_iso(now), "visitors": visitors_map}
    await store.put_json(INDEX_PATH, payload)
    return visitors_map


async def _load_all_summary_visitors(store: BlobStore, *, force_rebuild: bool = False) -> list[dict[str, Any]]:
    if force_rebuild:
        visitors_map = await rebuild_visitors_index(store)
    else:
        loaded = await store.get_json(INDEX_PATH)
        if loaded is None:
            visitors_map = await rebuild_visitors_index(store)
        else:
            visitors_map = dict((loaded[0] or {}).get("visitors") or {})

    now = utc_now()
    expired_ids: list[str] = []
    active: list[dict[str, Any]] = []
    for vid, entry in visitors_map.items():
        if not isinstance(entry, dict):
            continue
        if _is_expired(entry, now):
            expired_ids.append(vid)
            continue
        active.append(entry)

    if expired_ids:
        for vid in expired_ids:
            await store.delete(visitor_path(vid))

        def _prune(current: dict[str, Any] | None) -> tuple[dict[str, Any], None]:
            items = dict((current or {}).get("visitors") or {})
            for vid in expired_ids:
                items.pop(vid, None)
            return {"updatedAt": to_iso(now), "visitors": items}, None

        try:
            await store.update_json_atomic(INDEX_PATH, _prune, max_retries=4)
        except PreconditionFailedError:
            pass

    active.sort(key=lambda r: r.get("lastActivityAt") or r.get("entryAt") or "", reverse=True)
    return active


def _decorate_visitor_row(entry: dict[str, Any]) -> dict[str, Any]:
    date_ist, time_ist = format_ist_parts(entry.get("entryAt"))
    last_date_ist, last_time_ist = format_ist_parts(entry.get("lastActivityAt"))
    assigned_gid = entry.get("assignedGiftId")
    return {
        "visitorId": entry.get("visitorId", ""),
        "name": entry.get("name", ""),
        "age": entry.get("age"),
        "email": entry.get("email"),
        "city": entry.get("city"),
        "deviceCategory": entry.get("deviceCategory", "unknown"),
        "entryAt": entry.get("entryAt"),
        "entryDateIst": date_ist,
        "entryTimeIst": time_ist,
        "lastActivityAt": entry.get("lastActivityAt"),
        "lastActivityDateIst": last_date_ist,
        "lastActivityTimeIst": last_time_ist,
        "visitCount": int(entry.get("visitCount", 1)),
        "reloginCount": int(entry.get("reloginCount", 0)),
        "assignedGiftId": assigned_gid,
        "assignedGiftNumber": entry.get("assignedGiftNumber")
        or (gift_id_to_number(assigned_gid) if assigned_gid else None),
        "claimStatus": entry.get("claimStatus") or ("claimed" if assigned_gid else "unclaimed"),
        "giftOpened": bool(entry.get("giftOpened", False)),
        "replayCount": int(entry.get("replayCount", 0)),
        "greetingDownloadCount": int(entry.get("greetingDownloadCount", 0)),
    }


def _compute_stats(records: list[dict[str, Any]], sharing: dict[str, Any]) -> dict[str, Any]:
    settings = get_settings()
    now = utc_now()
    today_ist = now.astimezone(IST).strftime("%Y-%m-%d")

    total_visits = 0
    today_visitors = 0
    returning_visitors = 0
    claimed = 0
    delivered = 0
    opened = 0
    mobile = 0
    desktop = 0
    tablet = 0
    total_downloads = 0
    total_replays = 0
    distribution: dict[str, int] = {gid: 0 for gid in ALL_GIFT_IDS}

    for entry in records:
        total_visits += int(entry.get("visitCount", 1))
        entry_date_ist, _ = format_ist_parts(entry.get("entryAt"))
        if entry_date_ist == today_ist:
            today_visitors += 1
        if int(entry.get("reloginCount", 0)) > 0 or int(entry.get("visitCount", 1)) > 1:
            returning_visitors += 1
        dev = entry.get("deviceCategory", "unknown")
        if dev == "mobile":
            mobile += 1
        elif dev == "desktop":
            desktop += 1
        elif dev == "tablet":
            tablet += 1

        gid = entry.get("assignedGiftId")
        if gid in distribution:
            claimed += 1
            delivered += 1
            distribution[gid] += 1
            if entry.get("giftOpened"):
                opened += 1

        total_downloads += int(entry.get("greetingDownloadCount", 0))
        total_replays += int(entry.get("replayCount", 0))

    max_gid = max(distribution, key=lambda g: distribution[g])
    min_gid = min(distribution, key=lambda g: distribution[g])
    most_freq = {"giftId": max_gid, "giftNumber": gift_id_to_number(max_gid), "count": distribution[max_gid]} if distribution[max_gid] > 0 else None
    least_freq = {"giftId": min_gid, "giftNumber": gift_id_to_number(min_gid), "count": distribution[min_gid]} if claimed > 0 else None

    return {
        "totalRegisteredVisitors": len(records),
        "totalVisits": total_visits,
        "uniqueVisitors": len(records),
        "todayVisitors": today_visitors,
        "returningVisitors": returning_visitors,
        "claimedVisitors": claimed,
        "unclaimedVisitors": max(0, len(records) - claimed),
        "giftsDelivered": delivered,
        "giftsOpened": opened,
        "mostFrequentlyAwardedGift": most_freq,
        "leastFrequentlyAwardedGift": least_freq,
        "mobileVisitors": mobile,
        "desktopVisitors": desktop,
        "tabletVisitors": tablet,
        "greetingDownloads": max(total_downloads, int(sharing.get("greetingDownloads", 0))),
        "deliveryReplays": max(total_replays, int(sharing.get("deliveryReplays", 0))),
        "invitationsCreated": int(sharing.get("invitationsCreated", 0)),
        "invitationsOpened": int(sharing.get("invitationsOpened", 0)),
        "giftsClaimedViaInvites": int(sharing.get("giftsClaimedViaInvites", 0)),
        "giftDistribution": [
            {"giftId": gid, "giftNumber": gift_id_to_number(gid), "count": distribution[gid]}
            for gid in ALL_GIFT_IDS
        ],
        "retentionDays": settings.visitor_retention_days,
        "eventId": settings.event_id,
        "generatedAtIst": " ".join(format_ist_parts(to_iso(now))),
    }


def _filter_records(
    records: list[dict[str, Any]],
    *,
    search: str = "",
    date_filter: str = "",
    city: str = "",
    device: str = "",
    gift: str = "",
    status: str = "",
) -> list[dict[str, Any]]:
    search_l = search.strip().lower()
    date_l = date_filter.strip()
    city_l = city.strip().lower()
    device_l = device.strip().lower()
    gift_l = gift.strip().lower()
    status_l = status.strip().lower()

    out: list[dict[str, Any]] = []
    for entry in records:
        if search_l and search_l not in str(entry.get("name", "")).lower():
            continue
        if date_l:
            entry_date_ist, _ = format_ist_parts(entry.get("entryAt"))
            if entry_date_ist != date_l:
                continue
        if city_l and city_l not in str(entry.get("city") or "").lower():
            continue
        if device_l and str(entry.get("deviceCategory", "")).lower() != device_l:
            continue
        if gift_l:
            entry_gid = str(entry.get("assignedGiftId") or "").lower()
            entry_num = str(entry.get("assignedGiftNumber") or "").lower()
            if gift_l not in {entry_gid, entry_num}:
                continue
        if status_l == "claimed" and entry.get("claimStatus") != "claimed":
            continue
        if status_l == "unclaimed" and entry.get("claimStatus") == "claimed":
            continue
        if status_l == "opened" and not entry.get("giftOpened"):
            continue
        out.append(entry)
    return out


async def get_admin_dashboard_data(
    store: BlobStore,
    *,
    search: str = "",
    date_filter: str = "",
    city: str = "",
    device: str = "",
    gift: str = "",
    status: str = "",
    page: int = 1,
    page_size: int = 20,
    force_rebuild: bool = False,
) -> dict[str, Any]:
    settings = get_settings()
    all_records = await _load_all_summary_visitors(store, force_rebuild=force_rebuild)
    sharing_loaded = await store.get_json(sharing_stats_path(settings.event_id))
    sharing_data = sharing_loaded[0] if sharing_loaded is not None else {}

    stats = _compute_stats(all_records, sharing_data)
    filtered = _filter_records(
        all_records,
        search=search,
        date_filter=date_filter,
        city=city,
        device=device,
        gift=gift,
        status=status,
    )
    cities = sorted({str(r["city"]) for r in all_records if r.get("city")})

    safe_page_size = max(1, min(100, page_size))
    total_filtered = len(filtered)
    total_pages = max(1, (total_filtered + safe_page_size - 1) // safe_page_size)
    safe_page = max(1, min(total_pages, page))
    start = (safe_page - 1) * safe_page_size
    page_rows = [_decorate_visitor_row(r) for r in filtered[start : start + safe_page_size]]

    return {
        "stats": stats,
        "visitors": page_rows,
        "pagination": {
            "page": safe_page,
            "pageSize": safe_page_size,
            "total": total_filtered,
            "totalPages": total_pages,
        },
        "availableCities": cities,
    }


async def get_gift_recipients(store: BlobStore, gift_id: str) -> list[dict[str, Any]]:
    all_records = await _load_all_summary_visitors(store)
    matched = [r for r in all_records if r.get("assignedGiftId") == gift_id]
    return [_decorate_visitor_row(r) for r in matched]


async def get_filtered_export_rows(
    store: BlobStore,
    *,
    search: str = "",
    date_filter: str = "",
    city: str = "",
    device: str = "",
    gift: str = "",
    status: str = "",
) -> list[dict[str, Any]]:
    all_records = await _load_all_summary_visitors(store)
    filtered = _filter_records(
        all_records,
        search=search,
        date_filter=date_filter,
        city=city,
        device=device,
        gift=gift,
        status=status,
    )
    return [_decorate_visitor_row(r) for r in filtered]


async def delete_visitor_record(store: BlobStore, visitor_id: str) -> bool:
    settings = get_settings()
    loaded = await store.get_json(visitor_path(visitor_id))
    if loaded is not None:
        name = str(loaded[0].get("name", ""))
        if name:
            await store.delete(name_reservation_path(settings.event_id, name))
    await store.delete(visitor_path(visitor_id))
    await _remove_index_entry(store, visitor_id)
    return loaded is not None
