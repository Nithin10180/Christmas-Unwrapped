"""Pydantic schemas for strict validation without logging private payloads."""

from __future__ import annotations

import re
from typing import Literal

from pydantic import BaseModel, Field, field_validator

EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,63}$")
DEVICE_CATEGORIES = Literal["mobile", "tablet", "desktop", "unknown"]


def _clean_text(value: str) -> str:
    cleaned = " ".join(value.strip().split())
    return "".join(ch for ch in cleaned if ord(ch) >= 32 and ord(ch) != 127)


def _parse_age_token(v: object) -> int | None:
    if v is None or v == "":
        return None
    if isinstance(v, bool):
        raise ValueError("Please enter a valid whole number for age.")
    if isinstance(v, float):
        raise ValueError("Please enter a whole number for age.")
    if isinstance(v, str):
        stripped = v.strip()
        if not stripped:
            return None
        if not stripped.isdigit():
            raise ValueError("Please enter a valid whole number for age (1–99).")
        return int(stripped)
    if isinstance(v, int):
        return v
    raise ValueError("Please enter a valid whole number for age (1–99).")


class VisitorEnterRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    age: int | str | None = None
    email: str | None = Field(default=None, max_length=160)
    city: str | None = Field(default=None, max_length=80)
    deviceCategory: DEVICE_CATEGORIES = "unknown"
    minorConsentConfirmed: bool = False
    inviteId: str | None = Field(default=None, max_length=32)

    @field_validator("name")
    @classmethod
    def sanitize_name(cls, v: str) -> str:
        cleaned = _clean_text(v)
        if not cleaned:
            raise ValueError("Please enter your name.")
        return cleaned

    @field_validator("age", mode="before")
    @classmethod
    def parse_optional_age(cls, v: object) -> int | None:
        # Note: range 1..99 for ordinary visitors is enforced in the route
        # AFTER checking the private owner entry combination (which reserves 100).
        parsed = _parse_age_token(v)
        if parsed is not None and (parsed < 1 or parsed > 120):
            raise ValueError("Please enter a valid age between 1 and 99.")
        return parsed

    @field_validator("email", mode="before")
    @classmethod
    def clean_email(cls, v: object) -> str | None:
        if v is None:
            return None
        if not isinstance(v, str):
            raise ValueError("Please enter a valid email address.")
        return v.strip() or None

    @field_validator("city", mode="before")
    @classmethod
    def clean_city(cls, v: object) -> str | None:
        if v is None:
            return None
        if not isinstance(v, str):
            raise ValueError("Please enter a valid city name.")
        return _clean_text(v) or None

    @field_validator("inviteId", mode="before")
    @classmethod
    def clean_invite_id(cls, v: object) -> str | None:
        if v is None:
            return None
        if not isinstance(v, str):
            return None
        cleaned = v.strip()
        if not cleaned or not re.match(r"^[A-Za-z0-9_\-]{6,32}$", cleaned):
            return None
        return cleaned


def is_valid_email(value: str) -> bool:
    return bool(EMAIL_REGEX.match(value))


def is_valid_ordinary_age(age: int | None) -> bool:
    return age is None or (1 <= age <= 99)


class VisitorLoginRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    recoveryCode: str = Field(..., min_length=6, max_length=40)

    @field_validator("name")
    @classmethod
    def sanitize_name(cls, v: str) -> str:
        cleaned = _clean_text(v)
        if not cleaned:
            raise ValueError("Please enter your display name.")
        return cleaned


class UpdateDisplayNameRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)

    @field_validator("name")
    @classmethod
    def sanitize_name(cls, v: str) -> str:
        cleaned = _clean_text(v)
        if not cleaned:
            raise ValueError("Please enter a display name.")
        return cleaned


class ClaimGiftRequest(BaseModel):
    requestId: str = Field(..., min_length=8, max_length=64)
    inviteId: str | None = Field(default=None, max_length=32)


class MarkOpenedRequest(BaseModel):
    requestId: str | None = Field(default=None, max_length=64)


class CreateInvitationRequest(BaseModel):
    senderName: str = Field(..., min_length=1, max_length=80)
    recipientName: str | None = Field(default=None, max_length=80)
    personalMessage: str | None = Field(default=None, max_length=300)

    @field_validator("senderName")
    @classmethod
    def clean_sender(cls, v: str) -> str:
        cleaned = _clean_text(v)
        if not cleaned:
            raise ValueError("Please enter your name.")
        return cleaned

    @field_validator("recipientName", mode="before")
    @classmethod
    def clean_recipient(cls, v: object) -> str | None:
        if v is None:
            return None
        if not isinstance(v, str):
            return None
        return _clean_text(v) or None

    @field_validator("personalMessage", mode="before")
    @classmethod
    def clean_message(cls, v: object) -> str | None:
        if v is None:
            return None
        if not isinstance(v, str):
            return None
        stripped = "".join(ch for ch in v.strip() if ord(ch) >= 32 or ch == "\n")
        return stripped[:300] or None


class AdminVerifyRequest(BaseModel):
    password: str = Field(..., min_length=1, max_length=256)
    otp: str | None = Field(default=None, max_length=16)


class ReverseCityRequest(BaseModel):
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
