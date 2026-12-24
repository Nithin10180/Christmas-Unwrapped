"""Comprehensive Phase 2 API tests: age 1..100 inclusive, case-insensitive admin trigger,
normalised name uniqueness, recovery code re-login, display name rename, one-gift rule,
legacy migration, invitations, admin sharing analytics, CSRF, exports, and zero surname leakage."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
import json
from pathlib import Path

from fastapi.testclient import TestClient
import pytest

from backend.app.config import clear_settings_cache
from backend.app.main import app
from backend.app.security.auth import hash_password
from backend.app.services.export_service import sanitize_cell
from backend.app.services.visitor_service import get_admin_dashboard_data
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
    monkeypatch.setenv("CHRISTMAS_EVENT_ID", "christmas_test_2026")
    clear_settings_cache()
    store = LocalJsonBlobStore(tmp_path / "blob")
    set_blob_store_override(store)
    with TestClient(app) as client:
        yield client, store
    set_blob_store_override(None)
    clear_settings_cache()


def test_age_validation_and_email_rules(client_env) -> None:
    client, _ = client_env

    # Reject age 0, negative, decimal, and >100
    for bad_age in [0, -5, 12.5, "23.4", 101, "101", 150]:
        r = client.post("/api/visitor/enter", json={"name": "TestUser", "age": bad_age})
        assert r.status_code == 422, f"Expected 422 for age={bad_age}, got {r.status_code}"

    # Invalid ordinary email rejected (including wrong numeric string)
    for bad_email in ["not-an-email", "1234567890"]:
        r_bad_email = client.post(
            "/api/visitor/enter",
            json={"name": "Nithin", "age": 100, "email": bad_email},
        )
        assert r_bad_email.status_code == 422

    # Age 1, Age 99 with email, Age 100 with email, Age 100 without email all accepted
    r_one = client.post("/api/visitor/enter", json={"name": "BabyJoy", "age": 1})
    assert r_one.status_code == 200
    client.cookies.clear()

    r_99 = client.post(
        "/api/visitor/enter",
        json={"name": "ElderGrace", "age": 99, "email": "grace@example.com"},
    )
    assert r_99.status_code == 200
    client.cookies.clear()

    r_100_email = client.post(
        "/api/visitor/enter",
        json={"name": "CenturyFriend", "age": 100, "email": "century@example.com"},
    )
    assert r_100_email.status_code == 200
    client.cookies.clear()

    r_100_no_email = client.post(
        "/api/visitor/enter",
        json={"name": "CenturyGuest", "age": 100},
    )
    assert r_100_no_email.status_code == 200


def test_duplicate_name_recovery_login_rename_and_single_gift(client_env) -> None:
    client, _ = client_env

    # 1) Register "Priya Sharma"
    r1 = client.post("/api/visitor/enter", json={"name": "Priya", "age": 24, "deviceCategory": "mobile"})
    assert r1.status_code == 200
    body1 = r1.json()
    assert body1["flow"] == "visitor"
    recovery_code = body1["recoveryCode"]
    visitor_id = body1["visitor"]["visitorId"]
    assert recovery_code.startswith("CU-")

    # 2) Claim single lucky gift
    r_claim = client.post("/api/gift/claim", json={"requestId": "claim-req-0001"})
    assert r_claim.status_code == 200
    first_gift = r_claim.json()["assignedGift"]
    assert first_gift["giftNumber"] in {f"{i:02d}" for i in range(1, 11)}

    # 3) Legacy /api/gift/spin alias also returns exact same gift (no second gift!)
    r_spin_again = client.post("/api/gift/spin", json={"requestId": "claim-req-0002"})
    assert r_spin_again.status_code == 200
    assert r_spin_again.json()["idempotentReplay"] is True
    assert r_spin_again.json()["assignedGift"]["giftId"] == first_gift["giftId"]

    # Mark opened & record replay + download
    assert client.post("/api/gift/opened", json={}).status_code == 200
    assert client.post("/api/visitor/replay").status_code == 200
    assert client.post("/api/visitor/greeting-download").status_code == 200

    # 4) Logout (preserves backend record!)
    client.post("/api/visitor/logout")
    assert client.get("/api/session").json()["authenticated"] is False

    # 5) Duplicate normalised name without session -> 409 neutral message (no PII leak!)
    for variant in ["priya", "PRIYA", "  Priya  "]:
        r_dup = client.post("/api/visitor/enter", json={"name": variant})
        assert r_dup.status_code == 409
        msg = r_dup.json()["detail"]
        assert "already registered" in msg.lower()
        assert first_gift["giftNumber"] not in msg

    # 6) Wrong recovery code rejected
    r_bad_login = client.post("/api/visitor/login", json={"name": "priya", "recoveryCode": "CU-XXXX-YYYY-ZZZZ"})
    assert r_bad_login.status_code == 401

    # 7) Correct recovery code restores session & exact gift
    r_login = client.post("/api/visitor/login", json={"name": "  PRIYA  ", "recoveryCode": recovery_code})
    assert r_login.status_code == 200
    assert r_login.json()["visitor"]["visitorId"] == visitor_id
    assert r_login.json()["visitor"]["reloginCount"] == 1
    assert r_login.json()["assignedGift"]["giftId"] == first_gift["giftId"]

    # 8) Edit display name preserves ID, gift & session
    r_rename = client.patch("/api/visitor/display-name", json={"name": "Priya K."})
    assert r_rename.status_code == 200
    assert r_rename.json()["visitor"]["visitorId"] == visitor_id
    assert r_rename.json()["visitor"]["name"] == "Priya K."
    assert r_rename.json()["assignedGift"]["giftId"] == first_gift["giftId"]


def test_minor_visitor_skips_contact_and_location(client_env) -> None:
    client, store = client_env
    r = client.post(
        "/api/visitor/enter",
        json={
            "name": "LittleOne",
            "age": 10,
            "email": "kid@example.com",
            "city": "Delhi",
            "deviceCategory": "tablet",
            "minorConsentConfirmed": False,
        },
    )
    assert r.status_code == 200
    files = list((store._root / "visitors").glob("*.json"))
    assert len(files) == 1
    saved = json.loads(files[0].read_text(encoding="utf-8"))
    assert saved["email"] is None
    assert saved["city"] is None


def test_invitations_admin_analytics_exports_and_csrf(client_env) -> None:
    client, store = client_env

    # Create a personalised invitation as guest
    r_inv = client.post(
        "/api/invitations",
        json={
            "senderName": "Rahul",
            "recipientName": "Ananya",
            "personalMessage": "Wishing you a calm, joyful Christmas.",
        },
    )
    assert r_inv.status_code == 200
    invite_id = r_inv.json()["inviteId"]
    assert r_inv.json()["sharePath"] == f"/s/{invite_id}"

    # Opening invitation returns safe display data (once-per-cookie open counter)
    r_open = client.get(f"/api/invitations/{invite_id}")
    assert r_open.status_code == 200
    assert r_open.json()["senderName"] == "Rahul"
    assert r_open.json()["recipientName"] == "Ananya"
    # Second GET with cookie should NOT double count
    client.get(f"/api/invitations/{invite_id}")

    # Recipient registers & claims gift via invitation
    client.post(
        "/api/visitor/enter",
        json={"name": "=CMD|' /C calc'!A0", "city": "Kochi", "inviteId": invite_id, "deviceCategory": "desktop"},
    )
    r_claim = client.post("/api/gift/claim", json={"requestId": "invite-claim-0001", "inviteId": invite_id})
    assert r_claim.status_code == 200
    awarded_gid = r_claim.json()["assignedGift"]["giftId"]

    client.cookies.clear()

    # Unauthenticated admin blocked
    assert client.get("/api/admin/dashboard").status_code == 401
    assert client.get(f"/api/admin/gifts/{awarded_gid}/recipients").status_code == 401

    # Owner trigger matches Nithin, nithin, NITHIN with leading/trailing spaces & never logs visitor
    for variant in ["Nithin", "nithin", "NITHIN", "  nithin  "]:
        r_trig = client.post(
            "/api/visitor/enter",
            json={"name": variant, "age": 100, "email": f"  {TEST_TRIGGER}  ", "deviceCategory": "desktop"},
        )
        assert r_trig.status_code == 200
        assert r_trig.json() == {"flow": "verify"}

    # Wrong numeric trigger CANNOT trigger verification or access dashboard
    client.cookies.clear()
    r_wrong_trig = client.post(
        "/api/visitor/enter",
        json={"name": "Nithin", "age": 100, "email": "0000000000", "deviceCategory": "desktop"},
    )
    assert r_wrong_trig.status_code == 422
    assert client.get("/api/admin/dashboard").status_code == 401

    # Re-trigger properly for password verification step
    r_trig_ok = client.post(
        "/api/visitor/enter",
        json={"name": "  nithin ", "age": 100, "email": TEST_TRIGGER, "deviceCategory": "desktop"},
    )
    assert r_trig_ok.status_code == 200
    assert r_trig_ok.json() == {"flow": "verify"}

    # Admin NOT recorded as visitor
    assert len(list((store._root / "visitors").glob("*.json"))) == 1

    # Verify password
    assert client.post("/api/admin/verify", json={"password": "wrong"}).status_code == 401
    r_ok = client.post("/api/admin/verify", json={"password": TEST_PASSWORD})
    assert r_ok.status_code == 200
    csrf = client.cookies.get("cu_csrf")
    assert csrf

    # Dashboard includes sharing analytics, gift distribution, and required visitor fields
    dash = client.get("/api/admin/dashboard").json()
    stats = dash["stats"]
    assert stats["invitationsCreated"] == 1
    assert stats["invitationsOpened"] == 1
    assert stats["giftsClaimedViaInvites"] == 1
    assert stats["claimedVisitors"] == 1
    assert "returningVisitors" in stats
    assert stats["mostFrequentlyAwardedGift"]["giftId"] == awarded_gid
    row = dash["visitors"][0]
    for field in ("name", "age", "email", "city", "assignedGiftNumber", "entryDateIst", "entryTimeIst", "giftOpened"):
        assert field in row

    # Gift recipients endpoint returns permitted recipient rows
    recips = client.get(f"/api/admin/gifts/{awarded_gid}/recipients").json()["recipients"]
    assert len(recips) == 1
    assert recips[0]["assignedGiftId"] == awarded_gid

    # CSV neutralizes formula injection & XLSX returns valid workbook
    r_csv = client.get("/api/admin/export/csv")
    assert r_csv.status_code == 200
    assert "'=CMD|' /C calc'!A0" in r_csv.content.decode("utf-8-sig")
    r_xlsx = client.get("/api/admin/export/xlsx")
    assert r_xlsx.status_code == 200 and r_xlsx.content[:2] == b"PK"

    # Delete requires CSRF
    vid = dash["visitors"][0]["visitorId"]
    assert client.delete(f"/api/admin/visitors/{vid}").status_code == 403
    assert client.delete(f"/api/admin/visitors/{vid}", headers={"X-CSRF-Token": csrf}).status_code == 200
    assert client.get("/api/admin/dashboard").json()["stats"]["uniqueVisitors"] == 0

    # Logout revokes session
    assert client.post("/api/admin/logout", headers={"X-CSRF-Token": csrf}).status_code == 200
    assert client.get("/api/admin/dashboard").status_code == 401


@pytest.mark.asyncio
async def test_legacy_multi_spin_record_migration_and_retention(tmp_path: Path) -> None:
    store = LocalJsonBlobStore(tmp_path / "blob")
    now_iso = datetime.now(timezone.utc).isoformat()
    future_iso = (datetime.now(timezone.utc) + timedelta(days=10)).isoformat()
    expired_iso = (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()

    # Legacy visitor with 3 historical gifts -> MUST preserve FIRST gift without deleting history
    await store.put_json(
        "visitors/legacy_user.json",
        {
            "visitorId": "legacy_user",
            "name": "LegacyGuest",
            "entryAt": now_iso,
            "lastActivityAt": now_iso,
            "expiresAt": future_iso,
            "visitCount": 2,
            "deviceCategory": "mobile",
            "selectedGiftHistory": [
                {"giftId": "gift_07", "cycle": 1, "selectedAt": now_iso},
                {"giftId": "gift_02", "cycle": 1, "selectedAt": now_iso},
                {"giftId": "gift_09", "cycle": 1, "selectedAt": now_iso},
            ],
        },
        if_absent=True,
    )

    # Expired visitor -> MUST purge on refresh
    await store.put_json(
        "visitors/expired_user.json",
        {
            "visitorId": "expired_user",
            "name": "Expired",
            "entryAt": expired_iso,
            "lastActivityAt": expired_iso,
            "expiresAt": expired_iso,
            "visitCount": 1,
            "deviceCategory": "desktop",
        },
        if_absent=True,
    )

    dash = await get_admin_dashboard_data(store, force_rebuild=True)
    assert dash["stats"]["uniqueVisitors"] == 1
    row = dash["visitors"][0]
    assert row["assignedGiftId"] == "gift_07"
    assert row["assignedGiftNumber"] == "07"
    assert await store.get_json("visitors/expired_user.json") is None
    # Verify legacy historical array was NOT silently deleted
    raw_legacy = await store.get_json("visitors/legacy_user.json")
    assert len(raw_legacy[0]["selectedGiftHistory"]) == 3


def test_formula_sanitizer() -> None:
    assert sanitize_cell("=1+1") == "'=1+1"
    assert sanitize_cell("+SUM(A1)") == "'+SUM(A1)"
    assert sanitize_cell("-cmd") == "'-cmd"
    assert sanitize_cell("@import") == "'@import"
    assert sanitize_cell("Normal Name") == "Normal Name"
