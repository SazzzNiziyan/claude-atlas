"""Normalised catalogue record produced by every connector."""
from __future__ import annotations

import hashlib
import re
import unicodedata
from dataclasses import dataclass, field
from typing import Any, Literal
from urllib.parse import urlparse

ToolType = Literal["skill", "mcp", "plugin"]
Verification = Literal["official", "community", "unverified"]

# Existing category rows (NOT NULL FK) used as the coarse legacy category.
LEGACY_CATEGORY = {"skill": "claude-skills", "mcp": "mcp-servers", "plugin": "plugins-connectors"}


@dataclass
class Evidence:
    type: str
    detail: str
    url: str | None = None

    def as_dict(self) -> dict[str, str]:
        d = {"type": self.type, "detail": self.detail}
        if self.url:
            d["url"] = self.url
        return d


@dataclass
class CatalogRecord:
    tool_type: ToolType
    canonical_key: str
    name: str
    description: str
    official_url: str
    external_id: str
    repo_url: str | None = None
    website_url: str | None = None
    docs_url: str | None = None
    image_url: str | None = None
    publisher_name: str | None = None
    publisher_url: str | None = None
    publisher_avatar_url: str | None = None
    github_stars: int | None = None
    install_count: int | None = None
    install_count_source: str | None = None
    upstream_updated_at: str | None = None
    license_spdx: str | None = None
    install_command: str | None = None
    tags: list[str] = field(default_factory=list)
    verification: Verification = "unverified"
    evidence: list[Evidence] = field(default_factory=list)
    source_metadata: dict[str, Any] = field(default_factory=dict)
    # Cross-source duplicate detection (e.g. same GitHub repo + same server name).
    dedupe_key: str | None = None
    # Hints for adopting a pre-existing seeded row (canonical_key IS NULL).
    legacy_external_ids: list[str] = field(default_factory=list)
    available: bool = True

    @property
    def tagline(self) -> str:
        text = " ".join(self.description.split())
        return text[:157] + "..." if len(text) > 160 else text

    @property
    def slug(self) -> str:
        return make_slug(self.tool_type, self.name, self.canonical_key)


def slugify(value: str, max_len: int = 80) -> str:
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode()
    value = re.sub(r"[^a-zA-Z0-9]+", "-", value).strip("-").lower()
    return value[:max_len].strip("-") or "resource"


def make_slug(tool_type: str, name: str, canonical_key: str) -> str:
    """Deterministic, unique-enough slug: type-name-<8 hex of canonical key>."""
    digest = hashlib.sha1(canonical_key.encode()).hexdigest()[:8]
    return f"{tool_type}-{slugify(name, 90)}-{digest}"


def normalize_repo_url(url: str | None) -> str | None:
    """https://github.com/Owner/Repo(.git)(/tree/...) -> https://github.com/owner/repo"""
    if not url:
        return None
    try:
        p = urlparse(url.strip())
    except ValueError:
        return None
    if p.scheme not in ("http", "https") or not p.netloc:
        return None
    host = p.netloc.lower().removeprefix("www.")
    parts = [x for x in p.path.split("/") if x]
    if host == "github.com" and len(parts) >= 2:
        return f"https://github.com/{parts[0].lower()}/{parts[1].lower().removesuffix('.git')}"
    return f"https://{host}{p.path.rstrip('/')}".lower()


def github_owner_repo(url: str | None) -> tuple[str, str] | None:
    norm = normalize_repo_url(url)
    if not norm or not norm.startswith("https://github.com/"):
        return None
    parts = [p for p in norm.removeprefix("https://github.com/").split("/") if p]
    if len(parts) < 2:
        return None  # an account/organisation URL, not a repository
    return parts[0], parts[1]


def https_or_none(url: Any) -> str | None:
    if not isinstance(url, str):
        return None
    url = url.strip()
    try:
        p = urlparse(url)
    except ValueError:
        return None
    return url if p.scheme == "https" and p.netloc else None


# Publishers whose GitHub organisations are the platform owners themselves.
PLATFORM_OWNERS = {"anthropics", "modelcontextprotocol"}
