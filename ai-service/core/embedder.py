"""
Embedder — uses scikit-learn HashingVectorizer (char n-grams).
Pure Python, no PyTorch, no ONNX, no API key.
Works on Python 3.14. Produces 384-dim L2-normalised vectors.
"""

from functools import lru_cache
from sklearn.feature_extraction.text import HashingVectorizer
import numpy as np

EMBEDDING_DIM = 384

# Character n-gram hashing — stateless, no fitting needed, fixed output dim.
# Char n-grams (3-5) capture sub-word patterns similar to BPE tokenisation.
_vectorizer = HashingVectorizer(
    n_features=EMBEDDING_DIM,
    norm="l2",
    alternate_sign=False,
    analyzer="char_wb",
    ngram_range=(3, 5),
)


def get_embeddings(texts: list) -> list:
    """
    Generate embeddings for a list of texts using character n-gram hashing.
    No model download, no API call — runs instantly on CPU.
    Returns a list of float lists (one per input text), each of length 384.
    """
    if not texts:
        return []

    matrix = _vectorizer.transform(texts)          # sparse CSR matrix
    dense = matrix.toarray().astype(np.float32)    # (N, 384) numpy array
    return dense.tolist()


def get_single_embedding(text: str) -> list:
    """Get embedding for a single query string."""
    return get_embeddings([text])[0]


@lru_cache(maxsize=1000)
def get_single_embedding_cached(text: str) -> tuple:
    return tuple(get_single_embedding(text))
