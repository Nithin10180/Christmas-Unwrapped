"""Local atomic JSON blob store with real SHA-256 ETags (dev & tests only)."""

from __future__ import annotations

import asyncio
import hashlib
import json
import os
from pathlib import Path
import threading
import time
import uuid
from typing import Any

from backend.app.storage.base import (
    BlobObject,
    BlobStore,
    PreconditionFailedError,
    StorageError,
)


def _compute_etag(data: bytes) -> str:
    return f'"{hashlib.sha256(data).hexdigest()}"'


class LocalJsonBlobStore(BlobStore):
    """Thread-safe and coroutine-safe local blob store enforcing ETag preconditions."""

    def __init__(self, root_dir: Path) -> None:
        self._root = root_dir.resolve()
        self._root.mkdir(parents=True, exist_ok=True)
        self._guard = threading.Lock()
        self._locks: dict[str, threading.Lock] = {}

    def _normalize_path(self, pathname: str) -> tuple[str, Path]:
        clean = pathname.strip().lstrip("/").replace("\\", "/")
        if not clean or ".." in clean.split("/"):
            raise StorageError("Invalid blob pathname")
        target = (self._root / clean).resolve()
        try:
            target.relative_to(self._root)
        except ValueError as exc:
            raise StorageError("Blob path escapes storage root") from exc
        return clean, target

    def _get_lock(self, key: str) -> threading.Lock:
        with self._guard:
            lock = self._locks.get(key)
            if lock is None:
                lock = threading.Lock()
                self._locks[key] = lock
            return lock

    async def get(self, pathname: str) -> BlobObject | None:
        clean, target = self._normalize_path(pathname)
        lock = self._get_lock(clean)

        def _read() -> BlobObject | None:
            with lock:
                if not target.is_file():
                    return None
                raw = target.read_bytes()
                return BlobObject(
                    pathname=clean,
                    data=raw,
                    etag=_compute_etag(raw),
                    content_type="application/json",
                )

        return await asyncio.to_thread(_read)

    async def put_json(
        self,
        pathname: str,
        payload: dict[str, Any],
        expected_etag: str | None = None,
        *,
        if_absent: bool = False,
        fetch_etag_fallback: bool = True,
    ) -> str:
        _ = fetch_etag_fallback
        clean, target = self._normalize_path(pathname)
        encoded = json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
        new_etag = _compute_etag(encoded)
        lock = self._get_lock(clean)

        def _write() -> str:
            with lock:
                target.parent.mkdir(parents=True, exist_ok=True)
                exists = target.is_file()
                if if_absent and exists:
                    raise PreconditionFailedError(f"Blob already exists: {clean}")
                if expected_etag is not None:
                    if not exists:
                        raise PreconditionFailedError(f"Blob missing for ETag check: {clean}")
                    current_etag = _compute_etag(target.read_bytes())
                    if current_etag != expected_etag:
                        raise PreconditionFailedError(
                            f"ETag mismatch for {clean}: expected {expected_etag}, got {current_etag}"
                        )
                tmp_path = target.parent / f".{target.name}.{uuid.uuid4().hex}.tmp"
                try:
                    tmp_path.write_bytes(encoded)
                    for attempt in range(8):
                        try:
                            os.replace(tmp_path, target)
                            break
                        except PermissionError:
                            if attempt == 7:
                                raise
                            time.sleep(0.01 * (attempt + 1))
                finally:
                    if tmp_path.exists():
                        tmp_path.unlink(missing_ok=True)
                return new_etag

        return await asyncio.to_thread(_write)

    async def delete(self, pathname: str) -> None:
        clean, target = self._normalize_path(pathname)
        lock = self._get_lock(clean)

        def _del() -> None:
            with lock:
                if target.is_file():
                    target.unlink(missing_ok=True)

        await asyncio.to_thread(_del)

    async def list_paths(self, prefix: str = "") -> list[str]:
        clean_prefix = prefix.strip().lstrip("/").replace("\\", "/")

        def _list() -> list[str]:
            results: list[str] = []
            if not self._root.exists():
                return results
            for path in self._root.rglob("*"):
                if not path.is_file() or path.name.endswith(".tmp"):
                    continue
                rel = path.relative_to(self._root).as_posix()
                if not clean_prefix or rel.startswith(clean_prefix):
                    results.append(rel)
            results.sort()
            return results

        return await asyncio.to_thread(_list)
