"""Strict random gift selection without replacement using Python's secrets module."""

from __future__ import annotations

from dataclasses import dataclass
import secrets

ALL_GIFT_IDS: tuple[str, ...] = tuple(f"gift_{i:02d}" for i in range(1, 11))
GIFT_SLOT_INDEX: dict[str, int] = {gid: idx for idx, gid in enumerate(ALL_GIFT_IDS)}
TOTAL_GIFTS = len(ALL_GIFT_IDS)


@dataclass(frozen=True)
class SelectionResult:
    gift_id: str
    slot_index: int
    cycle: int
    cycle_opened_gifts: list[str]
    cycle_completed: bool
    previous_cycle_last_gift: str | None


def select_next_gift(
    *,
    current_cycle: int,
    opened_in_cycle: list[str],
    previous_cycle_last_gift: str | None,
) -> SelectionResult:
    """Select an unopened gift uniformly at random without replacement.

    Rules enforced:
    1. Only valid gift_01..gift_10 IDs are considered.
    2. Previously opened gifts in the current cycle are strictly excluded.
    3. Every remaining unopened gift has equal probability via secrets.choice.
    4. When all 10 gifts have been opened, starts cycle + 1 with a fresh pool
       excluding the last gift of the previous cycle from being selected first.
    """
    valid_set = set(ALL_GIFT_IDS)
    deduped_opened: list[str] = []
    seen: set[str] = set()
    for gid in opened_in_cycle:
        if gid in valid_set and gid not in seen:
            deduped_opened.append(gid)
            seen.add(gid)

    cycle = max(1, int(current_cycle))
    remaining = [gid for gid in ALL_GIFT_IDS if gid not in seen]

    if not remaining:
        cycle += 1
        deduped_opened = []
        seen = set()
        if previous_cycle_last_gift in valid_set:
            remaining = [gid for gid in ALL_GIFT_IDS if gid != previous_cycle_last_gift]
        else:
            remaining = list(ALL_GIFT_IDS)
    elif not deduped_opened and previous_cycle_last_gift in valid_set:
        # Guard against edge cases where a new cycle starts with empty opened list.
        filtered = [gid for gid in remaining if gid != previous_cycle_last_gift]
        if filtered:
            remaining = filtered

    chosen = secrets.choice(remaining)
    new_opened = [*deduped_opened, chosen]
    cycle_completed = len(new_opened) == TOTAL_GIFTS
    new_prev_last = chosen if cycle_completed else previous_cycle_last_gift

    return SelectionResult(
        gift_id=chosen,
        slot_index=GIFT_SLOT_INDEX[chosen],
        cycle=cycle,
        cycle_opened_gifts=new_opened,
        cycle_completed=cycle_completed,
        previous_cycle_last_gift=new_prev_last,
    )
