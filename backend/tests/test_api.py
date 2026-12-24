"""End-to-end API tests: visitor entry, hidden owner auth, authz, CSRF, exports, retention."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi.testclient import TestClient
import pytest

from backend.app.config import clear_settings_cache
from backend.app.main import app
from backend.app.security.auth import hash_password
from backend.app.services.export_service import sanitize_cell
from backend.app.storage.factory import set_blob_store_override
from backend.app.storage.local_store import LocalJsonBlobStore

TEST_TRIGGER = "987654321"
TEST_PASSWORD = "CorrectHorse!BatteryStaple2026"


@pytest.fixture()
def client_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    pw_hash = hash_password(TEST_PASSWORD)
    monkeypatch.setenv("APP_ENV", "development")
    monkeypatch.setenv("SESSION_SECRET", "test-secret-key-at-least-32-chars-long-xyz")
    monkeypatch.setenv("ADMIN_ENTRY_TRIGGER", TEST_TRIGGER)
    monkeypatch.setenv("ADMIN_PASSWORD_HASH", pw_hash)
    monkeypatch.setenv("ADMIN_TOTP_SECRET", "")
    monkeypatch.setenv("BLOB_READ_WRITE_TOKEN", "")
    monkeypatch.setenv("ALLOW_LOCAL_FILE_STORE", "true")
    monkeypatch.setenv("COOKIE_SECURE", "false")
    clear_settings_cache()
    store = LocalJsonBlobStore(tmp_path / "blob")
    set_blob_store_override(store)
    with TestClient(app) as client:
        yield client, store
    set_blob_store_override(None)
    clear_settings_cache()


def test_visitor_entry_validation_and_persistence(client_env) -> None:
    client, _ = client_env

    # Invalid ordinary email rejected
    r_bad = client.post(
        "/api/visitor/enter",
        json={"name": "Maya", "email": "not-an-email", "deviceCategory": "mobile"},
    )
    assert r_bad.status_code == 422

    # Name-only entry succeeds
    r_ok = client.post(
        "/api/visitor/enter",
        json={"name": "Maya", "deviceCategory": "mobile"},
    )
    assert r_ok.status_code == 200
    body = r_ok.json()
    assert body["flow"] == "visitor"
    assert body["visitor"]["name"] == "Maya"
    assert body["progress"]["cycleOpenedCount"] == 0

    # Spin and refresh preserve gift history
    r_spin = client.post("/api/gift/spin", json={"requestId": "spin-req-0001"})
    assert r_spin.status_code == 200
    gift_id = r_spin.json()["spin"]["giftId"]

    # Double-click with different requestId is blocked until complete
    r_dup = client.post("/api/gift/spin", json={"requestId": "spin-req-0002"})
    assert r_dup.status_code == 409

    # Replay with SAME requestId is idempotent
    r_replay = client.post("/api/gift/spin", json={"requestId": "spin-req-0001"})
    assert r_replay.status_code == 200
    assert r_replay.json()["spin"]["giftId"] == gift_id
    assert r_replay.json()["idempotentReplay"] is True

    # Refresh session sees the opened gift
    r_sess = client.get("/api/session")
    assert r_sess.status_code == 200
    assert gift_id in r_sess.json()["progress"]["cycleOpenedGifts"]

    # Complete spin allows next spin
    r_comp = client.post("/api/gift/complete", json={"requestId": "spin-req-0001"})
    assert r_comp.status_code == 200
    assert r_comp.json()["progress"]["pendingSpin"] is None


def test_minor_visitor_skips_contact_and_location_without_consent(client_env) -> None:
    client, store = client_env
    r = client.post(
        "/api/visitor/enter",
        json={
            "name": "Kid",
            "age": 10,
            "email": "kid@example.com",
            "city": "Delhi",
            "deviceCategory": "tablet",
            "minorConsentConfirmed": False,
        },
    )
    assert r.status_code == 200

    # Verify stored record stripped optional contact & location
    paths = [p for p in (store._root / "visitors").glob("*.json")]
    assert len(paths) == 1
    import json

    saved = json.loads(paths[0].read_text(encoding="utf-8"))
    assert saved["email"] is None
    assert saved["city"] is None


def test_hidden_admin_shortcut_authz_csrf_export_and_delete(client_env) -> None:
    client, store = client_env

    # Unauthenticated cannot access dashboard
    assert client.get("/api/admin/dashboard").status_code == 401
    assert client.get("/api/admin/export/csv").status_code == 401

    # Add a normal visitor with CSV formula injection payload in name
    client.post(
        "/api/visitor/enter",
        json={
            "name": "=CMD|' /C calc'!A0",
            "age": 24,
            "email": "guest@example.com",
            "city": "Hyderabad",
            "deviceCategory": "desktop",
        },
    )

    # Clear cookies so we test admin flow cleanly
    client.cookies.clear()

    # Hidden shortcut triggers challenge ONLY (never grants dashboard access!)
    r_trigger = client.post(
        "/api/visitor/enter",
        json={
            "name": "Nithin",
            "age": 100,
            "email": TEST_TRIGGER,
            "deviceCategory": "desktop",
        },
    )
    assert r_trigger.status_code == 200
    assert r_trigger.json() == {"flow": "verify"}

    # Still unauthenticated for dashboard before password verification
    assert client.get("/api/admin/dashboard").status_code == 401

    # Admin must NOT be recorded as a normal visitor
    visitor_files = list((store._root / "visitors").glob("*.json"))
    assert len(visitor_files) == 1

    # Wrong password rejected with generic message
    r_bad = client.post("/api/admin/verify", json={"password": "wrong-password"})
    assert r_bad.status_code == 401
    assert r_bad.json()["detail"] == "Verification failed."

    # Correct password grants server-side session + CSRF cookie
    r_ok = client.post("/api/admin/verify", json={"password": TEST_PASSWORD})
    assert r_ok.status_code == 200
    assert r_ok.json() == {"authenticated": True}
    csrf_token = client.cookies.get("cu_csrf")
    assert csrf_token

    # Dashboard returns the 1 real visitor
    r_dash = client.get("/api/admin/dashboard")
    assert r_dash.status_code == 200
    data = r_dash.json()
    assert data["stats"]["uniqueVisitors"] == 1
    assert data["stats"]["desktopVisitors"] == 1
    visitor_id = data["visitors"][0]["visitorId"]

    # CSV export neutralizes formula injection
    r_csv = client.get("/api/admin/export/csv")
    assert r_csv.status_code == 200
    assert "'=CMD|' /C calc'!A0" in r_csv.content.decode("utf-8-sig")

    # XLSX export returns valid workbook bytes
    r_xlsx = client.get("/api/admin/export/xlsx")
    assert r_xlsx.status_code == 200
    assert r_xlsx.content[:2] == b"PK"

    # Delete without CSRF token must fail
    r_no_csrf = client.delete(f"/api/admin/visitors/{visitor_id}")
    assert r_no_csrf.status_code == 403

    # Delete WITH CSRF token succeeds
    r_del = client.delete(
        f"/api/admin/visitors/{visitor_id}",
        headers={"X-CSRF-Token": csrf_token},
    )
    assert r_del.status_code == 200

    r_dash2 = client.get("/api/admin/dashboard")
    assert r_dash2.json()["stats"]["uniqueVisitors"] == 0

    # Logout revokes server-side session
    r_out = client.post("/api/admin/logout", headers={"X-CSRF-Token": csrf_token})
    assert r_out.status_code == 200
    assert client.get("/api/admin/dashboard").status_code == 401


def test_formula_sanitizer() -> None:
    assert sanitize_cell("=1+1") == "'=1+1"
    assert sanitize_cell("+SUM(A1)") == "'+SUM(A1)"
    assert sanitize_cell("-cmd") == "'-cmd"
    assert sanitize_cell("@import") == "'@import"
    assert sanitize_cell("Normal Name") == "Normal Name"


@pytest.mark.asyncio
async def test_retention_expiration_purges_old_record(tmp_path: Path) -> None:
    store = LocalJsonBlobStore(tmp_path / "blob")
    expired_iso = (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()
    await store.put_json(
        "visitors/expired_visitor.json",
        {
            "visitorId": "expired_visitor",
            "name": "Old",
            "entryAt": expired_iso,
            "lastActivityAt": expired_iso,
            "expiresAt": expired_iso,
            "visitCount": 1,
            "deviceCategory": "mobile",
            "totalGiftsOpened": 0,
            "selectedGiftHistory": [],
        },
        if_absent=True,
    )
    from backend.app.services.visitor_service import get_admin_dashboard_data

    dash = await get_admin_dashboard_data(store, force_rebuild=True)
    assert dash["stats"]["uniqueVisitors"] == 0
    assert await store.get_json("visitors/expired_visitor.json") is None
