from __future__ import annotations

import hashlib
import logging
import math
from typing import Any, Protocol

from app.config import get_settings
from app.llm import classify_provider_exception

logger = logging.getLogger("claude_atlas.genai.embeddings")

# Dimension of the pgvector column the service reads and writes
# (document_chunks.embedding_768, migration 0012_gemini_embeddings.sql).
# The legacy 1536-d OpenAI column (document_chunks.embedding) is never queried.
VECTOR_COLUMN = "embedding_768"
VECTOR_COLUMN_DIMENSIONS = 768

# Gemini embedContent accepts at most 100 inputs per request.
GEMINI_MAX_BATCH = 100
# Transient statuses worth retrying (rate limit, timeouts, server errors).
RETRYABLE_STATUS_CODES = [408, 429, 500, 502, 503, 504]


class EmbeddingProvider(Protocol):
    provider_name: str
    model_name: str

    def embed_documents(self, texts: list[str]) -> list[list[float]]: ...
    def embed_query(self, text: str) -> list[float]: ...


class MissingEmbeddingConfigError(RuntimeError):
    """Raised when live embeddings are requested without a usable configuration
    (missing GEMINI_API_KEY, or dimensions that do not match the vector column)."""


class EmbeddingProviderError(RuntimeError):
    """Raised when the embedding provider fails after retries. Never carries credentials."""

    def __init__(
        self,
        message: str,
        *,
        category: str | None = None,
        status_code: int | None = None,
    ) -> None:
        super().__init__(message)
        self.category = category
        self.status_code = status_code


def _normalize(vec: list[float]) -> list[float]:
    # Gemini only pre-normalizes 3072-d output; truncated (e.g. 768-d) vectors must be
    # L2-normalized so cosine/inner-product scores are comparable across chunks.
    norm = math.sqrt(sum(v * v for v in vec)) or 1.0
    return [v / norm for v in vec]


class GeminiEmbeddingProvider:
    """Production embedding provider using Google's official `google-genai` SDK."""

    def __init__(
        self,
        api_key: str,
        model: str = "gemini-embedding-001",
        dimensions: int = VECTOR_COLUMN_DIMENSIONS,
        timeout_seconds: float = 30.0,
        max_retries: int = 3,
        client: Any = None,
    ) -> None:
        self.provider_name = "gemini"
        self.model_name = model
        self.dimensions = dimensions
        if client is None:
            from google import genai
            from google.genai import types

            client = genai.Client(
                api_key=api_key,
                http_options=types.HttpOptions(
                    timeout=int(timeout_seconds * 1000),  # milliseconds
                    retry_options=types.HttpRetryOptions(
                        attempts=max_retries + 1,
                        http_status_codes=RETRYABLE_STATUS_CODES,
                    ),
                ),
            )
        self._client = client

    def _embed(self, texts: list[str], task_type: str) -> list[list[float]]:
        from google.genai import types

        out: list[list[float]] = []
        for start in range(0, len(texts), GEMINI_MAX_BATCH):
            batch = texts[start : start + GEMINI_MAX_BATCH]
            try:
                resp = self._client.models.embed_content(
                    model=self.model_name,
                    contents=batch,
                    config=types.EmbedContentConfig(
                        task_type=task_type,
                        output_dimensionality=self.dimensions,
                    ),
                )
            except Exception as exc:  # SDK raises several error types; normalise them.
                category, status = classify_provider_exception(exc)
                logger.warning(
                    "Gemini embedding request failed (category=%s, status=%s, type=%s)",
                    category,
                    status,
                    type(exc).__name__,
                )
                raise EmbeddingProviderError(
                    f"Embedding provider request failed (category={category}, status={status or 'unknown'}).",
                    category=category,
                    status_code=status,
                ) from None  # do not chain: provider errors can echo request details
            embeddings = list(resp.embeddings or [])
            if len(embeddings) != len(batch):
                raise EmbeddingProviderError(
                    f"Embedding provider returned {len(embeddings)} vectors for {len(batch)} inputs."
                )
            for emb in embeddings:
                values = list(emb.values or [])
                if len(values) != self.dimensions:
                    raise EmbeddingProviderError(
                        f"Embedding provider returned {len(values)} dimensions; expected {self.dimensions}."
                    )
                out.append(_normalize(values))
        return out

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        if not texts:
            return []
        return self._embed(texts, "RETRIEVAL_DOCUMENT")

    def embed_query(self, text: str) -> list[float]:
        return self._embed([text], "RETRIEVAL_QUERY")[0]


class DeterministicTestEmbedder:
    """
    Deterministic bag-of-trigrams projection ONLY for offline unit/eval tests.
    Never used as a substitute for live Gemini embeddings in production endpoints.
    """

    def __init__(self, dimensions: int = VECTOR_COLUMN_DIMENSIONS) -> None:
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


def get_live_embedder() -> GeminiEmbeddingProvider:
    settings = get_settings()
    if not settings.has_gemini:
        raise MissingEmbeddingConfigError(
            "GEMINI_API_KEY is not configured. Live embeddings require GEMINI_API_KEY."
        )
    if settings.embedding_dimensions != VECTOR_COLUMN_DIMENSIONS:
        # Fail closed: vectors of another size cannot be stored in or compared with
        # the vector(768) column, and silently mixing sizes would corrupt retrieval.
        raise MissingEmbeddingConfigError(
            f"EMBEDDING_DIMENSIONS={settings.embedding_dimensions} does not match the "
            f"{VECTOR_COLUMN} column ({VECTOR_COLUMN_DIMENSIONS}). Changing it requires a schema migration."
        )
    return GeminiEmbeddingProvider(
        api_key=settings.gemini_api_key,
        model=settings.embedding_model,
        dimensions=settings.embedding_dimensions,
        timeout_seconds=settings.embedding_timeout_seconds,
        max_retries=settings.embedding_max_retries,
    )
