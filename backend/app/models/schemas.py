"""Pydantic schemas for strict validation without logging private payloads."""

from __future__ import annotations

import re
from typing import Literal

from pydantic import BaseModel, Field, field_validator

EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,63}$")
DEVICE_CATEGORIES = Literal["mobile", "tablet", "desktop", "unknown"]


class VisitorEnterRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    age: int | str | None = None
    email: str | None = Field(default=None, max_length=160)
    city: str | None = Field(default=None, max_length=80)
    deviceCategory: DEVICE_CATEGORIES = "unknown"
    minorConsentConfirmed: bool = False

    @field_validator("name")
    @classmethod
    def sanitize_name(cls, v: str) -> str:
        cleaned = " ".join(v.strip().split())
        if not cleaned:
            raise ValueError("Please enter your name.")
        # Strip ASCII control characters
        cleaned = "".join(ch for ch in cleaned if ord(ch) >= 32 and ord(ch) != 127)
        if not cleaned:
            raise ValueError("Please enter a valid name.")
        return cleaned

    @field_validator("age", mode="before")
    @classmethod
    def parse_optional_age(cls, v: object) -> int | None:
        if v is None or v == "":
            return None
        if isinstance(v, bool):
            raise ValueError("Please enter a valid age.")
        if isinstance(v, str):
            stripped = v.strip()
            if not stripped:
                return None
            if not stripped.isdigit():
                raise ValueError("Please enter a valid whole number for age.")
            num = int(stripped)
        elif isinstance(v, int):
            num = v
        else:
            raise ValueError("Please enter a valid age.")
        if num < 1 or num > 120:
            raise ValueError("Please enter an age between 1 and 120.")
        return num

    @field_validator("email", mode="before")
    @classmethod
    def clean_email(cls, v: object) -> str | None:
        if v is None:
            return None
        if not isinstance(v, str):
            raise ValueError("Please enter a valid email address.")
        cleaned = v.strip()
        return cleaned or None

    @field_validator("city", mode="before")
    @classmethod
    def clean_city(cls, v: object) -> str | None:
        if v is None:
            return None
        if not isinstance(v, str):
            raise ValueError("Please enter a valid city name.")
        cleaned = " ".join(v.strip().split())
        cleaned = "".join(ch for ch in cleaned if ord(ch) >= 32 and ord(ch) != 127)
        return cleaned or None


def is_valid_email(value: str) -> bool:
    return bool(EMAIL_REGEX.match(value))


class SpinRequest(BaseModel):
    requestId: str = Field(..., min_length=8, max_length=64)


class CompleteSpinRequest(BaseModel):
    requestId: str | None = Field(default=None, max_length=64)


class AdminVerifyRequest(BaseModel):
    password: str = Field(..., min_length=1, max_length=256)
    otp: str | None = Field(default=None, max_length=16)


class ReverseCityRequest(BaseModel):
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
