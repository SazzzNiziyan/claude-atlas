from __future__ import annotations

import hashlib
import math
from typing import Protocol

from langchain_openai import OpenAIEmbeddings

from app.config import get_settings


class EmbeddingProvider(Protocol):
    provider_name: str
    model_name: str

    def embed_documents(self, texts: list[str]) -> list[list[float]]: ...
    def embed_query(self, text: str) -> list[float]: ...


class MissingEmbeddingConfigError(RuntimeError):
    """Raised when live embeddings are requested without OPENAI_API_KEY."""


class OpenAIEmbeddingProvider:
    """Production embedding provider using langchain-openai."""

    def __init__(self, api_key: str, model: str, dimensions: int = 1536) -> None:
        self.provider_name = "openai"
        self.model_name = model
        self._client = OpenAIEmbeddings(
            api_key=api_key,
            model=model,
            dimensions=dimensions,
        )

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return self._client.embed_documents(texts)

    def embed_query(self, text: str) -> list[float]:
        return self._client.embed_query(text)


class DeterministicTestEmbedder:
    """
    Deterministic bag-of-trigrams projection ONLY for offline unit/eval tests.
    Never used as a substitute for live OpenAI embeddings in production endpoints.
    """

    def __init__(self, dimensions: int = 1536) -> None:
        self.provider_name = "offline_test_embedder"
        self.model_name = "deterministic-trigram-test"
        self.dimensions = dimensions

    def _embed_one(self, text: str) -> list[float]:
        vec = [0.0] * self.dimensions
        normalized = f" {text.lower().strip()} "
        tokens = normalized.split()
        features = list(tokens)
        for i in range(max(0, len(normalized) - 2)):
            features.append(normalized[i : i + 3])
        for feat in features:
            digest = hashlib.blake2b(feat.encode("utf-8"), digest_size=8).digest()
            idx = int.from_bytes(digest[:4], "little") % self.dimensions
            sign = 1.0 if (digest[4] & 1) == 0 else -1.0
            vec[idx] += sign
        norm = math.sqrt(sum(v * v for v in vec)) or 1.0
        return [round(v / norm, 6) for v in vec]

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return [self._embed_one(t) for t in texts]

    def embed_query(self, text: str) -> list[float]:
        return self._embed_one(text)


def get_live_embedder() -> OpenAIEmbeddingProvider:
    settings = get_settings()
    if not settings.has_openai:
        raise MissingEmbeddingConfigError(
            "OPENAI_API_KEY is not configured. Live embeddings require OPENAI_API_KEY."
        )
    return OpenAIEmbeddingProvider(
        api_key=settings.openai_api_key,
        model=settings.embedding_model,
        dimensions=settings.embedding_dimensions,
    )
