"""Formula-injection-safe CSV and XLSX exports for the private admin dashboard."""

from __future__ import annotations

import csv
import io
from typing import Any

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill

_DANGEROUS_PREFIXES = ("=", "+", "-", "@", "\t", "\r", "\n")

EXPORT_HEADERS = [
    "Session ID",
    "Name",
    "Age",
    "Email",
    "City",
    "Device",
    "Entry Date (IST)",
    "Entry Time (IST)",
    "Assigned Gift No.",
    "Gift Title",
    "Claim Status",
    "Open Status",
    "Last Visit (IST)",
]


def sanitize_cell(value: Any) -> str:
    """Neutralize spreadsheet formula injection payloads."""
    if value is None:
        return ""
    text = str(value)
    if text and (text[0] in _DANGEROUS_PREFIXES or text.lstrip()[:1] in {"=", "+", "-", "@"}):
        return f"'{text}"
    return text


def _row_to_values(row: dict[str, Any]) -> list[str]:
    last_visit = (
        f"{row.get('lastActivityDateIst', '—')} {row.get('lastActivityTimeIst', '')}".strip()
    )
    return [
        sanitize_cell(row.get("sessionId") or row.get("visitorId", "")),
        sanitize_cell(row.get("name", "")),
        "" if row.get("age") is None else str(row.get("age")),
        sanitize_cell(row.get("email") or ""),
        sanitize_cell(row.get("city") or ""),
        sanitize_cell(row.get("deviceCategory") or "unknown"),
        sanitize_cell(row.get("entryDateIst") or ""),
        sanitize_cell(row.get("entryTimeIst") or ""),
        sanitize_cell(row.get("assignedGiftNumber") or "—"),
        sanitize_cell(row.get("giftTitle") or "—"),
        sanitize_cell(row.get("claimStatus") or "unclaimed"),
        sanitize_cell("opened" if row.get("giftOpened") else "closed"),
        sanitize_cell(last_visit),
    ]


def build_csv_bytes(rows: list[dict[str, Any]]) -> bytes:
    buf = io.StringIO()
    writer = csv.writer(buf, quoting=csv.QUOTE_MINIMAL)
    writer.writerow(EXPORT_HEADERS)
    for row in rows:
        writer.writerow(_row_to_values(row))
    return ("\ufeff" + buf.getvalue()).encode("utf-8")


def build_xlsx_bytes(rows: list[dict[str, Any]]) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.title = "Christmas Unwrapped Visitors"

    header_fill = PatternFill(start_color="050A12", end_color="050A12", fill_type="solid")
    header_font = Font(color="E8D3AA", bold=True)

    ws.append(EXPORT_HEADERS)
    for col_idx in range(1, len(EXPORT_HEADERS) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font

    for row in rows:
        ws.append(_row_to_values(row))

    for col_idx, header in enumerate(EXPORT_HEADERS, start=1):
        max_len = len(header)
        for r_idx in range(2, len(rows) + 2):
            val = ws.cell(row=r_idx, column=col_idx).value
            if val is not None:
                max_len = max(max_len, min(48, len(str(val))))
        ws.column_dimensions[ws.cell(row=1, column=col_idx).column_letter].width = max_len + 3

    out = io.BytesIO()
    wb.save(out)
    return out.getvalue()
