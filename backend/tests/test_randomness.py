"""Automated randomness tests covering >= 1,000 complete 10-gift cycles."""

from __future__ import annotations

import asyncio
from collections import Counter
from pathlib import Path

import pytest

from backend.app.services.gift_selector import ALL_GIFT_IDS, select_next_gift
from backend.app.services.visitor_service import (
    SpinConflictError,
    complete_spin_atomic,
    enter_visitor,
    spin_gift_atomic,
)
from backend.app.storage.local_store import LocalJsonBlobStore


def test_1200_complete_cycles_no_repeat_boundary_and_bias() -> None:
    num_cycles = 1200
    first_pick_counts: Counter[str] = Counter()
    overall_counts: Counter[str] = Counter()

    current_cycle = 1
    opened_in_cycle: list[str] = []
    previous_cycle_last: str | None = None

    for _ in range(num_cycles):
        cycle_picks: list[str] = []
        for step in range(10):
            result = select_next_gift(
                current_cycle=current_cycle,
                opened_in_cycle=opened_in_cycle,
                previous_cycle_last_gift=previous_cycle_last,
            )
            assert result.gift_id in ALL_GIFT_IDS
            assert result.gift_id not in cycle_picks, "Duplicate gift in cycle!"
            if step == 0 and previous_cycle_last is not None:
                assert result.gift_id != previous_cycle_last, (
                    "First gift of new cycle matched last gift of previous cycle!"
                )
            cycle_picks.append(result.gift_id)
            overall_counts[result.gift_id] += 1
            if step == 0:
                first_pick_counts[result.gift_id] += 1
            current_cycle = result.cycle
            opened_in_cycle = result.cycle_opened_gifts
            previous_cycle_last = result.previous_cycle_last_gift
            if step < 9:
                assert not result.cycle_completed
            else:
                assert result.cycle_completed

        assert len(cycle_picks) == 10
        assert set(cycle_picks) == set(ALL_GIFT_IDS)

    # Every single gift must appear as the first selection across cycles
    assert set(first_pick_counts.keys()) == set(ALL_GIFT_IDS)

    # Every gift appears exactly num_cycles times in total
    for gid in ALL_GIFT_IDS:
        assert overall_counts[gid] == num_cycles

    # Chi-square sanity check for first-pick uniformity (expected = 120 per gift)
    # With df=9, critical value at p=0.001 is 27.88; allow generous statistical margin.
    expected = num_cycles / 10.0
    chi_sq = sum(((first_pick_counts[g] - expected) ** 2) / expected for g in ALL_GIFT_IDS)
    assert chi_sq < 32.0, f"Suspicious first-pick bias: chi_sq={chi_sq:.2f}, counts={first_pick_counts}"


@pytest.mark.asyncio
async def test_independent_visitor_histories(tmp_path: Path) -> None:
    store = LocalJsonBlobStore(tmp_path / "blob")
    v1_id, _ = await enter_visitor(
        store,
        existing_visitor_id=None,
        name="Alice",
        age=25,
        email=None,
        city="Kochi",
        device_category="mobile",
        minor_consent_confirmed=False,
    )
    v2_id, _ = await enter_visitor(
        store,
        existing_visitor_id=None,
        name="Alice",  # Same name must still be independent!
        age=25,
        email=None,
        city="Mumbai",
        device_category="desktop",
        minor_consent_confirmed=False,
    )
    assert v1_id != v2_id

    v1_seq: list[str] = []
    v2_seq: list[str] = []
    for i in range(10):
        r1 = await spin_gift_atomic(store, v1_id, f"v1-req-{i:04d}")
        v1_seq.append(r1["spin"]["giftId"])
        await complete_spin_atomic(store, v1_id, f"v1-req-{i:04d}")

        r2 = await spin_gift_atomic(store, v2_id, f"v2-req-{i:04d}")
        v2_seq.append(r2["spin"]["giftId"])
        await complete_spin_atomic(store, v2_id, f"v2-req-{i:04d}")

    assert set(v1_seq) == set(ALL_GIFT_IDS)
    assert set(v2_seq) == set(ALL_GIFT_IDS)
    assert v1_seq != v2_seq


@pytest.mark.asyncio
async def test_concurrent_spins_cannot_consume_extra_gifts(tmp_path: Path) -> None:
    store = LocalJsonBlobStore(tmp_path / "blob")
    vid, _ = await enter_visitor(
        store,
        existing_visitor_id=None,
        name="Charlie",
        age=30,
        email=None,
        city=None,
        device_category="mobile",
        minor_consent_confirmed=False,
    )

    # 1) Five concurrent spins with DIFFERENT request IDs -> exactly 1 succeeds, 4 get conflict!
    results = await asyncio.gather(
        *[spin_gift_atomic(store, vid, f"concurrent-diff-{i:04d}") for i in range(5)],
        return_exceptions=True,
    )
    successes = [r for r in results if isinstance(r, dict)]
    conflicts = [r for r in results if isinstance(r, SpinConflictError)]
    assert len(successes) == 1
    assert len(conflicts) == 4
    winning_req_id = successes[0]["spin"]["requestId"]
    winning_gift = successes[0]["spin"]["giftId"]

    # 2) Replay the SAME requestId concurrently -> all return the SAME gift without consuming extras
    replays = await asyncio.gather(
        *[spin_gift_atomic(store, vid, winning_req_id) for _ in range(4)]
    )
    for rep in replays:
        assert rep["idempotentReplay"] is True
        assert rep["spin"]["giftId"] == winning_gift
        assert rep["progress"]["totalGiftsOpened"] == 1
