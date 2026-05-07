from __future__ import annotations

import os
from functools import lru_cache

from pymongo import MongoClient


@lru_cache(maxsize=1)
def _client() -> MongoClient:
    mongo_uri = os.getenv("MONGODB_URI")
    if not mongo_uri:
        raise RuntimeError("MONGODB_URI is required")
    return MongoClient(mongo_uri)


def _db():
    client = _client()
    try:
        return client.get_default_database()
    except Exception:
        return client[os.getenv("MONGODB_DB", "documind")]


def documents_collection():
    return _db()["documents"]


def messages_collection():
    return _db()["messages"]


def users_collection():
    return _db()["users"]
