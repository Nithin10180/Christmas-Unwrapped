"""Independent per-visitor persistence, gift history, retention, and analytics."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
import logging
import secrets
from typing import Any

from backend.app.config import get_settings
from backend.app.services.gift_selector import ALL_GIFT_IDS, select_next_gift
from backend.app.storage.base import BlobStore, PreconditionFailedError

logger = logging.getLogger(__name__)

IST = timezone(timedelta(hours=5, minutes=30), name="IST")
INDEX_PATH = "index/visitors_summary.json"
MAX_HISTORY_ITEMS = 200


class SpinConflictError(RuntimeError):
    """Raised when a spin is already in progress for another requestId."""


class VisitorNotFoundError(RuntimeError):
    """Raised when a visitor record is missing or expired."""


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


def visitor_path(visitor_id: str) -> str:
    return f"visitors/{visitor_id}.json"


def _is_expired(record: dict[str, Any], now: datetime) -> bool:
    expires = parse_iso(record.get("expiresAt"))
    return expires is not None and now >= expires


def _build_summary_entry(record: dict[str, Any]) -> dict[str, Any]:
    history = record.get("selectedGiftHistory") or []
    selected_ids = [
        item.get("giftId")
        for item in history
        if isinstance(item, dict) and isinstance(item.get("giftId"), str)
    ]
    # Also compute exact gift counts map for distribution stats
    gift_counts: dict[str, int] = {}
    for gid in selected_ids:
        if gid in ALL_GIFT_IDS:
            gift_counts[gid] = gift_counts.get(gid, 0) + 1
    return {
        "visitorId": record["visitorId"],
        "name": record.get("name", ""),
        "age": record.get("age"),
        "email": record.get("email"),
        "city": record.get("city"),
        "deviceCategory": record.get("deviceCategory", "unknown"),
        "entryAt": record.get("entryAt"),
        "lastActivityAt": record.get("lastActivityAt"),
        "visitCount": int(record.get("visitCount", 1)),
        "currentCycle": int(record.get("currentCycle", 1)),
        "totalGiftsOpened": int(record.get("totalGiftsOpened", 0)),
        "selectedGiftIds": selected_ids,
        "giftCounts": gift_counts,
        "expiresAt": record.get("expiresAt"),
    }


def _public_session_view(record: dict[str, Any]) -> dict[str, Any]:
    return {
        "authenticated": True,
        "visitor": {
            "name": record.get("name", ""),
            "hasEntered": True,
        },
        "progress": {
            "currentCycle": int(record.get("currentCycle", 1)),
            "cycleOpenedGifts": list(record.get("cycleOpenedGifts") or []),
            "cycleOpenedCount": len(record.get("cycleOpenedGifts") or []),
            "totalGiftsOpened": int(record.get("totalGiftsOpened", 0)),
            "cycleSize": len(ALL_GIFT_IDS),
            "pendingSpin": record.get("pendingSpin"),
        },
    }


async def _upsert_index_entry(store: BlobStore, record: dict[str, Any]) -> None:
    """Best-effort ETag-safe update to the private admin summary index."""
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


async def get_visitor_session(store: BlobStore, visitor_id: str | None) -> dict[str, Any]:
    if not visitor_id:
        return {"authenticated": False, "visitor": None, "progress": None}
    loaded = await store.get_json(visitor_path(visitor_id))
    if loaded is None:
        return {"authenticated": False, "visitor": None, "progress": None}
    record, _ = loaded
    if _is_expired(record, utc_now()):
        await store.delete(visitor_path(visitor_id))
        await _remove_index_entry(store, visitor_id)
        return {"authenticated": False, "visitor": None, "progress": None}
    return _public_session_view(record)


async def enter_visitor(
    store: BlobStore,
    *,
    existing_visitor_id: str | None,
    name: str,
    age: int | None,
    email: str | None,
    city: str | None,
    device_category: str,
    minor_consent_confirmed: bool,
) -> tuple[str, dict[str, Any]]:
    """Create or update a visitor record without resetting their gift history."""
    settings = get_settings()
    now = utc_now()
    now_iso = to_iso(now)
    expires_iso = to_iso(now + timedelta(days=settings.visitor_retention_days))

    # Child privacy protection: do not retain contact/location data for visitors under 13
    # unless an appropriate parent/guardian consent flag is explicitly confirmed.
    safe_email = email
    safe_city = city
    if age is not None and age < 13 and not minor_consent_confirmed:
        safe_email = None
        safe_city = None

    visitor_id = existing_visitor_id or secrets.token_urlsafe(24)
    path = visitor_path(visitor_id)

    def _update(current: dict[str, Any] | None) -> tuple[dict[str, Any], None]:
        if current is None or _is_expired(current, now):
            created = {
                "visitorId": visitor_id,
                "name": name,
                "age": age,
                "email": safe_email,
                "city": safe_city,
                "entryAt": now_iso,
                "lastActivityAt": now_iso,
                "deviceCategory": device_category,
                "visitCount": 1,
                "currentCycle": 1,
                "cycleOpenedGifts": [],
                "previousCycleLastGift": None,
                "selectedGiftHistory": [],
                "totalGiftsOpened": 0,
                "pendingSpin": None,
                "lastCompletedSpin": None,
                "expiresAt": expires_iso,
            }
            return created, None

        updated = dict(current)
        updated["name"] = name
        if age is not None:
            updated["age"] = age
        if safe_email is not None:
            updated["email"] = safe_email
        if safe_city is not None:
            updated["city"] = safe_city
        updated["deviceCategory"] = device_category
        updated["lastActivityAt"] = now_iso
        updated["visitCount"] = int(current.get("visitCount", 1)) + 1
        updated["expiresAt"] = expires_iso
        return updated, None

    saved, _, _ = await store.update_json_atomic(path, _update)
    await _upsert_index_entry(store, saved)
    return visitor_id, _public_session_view(saved)


async def spin_gift_atomic(
    store: BlobStore,
    visitor_id: str,
    request_id: str,
) -> dict[str, Any]:
    """Select the next gift atomically with ETag optimistic concurrency and idempotency."""
    now = utc_now()
    now_iso = to_iso(now)
    settings = get_settings()
    expires_iso = to_iso(now + timedelta(days=settings.visitor_retention_days))
    path = visitor_path(visitor_id)

    def _update(current: dict[str, Any] | None) -> tuple[dict[str, Any], dict[str, Any]]:
        if current is None or _is_expired(current, now):
            raise VisitorNotFoundError("Visitor session not found or expired.")

        pending = current.get("pendingSpin")
        if isinstance(pending, dict):
            if pending.get("requestId") == request_id:
                return current, {
                    "spin": pending,
                    "progress": _public_session_view(current)["progress"],
                    "idempotentReplay": True,
                }
            raise SpinConflictError("Please finish unwrapping your current gift first.")

        last_done = current.get("lastCompletedSpin")
        if isinstance(last_done, dict) and last_done.get("requestId") == request_id:
            return current, {
                "spin": last_done,
                "progress": _public_session_view(current)["progress"],
                "idempotentReplay": True,
            }

        selection = select_next_gift(
            current_cycle=int(current.get("currentCycle", 1)),
            opened_in_cycle=list(current.get("cycleOpenedGifts") or []),
            previous_cycle_last_gift=current.get("previousCycleLastGift"),
        )

        spin_payload = {
            "requestId": request_id,
            "giftId": selection.gift_id,
            "slotIndex": selection.slot_index,
            "cycle": selection.cycle,
            "cycleCompleted": selection.cycle_completed,
            "selectedAt": now_iso,
        }

        history = list(current.get("selectedGiftHistory") or [])
        history.append(
            {
                "giftId": selection.gift_id,
                "cycle": selection.cycle,
                "selectedAt": now_iso,
            }
        )
        if len(history) > MAX_HISTORY_ITEMS:
            history = history[-MAX_HISTORY_ITEMS:]

        updated = dict(current)
        updated["currentCycle"] = selection.cycle
        updated["cycleOpenedGifts"] = selection.cycle_opened_gifts
        updated["previousCycleLastGift"] = selection.previous_cycle_last_gift
        updated["selectedGiftHistory"] = history
        updated["totalGiftsOpened"] = int(current.get("totalGiftsOpened", 0)) + 1
        updated["pendingSpin"] = spin_payload
        updated["lastActivityAt"] = now_iso
        updated["expiresAt"] = expires_iso

        return updated, {
            "spin": spin_payload,
            "progress": _public_session_view(updated)["progress"],
            "idempotentReplay": False,
        }

    saved, result, _ = await store.update_json_atomic(path, _update)
    if not result["idempotentReplay"]:
        await _upsert_index_entry(store, saved)
    return result


async def complete_spin_atomic(
    store: BlobStore,
    visitor_id: str,
    request_id: str | None = None,
) -> dict[str, Any]:
    """Clear the pending spin once the visitor's gift reveal completes."""
    now = utc_now()
    now_iso = to_iso(now)
    path = visitor_path(visitor_id)

    def _update(current: dict[str, Any] | None) -> tuple[dict[str, Any], dict[str, Any]]:
        if current is None or _is_expired(current, now):
            raise VisitorNotFoundError("Visitor session not found or expired.")
        pending = current.get("pendingSpin")
        if not isinstance(pending, dict):
            return current, _public_session_view(current)
        if request_id and pending.get("requestId") != request_id:
            return current, _public_session_view(current)
        updated = dict(current)
        updated["lastCompletedSpin"] = pending
        updated["pendingSpin"] = None
        updated["lastActivityAt"] = now_iso
        return updated, _public_session_view(updated)

    _, view, _ = await store.update_json_atomic(path, _update)
    return view


