"""
Chat client — uses Groq's free API via OpenAI-compatible SDK.
Groq is free (no credit card needed): https://console.groq.com
Model: openai/gpt-oss-20b (Groq's supported replacement)
"""

from openai import OpenAI
from dotenv import load_dotenv
import os
from hashlib import sha256

from core.cache import get_cached_value, make_cache_key, set_cached_value

load_dotenv()

# Groq uses the OpenAI SDK but with a different base URL — no extra package needed.
client = OpenAI(
    api_key=os.getenv("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1",
)

CHAT_MODEL = os.getenv("GROQ_CHAT_MODEL", "openai/gpt-oss-20b")


def ask_with_context(question: str, context_chunks: list, doc_name: str = "the document", doc_id: str = "", user_id: str = "") -> dict:
    """
    Send a question + retrieved context to Groq LLaMA and get an answer.

    This is the core of the RAG pipeline:
    1. Format context chunks into a readable block
    2. Build a strict system prompt (answer ONLY from context)
    3. Call Groq (free) chat model
    4. Return answer + source references

    Args:
        question: User's question
        context_chunks: Top-K relevant chunks from ChromaDB
        doc_name: Document filename for display

    Returns:
        {answer, sources, model_used}
    """

    # Build context block from retrieved chunks
    context_text = ""
    for i, chunk in enumerate(context_chunks):
        context_text += f"\n[Source {i+1} - Page {chunk['page_number']}]:\n{chunk['text']}\n"

    cache_key = make_cache_key(doc_id, user_id, question.strip().lower(), sha256(context_text.encode("utf-8")).hexdigest())
    cached_result = get_cached_value(cache_key)
    if cached_result:
        return {**cached_result, "cached": True}

    # Strict system prompt keeps the answer grounded in retrieved context.
    system_prompt = f"""You are DocuMind AI, an expert document assistant.
Your job is to answer questions about "{doc_name}" using ONLY the context provided below.

Rules:
- Answer ONLY based on the provided context. Do NOT use outside knowledge.
- If the answer is not found in the context, say: "I couldn't find that information in this document."
- Cite the page number for each factual claim in the format (p. X).
- If the answer has multiple parts, use short bullet points.
- Do not invent sources.

CONTEXT FROM DOCUMENT:
{context_text}
"""

    response = client.chat.completions.create(
        model=CHAT_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": question}
        ],
        temperature=0.1,
        max_tokens=1024
    )

    answer = response.choices[0].message.content

    # Build source references for the frontend
    sources = [
        {
            "page_number": chunk["page_number"],
            "excerpt": chunk["text"][:200] + "...",
            "relevance_score": round(chunk["score"], 3)
        }
        for chunk in context_chunks
    ]

    result = {
        "answer": answer,
        "sources": sources,
        "model_used": CHAT_MODEL
    }

    set_cached_value(cache_key, result)
    return result
