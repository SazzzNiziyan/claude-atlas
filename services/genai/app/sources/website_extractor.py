from __future__ import annotations

import json
import re
from urllib.parse import urlparse

import httpx

from app.security.guardrails import GuardrailViolation, validate_safe_external_url

_REPO_HOSTS = frozenset(
    {
        "github.com",
        "www.github.com",
        "gitlab.com",
        "www.gitlab.com",
        "bitbucket.org",
        "www.bitbucket.org",
        "codeberg.org",
        "gist.github.com",
        "raw.githubusercontent.com",
    }
)

_SOCIAL_HOSTS = frozenset(
    {
        "twitter.com",
        "www.twitter.com",
        "x.com",
        "www.x.com",
        "discord.gg",
        "discord.com",
        "www.discord.com",
        "t.me",
        "youtube.com",
        "www.youtube.com",
        "youtu.be",
        "linkedin.com",
        "www.linkedin.com",
        "reddit.com",
        "www.reddit.com",
        "mastodon.social",
        "bsky.app",
        "facebook.com",
        "www.facebook.com",
        "instagram.com",
        "www.instagram.com",
        "twitch.tv",
    }
)

_SPONSOR_OR_MIRROR_HOSTS = frozenset(
    {
        "buymeacoffee.com",
        "www.buymeacoffee.com",
        "ko-fi.com",
        "opencollective.com",
        "patreon.com",
        "www.patreon.com",
        "liberapay.com",
        "paypal.me",
        "polar.sh",
        "img.shields.io",
        "shields.io",
        "badge.fury.io",
        "badgen.net",
        "codecov.io",
        "coveralls.io",
        "npmjs.com",
        "www.npmjs.com",
        "pypi.org",
        "hub.docker.com",
        "smithery.ai",
        "claudemarket.ai",
        "claude-marketplace.com",
        "mcp.so",
    }
)

_DOC_HOSTS = frozenset(
    {
        "readthedocs.io",
        "readthedocs.org",
        "gitbook.io",
        "deepwiki.com",
        "mintlify.app",
    }
)