async def rebuild_visitors_index(store: BlobStore) -> dict[str, dict[str, Any]]:
    """Rebuild the private admin summary index directly from authoritative visitor blobs."""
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
            raw_map = (loaded[0] or {}).get("visitors") or {}
            visitors_map = dict(raw_map)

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
        "currentCycle": int(entry.get("currentCycle", 1)),
        "totalGiftsOpened": int(entry.get("totalGiftsOpened", 0)),
        "selectedGiftIds": list(entry.get("selectedGiftIds") or []),
    }


def _compute_stats(records: list[dict[str, Any]]) -> dict[str, Any]:
    settings = get_settings()
    now = utc_now()
    today_ist = now.astimezone(IST).strftime("%Y-%m-%d")
    active_cutoff = now - timedelta(seconds=settings.active_session_window_seconds)

    total_visits = 0
    today_visitors = 0
    active_sessions = 0
    mobile = 0
    desktop = 0
    tablet = 0
    total_gifts_opened = 0
    distribution: dict[str, int] = {gid: 0 for gid in ALL_GIFT_IDS}

    for entry in records:
        total_visits += int(entry.get("visitCount", 1))
        entry_date_ist, _ = format_ist_parts(entry.get("entryAt"))
        if entry_date_ist == today_ist:
            today_visitors += 1
        last_dt = parse_iso(entry.get("lastActivityAt"))
        if last_dt is not None and last_dt >= active_cutoff:
            active_sessions += 1
        dev = entry.get("deviceCategory", "unknown")
        if dev == "mobile":
            mobile += 1
        elif dev == "desktop":
            desktop += 1
        elif dev == "tablet":
            tablet += 1

        total_gifts_opened += int(entry.get("totalGiftsOpened", 0))
        counts = entry.get("giftCounts")
        if isinstance(counts, dict):
            for gid, cnt in counts.items():
                if gid in distribution:
                    distribution[gid] += int(cnt)
        else:
            for gid in entry.get("selectedGiftIds") or []:
                if gid in distribution:
                    distribution[gid] += 1

    most_freq: dict[str, Any] | None = None
    best_gid = max(distribution, key=lambda g: distribution[g])
    if distribution[best_gid] > 0:
        most_freq = {"giftId": best_gid, "count": distribution[best_gid]}

    return {
        "totalVisits": total_visits,
        "uniqueVisitors": len(records),
        "todayVisitors": today_visitors,
        "activeSessions": active_sessions,
        "mobileVisitors": mobile,
        "desktopVisitors": desktop,
        "tabletVisitors": tablet,
        "totalGiftsOpened": total_gifts_opened,
        "mostFrequentlySelectedGift": most_freq,
        "giftDistribution": [
            {"giftId": gid, "count": distribution[gid]} for gid in ALL_GIFT_IDS
        ],
        "retentionDays": settings.visitor_retention_days,
        "generatedAtIst": format_ist_parts(to_iso(now))[0] + " " + format_ist_parts(to_iso(now))[1],
    }


