from __future__ import annotations

import os
import queue
import threading
from dataclasses import dataclass
from pathlib import Path

from core.chunker import chunk_text
from core.embedder import get_embeddings
from core.pdf_extractor import extract_text_from_file
from core.vector_store import store_chunks
from core.mongo import documents_collection


@dataclass
class IngestJob:
    doc_id: str
    user_id: str
    file_path: str
    file_name: str


_JOB_QUEUE: queue.Queue[IngestJob] = queue.Queue()
_STARTED = False


def enqueue_ingest_job(job: IngestJob) -> None:
    _JOB_QUEUE.put(job)


def start_ingest_worker() -> None:
    global _STARTED
    if _STARTED:
        return

    worker = threading.Thread(target=_worker_loop, name="documind-ingest-worker", daemon=True)
    worker.start()
    _STARTED = True


def _update_document(doc_id: str, user_id: str, payload: dict) -> None:
    documents_collection().update_one({"docId": doc_id, "userId": user_id}, {"$set": payload}, upsert=True)


def _worker_loop() -> None:
    while True:
        job = _JOB_QUEUE.get()
        try:
            _process_job(job)
        except Exception as exc:
            print(f"[ingest-worker] job failed for {job.doc_id}: {exc}")
            _update_document(job.doc_id, job.user_id, {"status": "error", "errorMessage": str(exc)})
        finally:
            _JOB_QUEUE.task_done()


def _process_job(job: IngestJob) -> None:
    _update_document(job.doc_id, job.user_id, {"status": "processing"})

    try:
        extraction = extract_text_from_file(job.file_path)
        pages = extraction.get("pages", [])
        if not pages:
            raise ValueError("No readable text found in document.")

        chunks = chunk_text(pages, chunk_size=220, overlap=40)
        texts = [chunk["text"] for chunk in chunks]
        embeddings = get_embeddings(texts)

        store_chunks(
            doc_id=job.doc_id,
            user_id=job.user_id,
            chunks=chunks,
            embeddings=embeddings,
            file_name=job.file_name,
        )

        _update_document(
            job.doc_id,
            job.user_id,
            {
                "status": "ready",
                "totalPages": extraction.get("total_pages", 0),
                "totalChunks": len(chunks),
                "errorMessage": None,
            },
        )
    except Exception as exc:
        _update_document(job.doc_id, job.user_id, {"status": "error", "errorMessage": str(exc)})
        return
