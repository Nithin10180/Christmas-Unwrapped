"""Factory selecting private Vercel Blob or local dev JSON store."""

from __future__ import annotations

from backend.app.config import get_settings
from backend.app.storage.base import BlobStore, StorageUnavailableError
from backend.app.storage.local_store import LocalJsonBlobStore
from backend.app.storage.vercel_blob import VercelBlobStore

_store_instance: BlobStore | None = None


def get_blob_store() -> BlobStore:
    global _store_instance
    if _store_instance is not None:
        return _store_instance

    settings = get_settings()
    if settings.blob_read_write_token:
        _store_instance = VercelBlobStore(
            token=settings.blob_read_write_token,
            private_base_url=settings.blob_private_base_url,
        )
        return _store_instance

    if settings.is_vercel or not settings.allow_local_file_store:
        raise StorageUnavailableError(
            "Private Vercel Blob storage is not configured. "
            "Set BLOB_READ_WRITE_TOKEN (and BLOB_STORE_ID if needed) in Vercel environment variables."
        )

    _store_instance = LocalJsonBlobStore(settings.local_store_dir)
    return _store_instance


def set_blob_store_override(store: BlobStore | None) -> None:
    """Allows tests to inject an isolated BlobStore instance."""
    global _store_instance
    _store_instance = store