def _filter_records(
    records: list[dict[str, Any]],
    *,
    search: str = "",
    date_filter: str = "",
    city: str = "",
    device: str = "",
    gift: str = "",
) -> list[dict[str, Any]]:
    search_l = search.strip().lower()
    date_l = date_filter.strip()
    city_l = city.strip().lower()
    device_l = device.strip().lower()
    gift_l = gift.strip().lower()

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
        if gift_l and gift_l not in [g.lower() for g in (entry.get("selectedGiftIds") or [])]:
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
    page: int = 1,
    page_size: int = 20,
    force_rebuild: bool = False,
) -> dict[str, Any]:
    all_records = await _load_all_summary_visitors(store, force_rebuild=force_rebuild)
    stats = _compute_stats(all_records)
    filtered = _filter_records(
        all_records,
        search=search,
        date_filter=date_filter,
        city=city,
        device=device,
        gift=gift,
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


async def get_filtered_export_rows(
    store: BlobStore,
    *,
    search: str = "",
    date_filter: str = "",
    city: str = "",
    device: str = "",
    gift: str = "",
) -> list[dict[str, Any]]:
    all_records = await _load_all_summary_visitors(store)
    filtered = _filter_records(
        all_records,
        search=search,
        date_filter=date_filter,
        city=city,
        device=device,
        gift=gift,
    )
    return [_decorate_visitor_row(r) for r in filtered]


async def delete_visitor_record(store: BlobStore, visitor_id: str) -> bool:
    loaded = await store.get_json(visitor_path(visitor_id))
    await store.delete(visitor_path(visitor_id))
    await _remove_index_entry(store, visitor_id)
    return loaded is not None
