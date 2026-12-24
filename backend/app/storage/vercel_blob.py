"""Private Vercel Blob REST client with ETag conditional writes (no SDK lock-in)."""

from __future__ import annotations

import json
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

VERCEL_BLOB_API_BASE = "https://vercel.com/api/blob"
VERCEL_BLOB_API_VERSION = "11"


class VercelBlobStore(BlobStore):
    """Stores private JSON objects inside a private Vercel Blob store.

    All reads bypass the CDN edge cache (?cache=0) before ETag-checked writes so
    concurrent requests cannot corrupt visitor gift history.
    """

    def __init__(
        self,
        *,
        token: str,
        private_base_url: str,
        timeout_seconds: float = 15.0,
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

    async def _request(self, method: str, url: str, **kwargs: Any) -> httpx.Response:
        if self._external_client is not None:
            return await self._external_client.request(method, url, **kwargs)
        async with httpx.AsyncClient(timeout=self._timeout) as client:
            return await client.request(method, url, **kwargs)

    async def get(self, pathname: str) -> BlobObject | None:
        clean = self._clean_pathname(pathname)
        url = f"{self._blob_url(clean)}?cache=0"
        headers = {
            "Authorization": f"Bearer {self._token}",
            "Cache-Control": "no-cache",
        }
        res = await self._request("GET", url, headers=headers)
        if res.status_code == 404:
            return None
        if res.status_code >= 400:
            raise StorageError(f"Vercel Blob GET failed ({res.status_code})")
        etag = res.headers.get("etag") or res.headers.get("ETag") or ""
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
        }
        res = await self._request("HEAD", url, headers=headers)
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
            headers=headers,
            content=body,
        )

        if res.status_code in {409, 412}:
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
        if not etag:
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
