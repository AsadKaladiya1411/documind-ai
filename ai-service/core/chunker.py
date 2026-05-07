import re


def _word_tokens(text: str) -> list[str]:
    return re.findall(r"\S+", text)


def _split_sentences(text: str) -> list[str]:
    sentences = re.split(r"(?<=[.!?])\s+", text.strip())
    return [sentence.strip() for sentence in sentences if sentence.strip()]


def chunk_text(pages: list, chunk_size: int = 500, overlap: int = 50) -> list:
    """
    Split page text into overlapping chunks for better RAG retrieval.

    This implementation merges all pages into a continuous text stream so that
    chunks can span page boundaries, significantly improving retrieval for
    content that is split across pages. Each chunk tracks which page(s) it
    primarily belongs to.

    Args:
        pages: List of {page_number, text} dicts from pdf_extractor
        chunk_size: Max tokens per chunk
        overlap: Token overlap between consecutive chunks

    Returns:
        List of {chunk_id, text, page_number, token_count} dicts
    """
    # Build a flat list of (sentence, page_number) pairs across all pages
    all_sentences: list[tuple[str, int]] = []
    for page in pages:
        page_num = page["page_number"]
        text = page["text"]
        sentences = _split_sentences(text) if text else []

        if not sentences:
            tokens = _word_tokens(text)
            sentences = [" ".join(tokens)] if tokens else []

        for sentence in sentences:
            all_sentences.append((sentence, page_num))

    if not all_sentences:
        return []

    chunks = []
    chunk_id = 0

    # current_items stores (sentence_text, page_number) tuples
    current_items: list[tuple[str, int]] = []
    current_words = 0

    def flush_chunk() -> None:
        nonlocal chunk_id, current_items, current_words
        if not current_items:
            return

        chunk_text_str = " ".join(item[0] for item in current_items).strip()
        token_count = len(_word_tokens(chunk_text_str))
        if token_count:
            # Use the most common page number as the primary page
            page_counts: dict[int, int] = {}
            for _, pn in current_items:
                page_counts[pn] = page_counts.get(pn, 0) + 1
            primary_page = max(page_counts, key=page_counts.get)  # type: ignore[arg-type]

            chunks.append({
                "chunk_id": chunk_id,
                "text": chunk_text_str,
                "page_number": primary_page,
                "token_count": token_count,
            })
            chunk_id += 1

        # Compute overlap: keep trailing sentences that fit within overlap token count
        if overlap > 0 and current_items:
            overlap_items: list[tuple[str, int]] = []
            overlap_words_count = 0
            for item in reversed(current_items):
                sentence_words = len(_word_tokens(item[0]))
                if overlap_words_count + sentence_words > overlap and overlap_items:
                    break
                overlap_items.insert(0, item)
                overlap_words_count += sentence_words
            current_items = overlap_items.copy()
            current_words = overlap_words_count
        else:
            current_items = []
            current_words = 0

    for sentence_text, page_num in all_sentences:
        sentence_words = len(_word_tokens(sentence_text))
        if current_words and current_words + sentence_words > chunk_size:
            flush_chunk()
        current_items.append((sentence_text, page_num))
        current_words += sentence_words

    flush_chunk()

    return chunks
