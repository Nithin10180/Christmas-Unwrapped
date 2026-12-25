"""Comprehensive Phase 4 API tests: age 1..100 inclusive, unlimited same-name re-entry,
no recovery codes or duplicate-name blocking, idempotent per-session gift claims,
case-insensitive hidden admin trigger, legacy migration, invitations, analytics,
CSRF protection, exports (Gift Title + Session ID), and formula neutralization."""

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

    for bad_age in [0, -5, 12.5, "23.4", 101, "101", 150]:
        r = client.post("/api/visitor/enter", json={"name": "TestUser", "age": bad_age})
        assert r.status_code == 422, f"Expected 422 for age={bad_age}, got {r.status_code}"

    for bad_email in ["not-an-email", "1234567890"]:
        r_bad_email = client.post(
            "/api/visitor/enter",
            json={"name": "Nithin", "age": 100, "email": bad_email},
        )
        assert r_bad_email.status_code == 422

    r_one = client.post("/api/visitor/enter", json={"name": "BabyJoy", "age": 1})
    assert r_one.status_code == 200
    assert "recoveryCode" not in r_one.json()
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


def test_unlimited_reentry_same_name_separate_sessions_and_no_recovery_code(client_env) -> None:
    client, _ = client_env

    # 1) First entry for "Priya"
    r1 = client.post("/api/visitor/enter", json={"name": "Priya", "age": 24, "deviceCategory": "mobile"})
    assert r1.status_code == 200
    body1 = r1.json()
    assert body1["flow"] == "visitor"
    assert "recoveryCode" not in body1
    session_1 = body1["visitor"]["sessionId"]

    # Claim gift for session 1
    r_claim1 = client.post("/api/gift/claim", json={"requestId": "claim-req-0001"})
    assert r_claim1.status_code == 200
    gift_1 = r_claim1.json()["assignedGift"]
    assert gift_1["giftNumber"] in {f"{i:02d}" for i in range(1, 11)}
    assert gift_1["giftTitle"]

    # Refreshing session preserves EXACT same gift and session
    r_sess1 = client.get("/api/session")
    assert r_sess1.status_code == 200
    assert r_sess1.json()["visitor"]["sessionId"] == session_1
    assert r_sess1.json()["assignedGift"]["giftId"] == gift_1["giftId"]

    # Double-click / retry / spin alias inside SAME session returns exact same gift (never awards 2nd!)
    r_spin_again = client.post("/api/gift/spin", json={"requestId": "claim-req-0002"})
    assert r_spin_again.status_code == 200
    assert r_spin_again.json()["idempotentReplay"] is True
    assert r_spin_again.json()["assignedGift"]["giftId"] == gift_1["giftId"]

    assert client.post("/api/gift/opened", json={}).status_code == 200
    assert client.post("/api/visitor/replay").status_code == 200
    assert client.post("/api/visitor/greeting-download").status_code == 200

    # 2) Logout ("Enter Again") clears cookie without deleting history
    client.post("/api/visitor/logout")
    assert client.get("/api/session").json()["authenticated"] is False

    # 3) Same name "priya" (different case/spaces) is allowed IMMEDIATELY -> NEW session & NEW gift!
    r2 = client.post("/api/visitor/enter", json={"name": "  PRIYA  ", "age": 24, "deviceCategory": "desktop"})
    assert r2.status_code == 200
    body2 = r2.json()
    assert "recoveryCode" not in body2
    session_2 = body2["visitor"]["sessionId"]
    assert session_2 != session_1

    r_claim2 = client.post("/api/gift/claim", json={"requestId": "claim-req-0003"})
    assert r_claim2.status_code == 200
    gift_2 = r_claim2.json()["assignedGift"]
    assert gift_2["giftId"] != gift_1["giftId"]  # Balanced selector avoids immediate repeat!

    # 4) Old recovery login endpoint is removed
    r_old_login = client.post("/api/visitor/login", json={"name": "Priya", "recoveryCode": "CU-XXXX-YYYY-ZZZZ"})
    assert r_old_login.status_code in {404, 405, 410}

    # 5) Third intentional entry even with same name works too
    r3 = client.post("/api/visitor/enter", json={"name": "priya"})
    assert r3.status_code == 200
    assert r3.json()["visitor"]["sessionId"] not in {session_1, session_2}

    # 6) Edit display name updates current session without losing identity
    r_rename = client.patch("/api/visitor/display-name", json={"name": "Priya K."})
    assert r_rename.status_code == 200
    assert r_rename.json()["visitor"]["name"] == "Priya K."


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


