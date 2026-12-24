"""Balanced CSPRNG gift selection tests across 10,000 consecutive simulated claims."""

from __future__ import annotations

import asyncio
from collections import Counter
from pathlib import Path

import pytest

from backend.app.services.gift_selector import ALL_GIFT_IDS, select_balanced_gift
from backend.app.services.visitor_service import claim_gift_atomic, register_new_visitor
from backend.app.storage.base import PreconditionFailedError
from backend.app.storage.local_store import LocalJsonBlobStore


def test_10000_claims_rolling_window_and_long_term_balance() -> None:
    total_claims = 10_000
    recent: list[str] = []
    history: list[str] = []
    counts: dict[str, int] = {gid: 0 for gid in ALL_GIFT_IDS}

    for i in range(total_claims):
        res = select_balanced_gift(recent_assignments=recent, counts=counts)
        assert res.gift_id in ALL_GIFT_IDS
        if history:
            assert res.gift_id != history[-1], f"Immediate repeat at claim {i}: {res.gift_id}"
        history.append(res.gift_id)
        recent = res.updated_recent
        counts = res.updated_counts

        if len(history) >= 5:
            win5 = history[-5:]
            assert len(set(win5)) >= 4, (
                f"Violated 4-distinct-in-5 rule at claim {i}: {win5}"
            )

    # All 10 gifts must be reachable and very fairly balanced across 10,000 claims (expected ~1,000 each)
    assert set(counts.keys()) == set(ALL_GIFT_IDS)
    for gid, cnt in counts.items():
        assert 950 <= cnt <= 1050, f"Unbalanced count for {gid}: {cnt}"

    # Verify non-deterministic / non-sequential (should not equal simple 01,02,03... loop)
    sequential_matches = sum(
        1
        for i in range(100)
        if history[i] == ALL_GIFT_IDS[i % 10]
    )
    assert sequential_matches < 40, "Selection looks suspiciously deterministic!"

    freq_check = Counter(history)
    assert sum(freq_check.values()) == total_claims


@pytest.mark.asyncio
async def test_concurrent_claims_for_same_visitor_return_only_one_gift(tmp_path: Path) -> None:
    store = LocalJsonBlobStore(tmp_path / "blob")
    vid, _, _ = await register_new_visitor(
        store,
        existing_visitor_id=None,
        name="Maya",
        age=25,
        email=None,
        city=None,
        device_category="mobile",
        minor_consent_confirmed=False,
    )

    results = await asyncio.gather(
        *[
            claim_gift_atomic(store, visitor_id=vid, request_id=f"req-same-{i:04d}")
            for i in range(5)
        ],
        return_exceptions=True,
    )
    successes = [r for r in results if isinstance(r, dict)]
    conflicts = [r for r in results if isinstance(r, PreconditionFailedError)]
    assert len(successes) >= 1
    assert len(successes) + len(conflicts) == 5
    # Every successful response must return the exact same single gift,
    # and exactly ONE request actually created the assignment.
    awarded_ids = {r["assignedGift"]["giftId"] for r in successes}
    assert len(awarded_ids) == 1
    fresh_claims = [r for r in successes if not r["idempotentReplay"]]
    assert len(fresh_claims) == 1
    assigned_gid = successes[0]["assignedGift"]["giftId"]

    # Repeated subsequent claims ALWAYS return the exact same gift (no second gift ever!)
    replay = await claim_gift_atomic(store, visitor_id=vid, request_id="req-later-9999")
    assert replay["idempotentReplay"] is True
    assert replay["assignedGift"]["giftId"] == assigned_gid


@pytest.mark.asyncio
async def test_distinct_visitors_can_receive_same_gift_eventually_not_back_to_back(tmp_path: Path) -> None:
    store = LocalJsonBlobStore(tmp_path / "blob")
    awards: list[str] = []
    for i in range(25):
        vid, _, _ = await register_new_visitor(
            store,
            existing_visitor_id=None,
            name=f"Guest {i:02d}",
            age=22,
            email=None,
            city=None,
            device_category="mobile",
            minor_consent_confirmed=False,
        )
        res = await claim_gift_atomic(store, visitor_id=vid, request_id=f"claim-guest-{i:04d}")
        gid = res["assignedGift"]["giftId"]
        if awards:
            assert gid != awards[-1]
        awards.append(gid)
        if len(awards) >= 5:
            assert len(set(awards[-5:])) >= 4
