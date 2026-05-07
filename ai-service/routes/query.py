import os

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from core.auth import decode_bearer_token
from core.cache import get_cached_value, make_cache_key
from core.embedder import get_single_embedding_cached
from core.vector_store import search_similar_chunks
from core.openai_client import ask_with_context
from core.mongo import documents_collection
from core.rate_limiter import allow_request

router = APIRouter()


class QueryRequest(BaseModel):
    doc_id: str
    question: str = Field(min_length=1, max_length=2000)
    doc_name: str = "the document"
    top_k: int = Field(default=5, ge=1, le=8)


@router.post("/ask")
async def ask_question(request: Request, body: QueryRequest):
    """
    RAG Query pipeline:
    1. Embed the user's question
    2. Search ChromaDB for most relevant chunks
    3. Send question + context to GPT
    4. Return answer with source references

    Interview talking point:
    "I implemented semantic search using cosine similarity on 
    1536-dim embedding vectors, then injected top-K results 
    as context into a constrained GPT prompt."
    """

    question = body.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    user = decode_bearer_token(request.headers.get("authorization"))
    if not allow_request(f"query:{user['user_id']}", limit=60, window_seconds=60):
        raise HTTPException(status_code=429, detail="Too many requests. Please slow down.")

    document = documents_collection().find_one({"docId": body.doc_id, "userId": user["user_id"]})
    if not document:
        raise HTTPException(status_code=404, detail="Document not found.")

    if document.get("status") != "ready":
        raise HTTPException(status_code=409, detail="Document is still processing.")

    cache_key = make_cache_key(user["user_id"], body.doc_id, question.lower(), body.top_k)
    cached = get_cached_value(cache_key)
    if cached:
        return {"success": True, **cached, "cached": True}

    try:
        # Step 1: Embed the question
        query_embedding = list(get_single_embedding_cached(question))

        # Step 2: Find top-K relevant chunks from ChromaDB
        relevant_chunks = search_similar_chunks(
            doc_id=body.doc_id,
            user_id=user["user_id"],
            query_embedding=query_embedding,
            top_k=body.top_k
        )

        if not relevant_chunks:
            return {
                "answer": "I couldn't find relevant information in this document. Try rephrasing your question.",
                "sources": [],
                "model_used": os.getenv("OPENAI_CHAT_MODEL", "gpt-4o-mini")
            }

        # Step 3: Ask GPT with the retrieved context
        result = ask_with_context(
            question=question,
            context_chunks=relevant_chunks,
            doc_name=body.doc_name,
            doc_id=body.doc_id,
            user_id=user["user_id"],
        )

        from core.cache import set_cached_value

        set_cached_value(cache_key, {"answer": result["answer"], "sources": result["sources"], "model_used": result["model_used"]})

        return {
            "success": True,
            "question": question,
            **result
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Query failed: {str(e)}")
