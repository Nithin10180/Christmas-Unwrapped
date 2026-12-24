"""Balanced CSPRNG random gift selection enforcing short-term variety & long-term fairness.

Rules enforced across consecutive new successful claims:
1. Exactly ten gifts: gift_01..gift_10 (numbers "01".."10").
2. Never repeat the immediately previous gift.
3. Every rolling 5-claim window contains at least 4 distinct gift numbers
   (maintained inductively by requiring len(set(window_k)) >= k - 1 for k in {4, 5}).
4. Gentle inverse-frequency & recency weighting favors less frequently awarded
   and less recently seen gifts while remaining unpredictable via Python's secrets module.
"""

from __future__ import annotations

from dataclasses import dataclass
import secrets

ALL_GIFT_IDS: tuple[str, ...] = tuple(f"gift_{i:02d}" for i in range(1, 11))
GIFT_SLOT_INDEX: dict[str, int] = {gid: idx for idx, gid in enumerate(ALL_GIFT_IDS)}
GIFT_NUMBER_MAP: dict[str, str] = {gid: f"{idx + 1:02d}" for idx, gid in enumerate(ALL_GIFT_IDS)}
TOTAL_GIFTS = len(ALL_GIFT_IDS)


@dataclass(frozen=True)
class BalancedSelectionResult:
    gift_id: str
    gift_number: str
    slot_index: int
    updated_recent: list[str]
    updated_counts: dict[str, int]


def gift_id_to_number(gift_id: str) -> str:
    return GIFT_NUMBER_MAP.get(gift_id, "01")


def get_eligible_gifts(recent_assignments: list[str]) -> list[str]:
    """Return all gift IDs eligible without violating the 4-distinct-in-5 rule."""
    valid_set = set(ALL_GIFT_IDS)
    last_four = [g for g in recent_assignments if g in valid_set][-4:]
    immediately_prev = last_four[-1] if last_four else None

    eligible: list[str] = []
    for candidate in ALL_GIFT_IDS:
        if candidate == immediately_prev:
            continue
        # Check trailing 5-window invariant (and 4-window invariant so step 5 can always satisfy >= 4 distinct)
        win5 = [*last_four, candidate]
        if len(win5) >= 5 and len(set(win5[-5:])) < 4:
            continue
        if len(win5) >= 4 and len(set(win5[-4:])) < 3:
            continue
        eligible.append(candidate)

    # Defensive fallback (mathematically unreachable with 10 gifts)
    if not eligible:
        eligible = [g for g in ALL_GIFT_IDS if g != immediately_prev] or list(ALL_GIFT_IDS)
    return eligible


def select_balanced_gift(
    *,
    recent_assignments: list[str],
    counts: dict[str, int],
) -> BalancedSelectionResult:
    """Select one gift randomly from eligible candidates with gentle balance weighting."""
    normalized_counts: dict[str, int] = {gid: max(0, int(counts.get(gid, 0))) for gid in ALL_GIFT_IDS}
    last_four = [g for g in recent_assignments if g in GIFT_SLOT_INDEX][-4:]
    eligible = get_eligible_gifts(last_four)

    max_count = max(normalized_counts[g] for g in eligible)
    # Weight gently towards lower global frequency and gifts outside the last 4 claims
    recent_set = set(last_four)
    weights: list[int] = []
    for gid in eligible:
        freq_factor = (max_count - normalized_counts[gid] + 1) ** 2
        recency_factor = 2 if gid not in recent_set else 1
        weights.append(freq_factor * recency_factor)

    total_weight = sum(weights)
    roll = secrets.randbelow(total_weight)
    cumulative = 0
    chosen = eligible[-1]
    for gid, w in zip(eligible, weights):
        cumulative += w
        if roll < cumulative:
            chosen = gid
            break

    updated_recent = [*last_four, chosen][-4:]
    updated_counts = dict(normalized_counts)
    updated_counts[chosen] = updated_counts.get(chosen, 0) + 1

    return BalancedSelectionResult(
        gift_id=chosen,
        gift_number=gift_id_to_number(chosen),
        slot_index=GIFT_SLOT_INDEX[chosen],
        updated_recent=updated_recent,
        updated_counts=updated_counts,
    )
