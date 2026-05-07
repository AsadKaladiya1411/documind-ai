from __future__ import annotations

import json
import os
from math import sqrt
from pathlib import Path

import chromadb


CHROMA_PATH = Path(os.getenv("CHROMA_DB_PATH", "./chroma_db"))
LEGACY_STORE_PATH = Path(os.getenv("VECTOR_STORE_PATH", "./vector_store"))
MIGRATION_MARKER = CHROMA_PATH / ".legacy_migrated"
CHROMA_PATH.mkdir(parents=True, exist_ok=True)

_CLIENT = chromadb.PersistentClient(path=str(CHROMA_PATH))
_COLLECTION = None


def _collection():
    global _COLLECTION
    if _COLLECTION is None:
        _COLLECTION = _CLIENT.get_or_create_collection(
            name="documind_chunks",
            metadata={"hnsw:space": "cosine"},
        )
        _migrate_legacy_data()
    return _COLLECTION


def _migrate_legacy_data() -> None:
    if MIGRATION_MARKER.exists() or not LEGACY_STORE_PATH.exists():
        return

    collection = _COLLECTION
    if collection is None:
        return

    for json_file in LEGACY_STORE_PATH.glob("*.json"):
        try:
            with json_file.open("r", encoding="utf-8") as handle:
                document = json.load(handle)

            doc_id = document.get("doc_id") or json_file.stem
            chunks = document.get("chunks", [])
            ids = []
            docs = []
            metadatas = []
            embeddings = []

            for chunk in chunks:
                ids.append(f"{doc_id}:{chunk.get('chunk_id')}")
                docs.append(chunk.get("text", ""))
                metadatas.append(
                    {
                        "doc_id": doc_id,
                        "user_id": chunk.get("user_id", "legacy-user"),
                        "page_number": chunk.get("page_number", 1),
                        "chunk_id": chunk.get("chunk_id", 0),
                        "file_name": document.get("file_name", "legacy.pdf"),
                    }
                )
                embeddings.append(chunk.get("embedding", []))

            if ids:
                collection.upsert(ids=ids, documents=docs, metadatas=metadatas, embeddings=embeddings)
        except Exception:
            continue

    MIGRATION_MARKER.write_text("migrated", encoding="utf-8")


def _cosine_similarity(left: list[float], right: list[float]) -> float:
    dot_product = sum(a * b for a, b in zip(left, right))
    left_norm = sqrt(sum(a * a for a in left))
    right_norm = sqrt(sum(b * b for b in right))
    if left_norm == 0 or right_norm == 0:
        return 0.0
    return dot_product / (left_norm * right_norm)


def store_chunks(doc_id: str, user_id: str, chunks: list, embeddings: list, file_name: str = ""):
    """
    Store text chunks + their embeddings in ChromaDB.

    Args:
        doc_id: Unique document identifier
        user_id: Owner of the document
        chunks: List of chunk dicts from chunker.py
        embeddings: List of embedding vectors from embedder.py
        file_name: Original file name
    """
    collection = _collection()
    ids = []
    docs = []
    metadatas = []
    vectors = []

    for chunk, embedding in zip(chunks, embeddings):
        ids.append(f"{doc_id}:{chunk['chunk_id']}")
        docs.append(chunk["text"])
        metadatas.append(
            {
                "doc_id": doc_id,
                "user_id": user_id,
                "page_number": int(chunk["page_number"]),
                "chunk_id": int(chunk["chunk_id"]),
                "token_count": int(chunk.get("token_count", 0)),
                "file_name": file_name,
            }
        )
        vectors.append(embedding)

    collection.upsert(ids=ids, documents=docs, metadatas=metadatas, embeddings=vectors)
    return {"stored_chunks": len(chunks)}


def search_similar_chunks(doc_id: str, user_id: str, query_embedding: list, top_k: int = 5) -> list:
    """
    Find the most relevant chunks for a given query embedding.

    Args:
        doc_id: Document to search within
        user_id: Owner of the document
        query_embedding: Embedding vector for the user's question
        top_k: Number of top results to return

    Returns:
        List of {text, page_number, score} dicts
    """
    collection = _collection()
    result = collection.query(
        query_embeddings=[query_embedding],
        n_results=top_k,
        where={"$and": [{"doc_id": doc_id}, {"user_id": user_id}]},
        include=["documents", "metadatas", "distances"],
    )

    documents = result.get("documents", [[]])[0] or []
    metadatas = result.get("metadatas", [[]])[0] or []
    distances = result.get("distances", [[]])[0] or []

    scored_chunks = []
    for document_text, metadata, distance in zip(documents, metadatas, distances):
        scored_chunks.append(
            {
                "text": document_text,
                "page_number": metadata.get("page_number", 1),
                "score": round(1 - float(distance), 4),
                "chunk_id": metadata.get("chunk_id"),
                "file_name": metadata.get("file_name", ""),
            }
        )

    return scored_chunks


def delete_document(doc_id: str, user_id: str):
    """Remove all stored chunks for a document (when user deletes it)."""
    try:
        collection = _collection()
        existing = collection.get(
            where={"$and": [{"doc_id": doc_id}, {"user_id": user_id}]},
            include=[],
        )
        ids = existing.get("ids", [])
        if ids:
            collection.delete(ids=ids)
        return True
    except Exception:
        return False
