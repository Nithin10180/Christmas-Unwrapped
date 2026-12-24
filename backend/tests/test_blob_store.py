"""Tests for Private Vercel Blob client contract & ETag conditional writes."""

from __future__ import annotations

import asyncio
import json
from pathlib import Path

import httpx
import pytest

from backend.app.storage.base import PreconditionFailedError
from backend.app.storage.local_store import LocalJsonBlobStore
from backend.app.storage.vercel_blob import VercelBlobStore


@pytest.mark.asyncio
async def test_local_store_etag_precondition_and_atomic_retry(tmp_path: Path) -> None:
    store = LocalJsonBlobStore(tmp_path / "blob")

    etag1 = await store.put_json("visitors/v1.json", {"count": 1}, if_absent=True)
    assert etag1

    with pytest.raises(PreconditionFailedError):
        await store.put_json("visitors/v1.json", {"count": 99}, if_absent=True)

    with pytest.raises(PreconditionFailedError):
        await store.put_json("visitors/v1.json", {"count": 2}, expected_etag='"stale-etag"')

    etag2 = await store.put_json("visitors/v1.json", {"count": 2}, expected_etag=etag1)
    assert etag2 != etag1

    # 12 concurrent increments must all be preserved via ETag retry loop
    async def inc() -> None:
        def _upd(cur: dict | None):
            n = int((cur or {}).get("count", 0))
            return {"count": n + 1}, n + 1

        await store.update_json_atomic("visitors/v1.json", _upd, max_retries=20)

    await asyncio.gather(*[inc() for _ in range(12)])
    final = await store.get_json("visitors/v1.json")
    assert final is not None
    assert final[0]["count"] == 14


@pytest.mark.asyncio
async def test_vercel_blob_rest_contract_private_headers_and_412() -> None:
    captured: list[httpx.Request] = []
    state: dict[str, tuple[bytes, str]] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        captured.append(request)
        if request.method == "PUT" and "vercel.com/api/blob" in str(request.url):
            assert request.headers.get("authorization") == "Bearer vercel_blob_rw_TESTSTORE_secret"
            assert request.headers.get("x-vercel-blob-access") == "private"
            assert request.headers.get("x-add-random-suffix") == "0"
            pathname = request.url.params["pathname"]
            if request.headers.get("x-allow-overwrite") == "0" and pathname in state:
                return httpx.Response(409, text="Blob already exists")
            if request.headers.get("x-if-match") and pathname in state:
                if request.headers["x-if-match"] != state[pathname][1]:
                    return httpx.Response(412, text="Precondition Failed")
            new_etag = f'"etag-{len(captured)}"'
            state[pathname] = (request.content, new_etag)
            return httpx.Response(
                200,
                json={"pathname": pathname, "etag": new_etag, "url": f"https://teststore.private.blob.vercel-storage.com/{pathname}"},
                headers={"ETag": new_etag},
            )
        if request.method == "GET" and "private.blob.vercel-storage.com" in str(request.url):
            assert request.headers.get("authorization") == "Bearer vercel_blob_rw_TESTSTORE_secret"
            assert request.url.params.get("cache") == "0"
            pathname = request.url.path.lstrip("/")
            if pathname not in state:
                return httpx.Response(404)
            body, etag = state[pathname]
            return httpx.Response(200, content=body, headers={"ETag": etag, "Content-Type": "application/json"})
        if request.method == "GET" and "vercel.com/api/blob" in str(request.url):
            return httpx.Response(
                200,
                json={"blobs": [{"pathname": k} for k in state.keys()], "hasMore": False},
            )
        if request.method == "POST" and str(request.url).endswith("/delete"):
            payload = json.loads(request.content.decode("utf-8"))
            for u in payload["urls"]:
                path = u.split(".com/", 1)[1]
                state.pop(path, None)
            return httpx.Response(200, json={"deleted": True})
        return httpx.Response(400)

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as client:
        store = VercelBlobStore(
            token="vercel_blob_rw_TESTSTORE_secret",
            private_base_url="https://teststore.private.blob.vercel-storage.com",
            client=client,
        )
        etag1 = await store.put_json("visitors/abc.json", {"hello": "world"}, if_absent=True)
        assert etag1

        with pytest.raises(PreconditionFailedError):
            await store.put_json("visitors/abc.json", {"hello": "dup"}, if_absent=True)

        with pytest.raises(PreconditionFailedError):
            await store.put_json("visitors/abc.json", {"hello": "bad"}, expected_etag='"wrong"')

        loaded = await store.get_json("visitors/abc.json")
        assert loaded == ({"hello": "world"}, etag1)

        paths = await store.list_paths("visitors/")
        assert paths == ["visitors/abc.json"]

        await store.delete("visitors/abc.json")
        assert await store.get_json("visitors/abc.json") is None
