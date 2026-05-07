from __future__ import annotations

import time
from hashlib import sha256
from typing import Any


_CACHE: dict[str, tuple[float, Any]] = {}
_TTL_SECONDS = 15 * 60


def make_cache_key(*parts: object) -> str:
    raw = "|".join(str(part) for part in parts)
    return sha256(raw.encode("utf-8")).hexdigest()


def get_cached_value(key: str):
    item = _CACHE.get(key)
    if not item:
        return None
    created_at, value = item
    if time.time() - created_at > _TTL_SECONDS:
        _CACHE.pop(key, None)
        return None
    return value


def set_cached_value(key: str, value: Any) -> None:
    _CACHE[key] = (time.time(), value)