_IMAGE_EXTS = (".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".ico", ".bmp")

_EXPLICIT_WEBSITE_LABEL_RE = re.compile(
    r"\b(?:official\s+website|project\s+website|project\s+homepage|website|homepage|home\s+page|live\s+site|web\s+app)\b",
    re.IGNORECASE,
)
_MD_LINK_RE = re.compile(r"(?<!!)\[([^\]]{1,120})\]\((https?://[^\s)]+)\)")
_HTML_LINK_RE = re.compile(
    r'<a\s+[^>]*href=["\'](https?://[^"\']+)["\'][^>]*>(.*?)</a>',
    re.IGNORECASE | re.DOTALL,
)
_LABELLED_BARE_URL_RE = re.compile(
    r"(?:^|\n|\|)\s*(?:\*\*|__)?(?:official\s+website|project\s+website|project\s+homepage|website|homepage)(?:\*\*|__)?\s*[:\-–—]\s*(https?://[^\s<>)\"']+)",
    re.IGNORECASE,
)
_GITHUB_REPO_RE = re.compile(r"^https://github\.com/([^/]+)/([^/#?]+)")


def normalize_http_url(raw_url: str | None, *, resolve_dns: bool = False) -> str | None:
    if not raw_url or not isinstance(raw_url, str):
        return None
    cleaned = raw_url.strip().rstrip(".,;)")
    if not cleaned.startswith("https://"):
        return None
    try:
        validate_safe_external_url(cleaned, allowed_domains=[], resolve_dns=resolve_dns)
    except GuardrailViolation:
        return None
    return cleaned


def is_repository_url(url: str) -> bool:
    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    return host in _REPO_HOSTS


def is_documentation_only_url(url: str) -> bool:
    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    path = parsed.path.lower().rstrip("/")
    if host.startswith("docs.") or any(host.endswith(d) for d in _DOC_HOSTS):
        return True
    return bool(path.endswith("/docs") or "/docs/" in path or path.endswith("#readme"))


def is_untrusted_non_website_url(
    url: str,
    *,
    repo_url: str | None = None,
    docs_url: str | None = None,
    source_base_url: str | None = None,
    allow_docs_as_homepage: bool = False,
) -> bool:
    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    path = parsed.path.lower()

    if not host or "." not in host:
        return True
    if path.endswith(_IMAGE_EXTS):
        return True
    if is_repository_url(url):
        return True
    if host in _SOCIAL_HOSTS or host in _SPONSOR_OR_MIRROR_HOSTS:
        return True
    if repo_url and url.rstrip("/").lower() == repo_url.rstrip("/").lower():
        return True
    if source_base_url:
        src_host = (urlparse(source_base_url).hostname or "").lower()
        if src_host and host == src_host:
            return True
    if not allow_docs_as_homepage:
        if docs_url and url.rstrip("/").lower() == docs_url.rstrip("/").lower():
            return True
        if is_documentation_only_url(url):
            return True
    return False


def extract_website_from_github_homepage(
    homepage_raw: str | None,
    *,
    repo_url: str | None = None,
    resolve_dns: bool = False,
) -> tuple[str | None, str | None]:
    """Priority 1: Extract validated project homepage from GitHub repo metadata."""
    clean = normalize_http_url(homepage_raw, resolve_dns=resolve_dns)
    if not clean:
        return None, None
    if is_untrusted_non_website_url(
        clean, repo_url=repo_url, allow_docs_as_homepage=True
    ):
        return None, None
    return clean, "github_homepage"


def extract_website_from_readme(
    readme_text: str,
    *,
    repo_url: str | None = None,
    docs_url: str | None = None,
    resolve_dns: bool = False,
) -> tuple[str | None, str | None]:
    """
    Priority 2: Extract explicitly labelled official/project website URLs from README.
    Rejects badges, sponsors, social profiles, repositories, and documentation-only mirrors.
    """
    if not readme_text:
        return None, None

    candidates: list[str] = []

    for match in _MD_LINK_RE.finditer(readme_text):
        label, url = match.group(1).strip(), match.group(2).strip()
        if _EXPLICIT_WEBSITE_LABEL_RE.search(label):
            candidates.append(url)

    for match in _HTML_LINK_RE.finditer(readme_text):
        url, raw_label = match.group(1).strip(), re.sub(r"<[^>]+>", " ", match.group(2)).strip()
        if _EXPLICIT_WEBSITE_LABEL_RE.search(raw_label):
            candidates.append(url)

    for match in _LABELLED_BARE_URL_RE.finditer(readme_text):
        candidates.append(match.group(1).strip())

    for raw in candidates:
        clean = normalize_http_url(raw, resolve_dns=resolve_dns)
        if not clean:
            continue
        if is_untrusted_non_website_url(
            clean,
            repo_url=repo_url,
            docs_url=docs_url,
            allow_docs_as_homepage=False,
        ):
            continue
        return clean, "readme_labelled_link"

    return None, None


def extract_website_from_manifest(
    manifest_text: str,
    filename: str,
    *,
    repo_url: str | None = None,
    resolve_dns: bool = False,
) -> tuple[str | None, str | None]:
    """Priority 3: Extract validated homepage from package.json or pyproject.toml."""
    if not manifest_text:
        return None, None

    raw_url: str | None = None
    lower_name = filename.lower()
    if lower_name == "package.json":
        try:
            data = json.loads(manifest_text)
            if isinstance(data, dict) and isinstance(data.get("homepage"), str):
                raw_url = data["homepage"]
        except Exception:
            return None, None
    elif lower_name == "pyproject.toml":
        m = re.search(
            r'^(?:Homepage|Website)\s*=\s*["\'](https?://[^"\']+)["\']',
            manifest_text,
            re.IGNORECASE | re.MULTILINE,
        )
        if m:
            raw_url = m.group(1)

    clean = normalize_http_url(raw_url, resolve_dns=resolve_dns)
    if not clean:
        return None, None
    if is_untrusted_non_website_url(
        clean, repo_url=repo_url, allow_docs_as_homepage=False
    ):
        return None, None
    return clean, f"manifest:{lower_name}"


def extract_website_from_source_record(
    homepage_raw: str | None,
    *,
    repo_url: str | None = None,
    docs_url: str | None = None,
    source_base_url: str | None = None,
    resolve_dns: bool = False,
) -> tuple[str | None, str | None]:
    """Priority 4: Validate an explicit website URL supplied by a trusted registry record."""
    clean = normalize_http_url(homepage_raw, resolve_dns=resolve_dns)
    if not clean:
        return None, None
    if is_untrusted_non_website_url(
        clean,
        repo_url=repo_url,
        docs_url=docs_url,
        source_base_url=source_base_url,
        allow_docs_as_homepage=False,
    ):
        return None, None
    return clean, "trusted_source_record"


def parse_github_owner_repo(repo_url: str | None) -> tuple[str, str] | None:
    if not repo_url:
        return None
    m = _GITHUB_REPO_RE.match(repo_url.strip())
    if not m:
        return None
    owner, repo = m.group(1), m.group(2).removesuffix(".git")
    if not owner or not repo:
        return None
    return owner, repo


def enrich_github_repo_website(
    client: httpx.Client,
    *,
    repo_url: str,
    homepage_raw: str | None = None,
    docs_url: str | None = None,
    fetch_remote_files: bool = True,
    resolve_dns: bool = False,
) -> tuple[str | None, str | None]:
    """
    Resolve a trustworthy project website URL from GitHub metadata, README, and manifests.
    Never fabricates a URL and respects bounded timeouts and request limits.
    """
    site, evidence = extract_website_from_github_homepage(
        homepage_raw, repo_url=repo_url, resolve_dns=resolve_dns
    )
    if site:
        return site, evidence

    if not fetch_remote_files:
        return None, None

    parsed = parse_github_owner_repo(repo_url)
    if not parsed:
        return None, None
    owner, repo = parsed

    # Bounded raw.githubusercontent.com fetch avoids consuming GitHub REST API quota
    for readme_name in ("README.md", "readme.md"):
        readme_url = f"https://raw.githubusercontent.com/{owner}/{repo}/HEAD/{readme_name}"
        try:
            validate_safe_external_url(readme_url, allowed_domains=[], resolve_dns=resolve_dns)
            r = client.get(readme_url, timeout=8.0)
            if r.status_code == 200 and r.text:
                site, evidence = extract_website_from_readme(
                    r.text[:131072],
                    repo_url=repo_url,
                    docs_url=docs_url,
                    resolve_dns=resolve_dns,
                )
                if site:
                    return site, evidence
                break
        except Exception:
            continue

    for manifest_name in ("package.json", "pyproject.toml"):
        manifest_url = f"https://raw.githubusercontent.com/{owner}/{repo}/HEAD/{manifest_name}"
        try:
            validate_safe_external_url(manifest_url, allowed_domains=[], resolve_dns=resolve_dns)
            r = client.get(manifest_url, timeout=8.0)
            if r.status_code == 200 and r.text:
                site, evidence = extract_website_from_manifest(
                    r.text[:65536],
                    manifest_name,
                    repo_url=repo_url,
                    resolve_dns=resolve_dns,
                )
                if site:
                    return site, evidence
        except Exception:
            continue

    return None, None