def test_invitations_admin_analytics_exports_repeat_rows_and_csrf(client_env) -> None:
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

    r_open = client.get(f"/api/invitations/{invite_id}")
    assert r_open.status_code == 200
    assert r_open.json()["senderName"] == "Rahul"
    client.get(f"/api/invitations/{invite_id}")  # Deduped by seen cookie

    # First visitor registers & claims gift via invitation
    client.post(
        "/api/visitor/enter",
        json={"name": "=CMD|' /C calc'!A0", "city": "Kochi", "inviteId": invite_id, "deviceCategory": "desktop"},
    )
    r_claim = client.post("/api/gift/claim", json={"requestId": "invite-claim-0001", "inviteId": invite_id})
    assert r_claim.status_code == 200
    awarded_gid = r_claim.json()["assignedGift"]["giftId"]

    # Second visitor with the EXACT SAME name creates a SEPARATE row!
    client.cookies.clear()
    client.post("/api/visitor/enter", json={"name": "Alex", "city": "Bengaluru", "deviceCategory": "mobile"})
    client.post("/api/gift/claim", json={"requestId": "alex-claim-0001"})
    client.cookies.clear()
    client.post("/api/visitor/enter", json={"name": "alex", "city": "Pune", "deviceCategory": "desktop"})
    client.post("/api/gift/claim", json={"requestId": "alex-claim-0002"})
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

    # Ordinary "Nithin" with normal age registers as a normal visitor (NOT admin!)
    client.cookies.clear()
    r_ordinary_nithin = client.post("/api/visitor/enter", json={"name": "Nithin", "age": 25})
    assert r_ordinary_nithin.status_code == 200
    assert r_ordinary_nithin.json()["flow"] == "visitor"
    client.cookies.clear()

    # Wrong numeric trigger CANNOT trigger verification or access dashboard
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

    # Exactly 4 visitor files (3 claimed + 1 ordinary Nithin; admin shortcut NEVER saved!)
    assert len(list((store._root / "visitors").glob("*.json"))) == 4

    assert client.post("/api/admin/verify", json={"password": "wrong"}).status_code == 401
    r_ok = client.post("/api/admin/verify", json={"password": TEST_PASSWORD})
    assert r_ok.status_code == 200
    csrf = client.cookies.get("cu_csrf")
    assert csrf

    dash = client.get("/api/admin/dashboard").json()
    stats = dash["stats"]
    assert stats["totalEntries"] == 4
    assert stats["estimatedUniqueVisitors"] == 3  # formula, alex (x2), nithin
    assert stats["totalRepeatVisits"] == 1
    assert stats["totalGiftsReceived"] == 3
    assert stats["invitationsCreated"] == 1
    assert stats["invitationsOpened"] == 1
    assert stats["giftsClaimedViaInvites"] == 1
    assert stats["mostFrequentlyAwardedGift"]["giftTitle"]

    # Both "Alex" and "alex" appear as SEPARATE rows with distinct sessionIds and giftTitles
    alex_rows = [r for r in dash["visitors"] if r["name"].lower() == "alex"]
    assert len(alex_rows) == 2
    assert alex_rows[0]["sessionId"] != alex_rows[1]["sessionId"]
    assert all(r["giftTitle"] for r in alex_rows)

    # Gift recipients endpoint
    recips = client.get(f"/api/admin/gifts/{awarded_gid}/recipients").json()["recipients"]
    assert len(recips) == 1

    # CSV neutralizes formula injection & includes Gift Title + Session ID
    r_csv = client.get("/api/admin/export/csv")
    assert r_csv.status_code == 200
    csv_text = r_csv.content.decode("utf-8-sig")
    assert "Session ID" in csv_text and "Gift Title" in csv_text
    assert "'=CMD|' /C calc'!A0" in csv_text
    r_xlsx = client.get("/api/admin/export/xlsx")
    assert r_xlsx.status_code == 200 and r_xlsx.content[:2] == b"PK"

    # Delete requires CSRF and deletes ONLY the targeted session (doesn't touch other "alex"!)
    vid = alex_rows[0]["visitorId"]
    assert client.delete(f"/api/admin/visitors/{vid}").status_code == 403
    assert client.delete(f"/api/admin/visitors/{vid}", headers={"X-CSRF-Token": csrf}).status_code == 200
    dash_after = client.get("/api/admin/dashboard").json()
    assert dash_after["stats"]["totalEntries"] == 3
    assert len([r for r in dash_after["visitors"] if r["name"].lower() == "alex"]) == 1

    # Logout revokes session
    assert client.post("/api/admin/logout", headers={"X-CSRF-Token": csrf}).status_code == 200
    assert client.get("/api/admin/dashboard").status_code == 401


