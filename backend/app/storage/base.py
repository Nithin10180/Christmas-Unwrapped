"""Abstract private Blob store interface with ETag optimistic concurrency."""

from __future__ import annotations

from abc import ABC, abstractmethod
import asyncio
from dataclasses import dataclass
import secrets
from typing import Any, Callable, TypeVar

T = TypeVar("T")


class StorageError(RuntimeError):
    """Generic storage error."""


class StorageUnavailableError(StorageError):
    """Raised when persistent storage is not configured (e.g. missing Vercel Blob token)."""


class PreconditionFailedError(StorageError):
    """Raised when an ETag conditional write or create-if-absent check fails."""


@dataclass(frozen=True)
class BlobObject:
    pathname: str
    data: bytes
    etag: str
    content_type: str = "application/json"


class BlobStore(ABC):
    """Abstract private JSON blob store supporting ETag conditional writes."""

    @abstractmethod
    async def get(self, pathname: str) -> BlobObject | None:
        """Fetch a private blob bypassing edge cache. Returns None if not found."""

    @abstractmethod
    async def put_json(
        self,
        pathname: str,
        payload: dict[str, Any],
        expected_etag: str | None = None,
        *,
        if_absent: bool = False,
        fetch_etag_fallback: bool = True,
    ) -> str:
        """Write JSON payload conditionally and return the new ETag."""

    @abstractmethod
    async def delete(self, pathname: str) -> None:
        """Delete a private blob (idempotent if already absent)."""

    @abstractmethod
    async def list_paths(self, prefix: str = "") -> list[str]:
        """List all private blob pathnames matching prefix."""

    async def get_json(self, pathname: str) -> tuple[dict[str, Any], str] | None:
        import json

        obj = await self.get(pathname)
        if obj is None:
            return None
        return json.loads(obj.data.decode("utf-8")), obj.etag

    async def update_json_atomic(
        self,
        pathname: str,
        updater: Callable[[dict[str, Any] | None], tuple[dict[str, Any], T]],
        *,
        max_retries: int = 10,
        return_etag: bool = False,
    ) -> tuple[dict[str, Any], T, str]:
        """Atomically read-modify-write a JSON object using ETag preconditions.

        On concurrent write conflicts (412 / 409), reloads the latest value and retries
        with small jittered backoff so updates are never silently lost.
        """
        last_error: Exception | None = None
        for attempt in range(max_retries):
            current = await self.get_json(pathname)
            current_data = current[0] if current is not None else None
            expected_etag = current[1] if current is not None else None

            new_data, result = updater(current_data)
            try:
                if expected_etag is None:
                    new_etag = await self.put_json(
                        pathname,
                        new_data,
                        if_absent=True,
                        fetch_etag_fallback=return_etag,
                    )
                else:
                    new_etag = await self.put_json(
                        pathname,
                        new_data,
                        expected_etag=expected_etag,
                        fetch_etag_fallback=return_etag,
                    )
                return new_data, result, new_etag
            except PreconditionFailedError as exc:
                last_error = exc
                jitter = secrets.randbelow(20) / 1000.0
                backoff = min(0.25, (0.015 * (2**attempt))) + jitter
                await asyncio.sleep(backoff)

        raise PreconditionFailedError(
            f"Exceeded {max_retries} optimistic concurrency retries for {pathname}"
        ) from last_error
