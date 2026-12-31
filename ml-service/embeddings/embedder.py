from typing import Sequence
from importlib import import_module
from typing import Any, Sequence

import numpy as np

from config import EMBEDDING_MODEL_NAME

_model: Any | None = None


def get_model() -> Any:
    """Load the embedding model once and reuse it."""
    global _model

    if _model is None:
        SentenceTransformer = import_module("sentence_transformers").SentenceTransformer
        _model = SentenceTransformer(EMBEDDING_MODEL_NAME)

    return _model


def get_embedding_dimension() -> int:
    """Return the number of dimensions in an embedding."""
    dimension = get_model().get_sentence_embedding_dimension()

    if dimension is None:
        raise RuntimeError("Could not determine the embedding dimension.")

    return dimension


def generate_embedding(text: str) -> list[float]:
    """Generate a normalized embedding for one text."""
    embedding = get_model().encode(
        text,
        normalize_embeddings=True,
        convert_to_numpy=True,
    )
    return embedding.tolist()


def generate_embeddings_batch(
    texts: Sequence[str],
    batch_size: int = 128,
    show_progress_bar: bool = False,
) -> np.ndarray:
    """Generate normalized embeddings for a batch of texts."""
    if batch_size <= 0:
        raise ValueError("batch_size must be greater than 0.")

    return get_model().encode(
        list(texts),
        batch_size=batch_size,
        show_progress_bar=show_progress_bar,
        convert_to_numpy=True,
        normalize_embeddings=True,
    )