@pytest.mark.asyncio
async def test_legacy_multi_spin_record_migration_and_retention(tmp_path: Path) -> None:
    store = LocalJsonBlobStore(tmp_path / "blob")
    now_iso = datetime.now(timezone.utc).isoformat()
    future_iso = (datetime.now(timezone.utc) + timedelta(days=10)).isoformat()
    expired_iso = (datetime.now(timezone.utc) - timedelta(days=2)).isoformat()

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
    assert dash["stats"]["totalEntries"] == 1
    assert dash["stats"]["estimatedUniqueVisitors"] == 1
    row = dash["visitors"][0]
    assert row["assignedGiftId"] == "gift_07"
    assert row["assignedGiftNumber"] == "07"
    assert row["giftTitle"] == "The Golden Wishing Star"
    assert await store.get_json("visitors/expired_user.json") is None
    raw_legacy = await store.get_json("visitors/legacy_user.json")
    assert len(raw_legacy[0]["selectedGiftHistory"]) == 3


def test_formula_sanitizer() -> None:
    assert sanitize_cell("=1+1") == "'=1+1"
    assert sanitize_cell("+SUM(A1)") == "'+SUM(A1)"
    assert sanitize_cell("-cmd") == "'-cmd"
    assert sanitize_cell("@import") == "'@import"
    assert sanitize_cell("Normal Name") == "Normal Name"


def test_admin_auth_503_expired_challenge_and_429_cooldown(client_env, monkeypatch: pytest.MonkeyPatch) -> None:
    client, _ = client_env

    # 1) Missing ADMIN_PASSWORD_HASH -> 503 auth_unconfigured (does NOT burn rate limit!)
    monkeypatch.setenv("ADMIN_PASSWORD_HASH", "")
    clear_settings_cache()
    r_503 = client.post("/api/admin/verify", json={"password": "any-password-123"})
    assert r_503.status_code == 503
    assert r_503.headers.get("X-Auth-Error") == "auth_unconfigured"

    # Restore valid Argon2id hash
    monkeypatch.setenv("ADMIN_PASSWORD_HASH", hash_password(TEST_PASSWORD))
    clear_settings_cache()

    # 2) Missing/expired challenge cookie -> 401 challenge_expired (distinct from invalid password!)
    r_exp = client.post("/api/admin/verify", json={"password": TEST_PASSWORD})
    assert r_exp.status_code == 401
    assert r_exp.headers.get("X-Auth-Error") == "challenge_expired"
    assert "expired" in r_exp.json()["detail"].lower()

    # 3) Acquire valid challenge, send 5 bad passwords -> 6th returns 429 with Retry-After!
    r_trig = client.post(
        "/api/visitor/enter",
        json={"name": "Nithin", "age": 100, "email": TEST_TRIGGER, "deviceCategory": "desktop"},
    )
    assert r_trig.status_code == 200 and r_trig.json() == {"flow": "verify"}

    for _ in range(5):
        r_bad = client.post("/api/admin/verify", json={"password": "wrong-password-123"})
        assert r_bad.status_code == 401
        assert r_bad.headers.get("X-Auth-Error") == "invalid_credentials"

    r_429 = client.post("/api/admin/verify", json={"password": TEST_PASSWORD})
    assert r_429.status_code == 429
    assert r_429.headers.get("X-Auth-Error") == "rate_limited"
    assert int(r_429.headers.get("Retry-After", "0")) > 0

