"""Private Vercel Blob REST client with ETag conditional writes (no SDK lock-in)."""

from __future__ import annotations

import asyncio
import json
import logging
import time
from typing import Any
from urllib.parse import quote

import httpx

from backend.app.storage.base import (
    BlobObject,
    BlobStore,
    PreconditionFailedError,
    StorageError,
    StorageUnavailableError,
)

logger = logging.getLogger(__name__)

VERCEL_BLOB_API_BASE = "https://vercel.com/api/blob"
VERCEL_BLOB_API_VERSION = "11"


class VercelBlobStore(BlobStore):
    """Stores private JSON objects inside a private Vercel Blob store.

    All reads bypass the CDN edge cache (?cache=0) before ETag-checked writes so
    concurrent requests cannot corrupt visitor gift history.
    Uses a per-event-loop keep-alive httpx.AsyncClient to avoid repeated TLS
    handshakes on serverless cold/cross-region calls.
    """

    def __init__(
        self,
        *,
        token: str,
        private_base_url: str,
        timeout_seconds: float = 8.0,
        client: httpx.AsyncClient | None = None,
    ) -> None:
        if not token:
            raise StorageUnavailableError("BLOB_READ_WRITE_TOKEN is not configured")
        if not private_base_url:
            raise StorageUnavailableError(
                "BLOB_STORE_ID or BLOB_PRIVATE_BASE_URL is required for private Vercel Blob reads"
            )
        self._token = token
        self._private_base_url = private_base_url.rstrip("/")
        self._timeout = timeout_seconds
        self._external_client = client
        self._pooled_client: httpx.AsyncClient | None = None
        self._pooled_loop_id: int | None = None

    def _auth_headers(self) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {self._token}",
            "x-api-version": VERCEL_BLOB_API_VERSION,
        }

    @staticmethod
    def _clean_pathname(pathname: str) -> str:
        clean = pathname.strip().lstrip("/").replace("\\", "/")
        if not clean or ".." in clean.split("/"):
            raise StorageError("Invalid blob pathname")
        return clean

    def _blob_url(self, pathname: str) -> str:
        encoded = quote(self._clean_pathname(pathname), safe="/")
        return f"{self._private_base_url}/{encoded}"

    def _get_pooled_client(self) -> httpx.AsyncClient:
        loop = asyncio.get_running_loop()
        loop_id = id(loop)
        if (
            self._pooled_client is None
            or self._pooled_client.is_closed
            or self._pooled_loop_id != loop_id
        ):
            self._pooled_client = httpx.AsyncClient(
                timeout=httpx.Timeout(self._timeout, connect=5.0),
                limits=httpx.Limits(max_connections=10, max_keepalive_connections=6),
            )
            self._pooled_loop_id = loop_id
        return self._pooled_client

    async def _request(self, method: str, url: str, *, op: str = "blob", **kwargs: Any) -> httpx.Response:
        client = self._external_client if self._external_client is not None else self._get_pooled_client()
        t0 = time.perf_counter()
        try:
            res = await client.request(method, url, **kwargs)
            elapsed_ms = (time.perf_counter() - t0) * 1000
            if elapsed_ms > 1500 or res.status_code >= 400:
                # Log safe operational telemetry only (never tokens or visitor PII)
                logger.info("blob_%s status=%d ms=%.0f", op, res.status_code, elapsed_ms)
            return res
        except httpx.TimeoutException:
            elapsed_ms = (time.perf_counter() - t0) * 1000
            logger.warning("blob_%s timeout ms=%.0f", op, elapsed_ms)
            raise
        except httpx.HTTPError as exc:
            elapsed_ms = (time.perf_counter() - t0) * 1000
            logger.warning("blob_%s error=%s ms=%.0f", op, type(exc).__name__, elapsed_ms)
            raise StorageError("Unable to reach storage service right now.") from exc

    async def get(self, pathname: str) -> BlobObject | None:
        clean = self._clean_pathname(pathname)
        url = f"{self._blob_url(clean)}?cache=0"
        headers = {
            "Authorization": f"Bearer {self._token}",
            "Cache-Control": "no-cache",
            # Prevent edge gzip/brotli compression from converting the strong ETag into W/"..."
            # (RFC 9110 strong comparison rejects weak ETags with 412 on x-if-match PUTs).
            "Accept-Encoding": "identity",
        }
        res = await self._request("GET", url, op="get", headers=headers)
        if res.status_code == 404:
            return None
        if res.status_code >= 400:
            raise StorageError(f"Vercel Blob GET failed ({res.status_code})")
        etag = res.headers.get("etag") or res.headers.get("ETag") or ""
        if not etag or etag.startswith("W/"):
            logger.info(
                "blob_get non_strong_etag empty=%s weak=%s enc=%s bytes=%d",
                not bool(etag),
                etag.startswith("W/"),
                res.headers.get("content-encoding", "none"),
                len(res.content),
            )
            head_etag = await self._head_etag(clean)
            if head_etag and not head_etag.startswith("W/"):
                etag = head_etag
        return BlobObject(
            pathname=clean,
            data=res.content,
            etag=etag,
            content_type=res.headers.get("content-type", "application/json"),
        )

    async def _head_etag(self, pathname: str) -> str:
        url = f"{self._blob_url(pathname)}?cache=0"
        headers = {
            "Authorization": f"Bearer {self._token}",
            "Cache-Control": "no-cache",
            "Accept-Encoding": "identity",
        }
        res = await self._request("HEAD", url, op="head", headers=headers)
        if res.status_code >= 400:
            return ""
        return res.headers.get("etag") or res.headers.get("ETag") or ""

    async def put_json(
        self,
        pathname: str,
        payload: dict[str, Any],
        expected_etag: str | None = None,
        *,
        if_absent: bool = False,
        fetch_etag_fallback: bool = True,
    ) -> str:
        clean = self._clean_pathname(pathname)
        body = json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
        headers = {
            **self._auth_headers(),
            "x-content-type": "application/json",
            "x-add-random-suffix": "0",
            "x-vercel-blob-access": "private",
            "x-cache-control-max-age": "0",
        }
        if expected_etag is not None:
            headers["x-allow-overwrite"] = "1"
            headers["x-if-match"] = expected_etag
        elif if_absent:
            headers["x-allow-overwrite"] = "0"
        else:
            headers["x-allow-overwrite"] = "1"

        encoded_pathname = quote(clean, safe="/")
        res = await self._request(
            "PUT",
            f"{VERCEL_BLOB_API_BASE}/?pathname={encoded_pathname}",
            op="put",
            headers=headers,
            content=body,
        )

        if res.status_code in {409, 412}:
            logger.info(
                "blob_put_conflict status=%d prefix=%s if_match=%s if_absent=%s weak=%s empty=%s",
                res.status_code,
                clean.split("/", 1)[0],
                expected_etag is not None,
                if_absent,
                bool(expected_etag and expected_etag.startswith("W/")),
                expected_etag == "",
            )
            raise PreconditionFailedError(f"Conditional write conflict for {clean}")
        if res.status_code in {400, 403}:
            lower_text = res.text.lower()
            if (
                "already exists" in lower_text
                or "precondition" in lower_text
                or "etag" in lower_text
                or "overwrite" in lower_text
            ):
                raise PreconditionFailedError(f"Conditional write conflict for {clean}")
            raise StorageError(f"Vercel Blob PUT rejected ({res.status_code})")
        if res.status_code >= 400:
            raise StorageError(f"Vercel Blob PUT failed ({res.status_code})")

        etag = res.headers.get("etag") or res.headers.get("ETag") or ""
        try:
            data = res.json()
            if isinstance(data, dict) and data.get("etag"):
                etag = str(data["etag"])
        except ValueError:
            pass
        if not etag and fetch_etag_fallback:
            etag = await self._head_etag(clean)
        return etag

    async def delete(self, pathname: str) -> None:
        clean = self._clean_pathname(pathname)
        target_url = self._blob_url(clean)
        headers = {
            **self._auth_headers(),
            "Content-Type": "application/json",
        }
        res = await self._request(
            "POST",
            f"{VERCEL_BLOB_API_BASE}/delete",
            headers=headers,
            json={"urls": [target_url]},
        )
        if res.status_code == 404:
            return
        if res.status_code >= 400:
            raise StorageError(f"Vercel Blob DELETE failed ({res.status_code})")

    async def list_paths(self, prefix: str = "") -> list[str]:
        clean_prefix = prefix.strip().lstrip("/").replace("\\", "/")
        results: list[str] = []
        cursor: str | None = None

        while True:
            params: dict[str, str] = {"limit": "1000"}
            if clean_prefix:
                params["prefix"] = clean_prefix
            if cursor:
                params["cursor"] = cursor
            res = await self._request(
                "GET",
                f"{VERCEL_BLOB_API_BASE}/",
                headers=self._auth_headers(),
                params=params,
            )
            if res.status_code >= 400:
                raise StorageError(f"Vercel Blob LIST failed ({res.status_code})")
            data = res.json()
            for item in data.get("blobs", []):
                pathname = item.get("pathname")
                if isinstance(pathname, str):
                    results.append(pathname)
            if not data.get("hasMore"):
                break
            cursor = data.get("cursor")
            if not cursor:
                break

        results.sort()
        return results
