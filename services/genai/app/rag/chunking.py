from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass

from app.cost.tracker import count_tokens


@dataclass
class TextChunk:
    chunk_index: int
    content: str
    token_count: int
    section_heading: str | None = None


def compute_content_hash(content: str) -> str:
    """Compute canonical SHA-256 hash for embedding reuse & duplicate detection."""
    normalized = " ".join(content.split())
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


def chunk_document(
    text: str,
    max_tokens: int = 400,
    overlap_tokens: int = 60,
) -> list[TextChunk]:
    """
    Split markdown/editorial prose into overlapping, heading-aware chunks.
    """
    if not text or not text.strip():
        return []

    paragraphs = [p.strip() for p in re.split(r"\n{2,}", text.strip()) if p.strip()]
    chunks: list[TextChunk] = []
    current_parts: list[str] = []
    current_tokens = 0
    current_heading: str | None = None

    for para in paragraphs:
        if para.startswith("#"):
            current_heading = para.lstrip("# ").strip()
        para_tokens = count_tokens(para)

        if para_tokens > max_tokens:
            # Split oversized paragraph into word windows
            words = para.split()
            buf: list[str] = []
            for word in words:
                candidate = " ".join(buf + [word])
                if count_tokens(candidate) > max_tokens and buf:
                    joined = " ".join(buf)
                    chunks.append(
                        TextChunk(
                            chunk_index=len(chunks),
                            content=joined,
                            token_count=count_tokens(joined),
                            section_heading=current_heading,
                        )
                    )
                    overlap_words = buf[-max(1, overlap_tokens // 2) :]
                    buf = overlap_words + [word]
                else:
                    buf.append(word)
            if buf:
                joined = " ".join(buf)
                chunks.append(
                    TextChunk(
                        chunk_index=len(chunks),
                        content=joined,
                        token_count=count_tokens(joined),
                        section_heading=current_heading,
                    )
                )
            continue

        if current_tokens + para_tokens > max_tokens and current_parts:
            combined = "\n\n".join(current_parts)
            chunks.append(
                TextChunk(
                    chunk_index=len(chunks),
                    content=combined,
                    token_count=count_tokens(combined),
                    section_heading=current_heading,
                )
            )
            # Keep last paragraph as overlap if small enough
            tail = current_parts[-1]
            if count_tokens(tail) <= overlap_tokens:
                current_parts = [tail, para]
                current_tokens = count_tokens(tail) + para_tokens
            else:
                current_parts = [para]
                current_tokens = para_tokens
        else:
            current_parts.append(para)
            current_tokens += para_tokens

    if current_parts:
        combined = "\n\n".join(current_parts)
        chunks.append(
            TextChunk(
                chunk_index=len(chunks),
                content=combined,
                token_count=count_tokens(combined),
                section_heading=current_heading,
            )
        )

    return chunks
