from __future__ import annotations

import os
import time
from collections import defaultdict


_WINDOWS: dict[str, tuple[float, int]] = defaultdict(lambda: (0.0, 0))


def allow_request(key: str, limit: int | None = None, window_seconds: int | None = None) -> bool:
    limit = limit or int(os.getenv("RATE_LIMIT_REQUESTS", "60"))
    window_seconds = window_seconds or int(os.getenv("RATE_LIMIT_WINDOW_SECONDS", "60"))

    now = time.time()
    window_start, count = _WINDOWS[key]

    if now - window_start >= window_seconds:
        _WINDOWS[key] = (now, 1)
        return True

    if count >= limit:
        return False

    _WINDOWS[key] = (window_start, count + 1)
    return True
