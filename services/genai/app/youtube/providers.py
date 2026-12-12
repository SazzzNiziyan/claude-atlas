from __future__ import annotations

import hashlib
import json
import re
import time
import xml.etree.ElementTree as ET
from dataclasses import dataclass, field
from typing import Any, Protocol
from urllib.parse import parse_qs, urlparse

import httpx

from app.config import get_settings
from app.security.guardrails import GuardrailViolation

YOUTUBE_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")

# Curated official & credible channels for public Atom feed discovery when YOUTUBE_API_KEY is unset
PUBLIC_SEEDED_CHANNELS: dict[str, dict[str, str]] = {
    "UCrDwWp7EBBv4NwvScIpBDOA": {"name": "Anthropic", "handle": "@anthropic-ai", "classification": "official"},
    "UCC-lyoTfSrcJzA1ab3APAgw": {"name": "LangChain", "handle": "@LangChain", "classification": "official"},
    "UCiHVTkJtWSdc9N3h0nUGWLg": {"name": "n8n", "handle": "@n8n-io", "classification": "official"},
}


@dataclass
class YouTubeCandidate:
    youtube_video_id: str
    canonical_url: str
    title: str
    description: str
    thumbnail_url: str
    channel_id: str
    channel_name: str
    channel_url: str
    official_classification: str = "community"
    published_at: str | None = None
    duration_seconds: int | None = None
    duration_label: str | None = None
    availability_status: str = "available"
    embedding_allowed: bool = True
    provenance_source: str = "youtube_oembed"
    transcript_available: bool = False
    transcript_text: str | None = None
    extra: dict[str, Any] = field(default_factory=dict)


def extract_youtube_video_id(url_or_id: str) -> str:
    """
    Strictly validate a YouTube video ID or HTTPS YouTube URL.
    Rejects non-YouTube domains, non-HTTPS URLs, and malformed video IDs.
    """
    raw = url_or_id.strip()
    if YOUTUBE_ID_RE.match(raw):
        return raw

    parsed = urlparse(raw)
    if parsed.scheme != "https":
        raise GuardrailViolation("invalid_youtube_url", "YouTube URL must use HTTPS.")
    host = (parsed.hostname or "").lower()
    if host not in {"www.youtube.com", "youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com"}:
        raise GuardrailViolation("invalid_youtube_host", f"Host '{host}' is not a permitted YouTube domain.")

    vid: str | None = None
    if host == "youtu.be":
        vid = parsed.path.lstrip("/").split("/")[0]
    elif parsed.path == "/watch":
        vid = (parse_qs(parsed.query).get("v") or [None])[0]
    elif parsed.path.startswith(("/embed/", "/shorts/", "/live/")):
        parts = [p for p in parsed.path.split("/") if p]
        if len(parts) >= 2:
            vid = parts[1]

    if not vid or not YOUTUBE_ID_RE.match(vid):
        raise GuardrailViolation("invalid_youtube_id", "Could not extract a valid 11-character YouTube video ID.")
    return vid


class YouTubeProvider(Protocol):
    provider_name: str

    def search_videos(self, query: str, max_results: int = 8) -> list[YouTubeCandidate]: ...
    def inspect_video(self, youtube_video_id: str) -> YouTubeCandidate: ...


def _parse_iso8601_duration(iso_dur: str) -> tuple[int | None, str | None]:
    m = re.match(r"^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$", iso_dur or "")
    if not m:
        return None, None
    h = int(m.group(1) or 0)
    mins = int(m.group(2) or 0)
    secs = int(m.group(3) or 0)
    total = h * 3600 + mins * 60 + secs
    label = f"{h}:{mins:02d}:{secs:02d}" if h else f"{mins}:{secs:02d}"
    return total, label


class YouTubeDataAPIProvider:
    """Official YouTube Data API v3 provider (used when YOUTUBE_API_KEY is configured)."""

    provider_name = "youtube_data_api_v3"

    def __init__(self, api_key: str, client: httpx.Client | None = None) -> None:
        self.api_key = api_key
        self._client = client

    def _get(self, path: str, params: dict[str, Any]) -> dict[str, Any]:
        merged = {**params, "key": self.api_key}
        url = f"https://www.googleapis.com/youtube/v3/{path}"
        if self._client is not None:
            resp = self._client.get(url, params=merged, timeout=10.0)
        else:
            with httpx.Client(timeout=10.0) as c:
                resp = c.get(url, params=merged)
        resp.raise_for_status()
        return resp.json()

    def search_videos(self, query: str, max_results: int = 8) -> list[YouTubeCandidate]:
        capped = max(1, min(max_results, 15))
        search_json = self._get(
            "search",
            {"part": "snippet", "type": "video", "q": query, "maxResults": capped, "relevanceLanguage": "en"},
        )
        video_ids = [
            item["id"]["videoId"]
            for item in search_json.get("items", [])
            if item.get("id", {}).get("videoId")
        ]
        if not video_ids:
            return []

        details_json = self._get(
            "videos",
            {"part": "snippet,contentDetails,status", "id": ",".join(video_ids)},
        )
        results: list[YouTubeCandidate] = []
        for item in details_json.get("items", []):
            vid = item["id"]
            snip = item.get("snippet", {})
            status = item.get("status", {})
            cd = item.get("contentDetails", {})
            dur_s, dur_lbl = _parse_iso8601_duration(cd.get("duration", ""))
            privacy = status.get("privacyStatus", "public")
            embeddable = bool(status.get("embeddable", True))
            avail = "available"
            if privacy == "private":
                avail = "private"
            elif not embeddable:
                avail = "embed_disabled"
            ch_id = snip.get("channelId", "unknown")
            results.append(
                YouTubeCandidate(
                    youtube_video_id=vid,
                    canonical_url=f"https://www.youtube.com/watch?v={vid}",
                    title=snip.get("title", vid),
                    description=snip.get("description", ""),
                    thumbnail_url=f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg",
                    channel_id=ch_id,
                    channel_name=snip.get("channelTitle", "YouTube Creator"),
                    channel_url=f"https://www.youtube.com/channel/{ch_id}",
                    official_classification="official" if ch_id in PUBLIC_SEEDED_CHANNELS else "community",
                    published_at=snip.get("publishedAt"),
                    duration_seconds=dur_s,
                    duration_label=dur_lbl,
                    availability_status=avail,
                    embedding_allowed=embeddable,
                    provenance_source="youtube_data_api_v3",
                )
            )
        return results

    def inspect_video(self, youtube_video_id: str) -> YouTubeCandidate:
        details = self._get(
            "videos",
            {"part": "snippet,contentDetails,status", "id": youtube_video_id},
        )
        items = details.get("items", [])
        if not items:
            return YouTubeCandidate(
                youtube_video_id=youtube_video_id,
                canonical_url=f"https://www.youtube.com/watch?v={youtube_video_id}",
                title=youtube_video_id,
                description="",
                thumbnail_url=f"https://i.ytimg.com/vi/{youtube_video_id}/hqdefault.jpg",
                channel_id="unknown",
                channel_name="Unknown",
                channel_url="https://www.youtube.com",
                availability_status="unavailable",
                embedding_allowed=False,
                provenance_source="youtube_data_api_v3",
            )
        item = items[0]
        snip = item.get("snippet", {})
        status = item.get("status", {})
        cd = item.get("contentDetails", {})
        dur_s, dur_lbl = _parse_iso8601_duration(cd.get("duration", ""))
        embeddable = bool(status.get("embeddable", True))
        privacy = status.get("privacyStatus", "public")
        avail = "private" if privacy == "private" else ("embed_disabled" if not embeddable else "available")
        ch_id = snip.get("channelId", "unknown")
        return YouTubeCandidate(
            youtube_video_id=youtube_video_id,
            canonical_url=f"https://www.youtube.com/watch?v={youtube_video_id}",
            title=snip.get("title", youtube_video_id),
            description=snip.get("description", ""),
            thumbnail_url=f"https://i.ytimg.com/vi/{youtube_video_id}/hqdefault.jpg",
            channel_id=ch_id,
            channel_name=snip.get("channelTitle", "YouTube Creator"),
            channel_url=f"https://www.youtube.com/channel/{ch_id}",
            official_classification="official" if ch_id in PUBLIC_SEEDED_CHANNELS else "community",
            published_at=snip.get("publishedAt"),
            duration_seconds=dur_s,
            duration_label=dur_lbl,
            availability_status=avail,
            embedding_allowed=embeddable,
            provenance_source="youtube_data_api_v3",
        )


class PublicYouTubeProvider:
    """
    Permitted public metadata provider using YouTube oEmbed and official
    channel Atom RSS feeds when YOUTUBE_API_KEY is not configured.
    """

    provider_name = "public_oembed_atom"

    def __init__(self, client: httpx.Client | None = None) -> None:
        self._client = client

    def _fetch(self, url: str, params: dict[str, Any] | None = None) -> httpx.Response:
        if self._client is not None:
            return self._client.get(url, params=params, timeout=8.0)
        with httpx.Client(timeout=8.0) as c:
            return c.get(url, params=params)

    def inspect_video(self, youtube_video_id: str) -> YouTubeCandidate:
        canonical = f"https://www.youtube.com/watch?v={youtube_video_id}"
        resp = self._fetch("https://www.youtube.com/oembed", {"url": canonical, "format": "json"})

        if resp.status_code == 200:
            data = resp.json()
            author_url = data.get("author_url", "https://www.youtube.com")
            ch_id = author_url.rstrip("/").split("/")[-1] or "community"
            return YouTubeCandidate(
                youtube_video_id=youtube_video_id,
                canonical_url=canonical,
                title=data.get("title", youtube_video_id),
                description=f"Published by {data.get('author_name', 'YouTube Creator')} on YouTube.",
                thumbnail_url=data.get("thumbnail_url", f"https://i.ytimg.com/vi/{youtube_video_id}/hqdefault.jpg"),
                channel_id=ch_id,
                channel_name=data.get("author_name", "YouTube Creator"),
                channel_url=author_url,
                official_classification="official" if "anthropic" in author_url.lower() or "langchain" in author_url.lower() or "n8n" in author_url.lower() else "community",
                availability_status="available",
                embedding_allowed=True,
                provenance_source="youtube_oembed",
            )

        avail = "embed_disabled" if resp.status_code in (401, 403) else "unavailable"
        return YouTubeCandidate(
            youtube_video_id=youtube_video_id,
            canonical_url=canonical,
            title=youtube_video_id,
            description="",
            thumbnail_url=f"https://i.ytimg.com/vi/{youtube_video_id}/hqdefault.jpg",
            channel_id="unknown",
            channel_name="Unavailable",
            channel_url="https://www.youtube.com",
            availability_status=avail,
            embedding_allowed=False,
            provenance_source="youtube_oembed",
            extra={"http_status": resp.status_code},
        )

    def search_videos(self, query: str, max_results: int = 8) -> list[YouTubeCandidate]:
        """Search permitted official Atom RSS channel feeds matching query terms."""
        terms = [t for t in re.findall(r"[a-z0-9]{2,}", query.lower())]
        matches: list[tuple[int, YouTubeCandidate]] = []
        ns = {"atom": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}

        for channel_id, meta in PUBLIC_SEEDED_CHANNELS.items():
            try:
                resp = self._fetch(f"https://www.youtube.com/feeds/videos.xml?channel_id={channel_id}")
                if resp.status_code != 200:
                    continue
                root = ET.fromstring(resp.text)
                for entry in root.findall("atom:entry", ns):
                    vid = entry.findtext("yt:videoId", default="", namespaces=ns)
                    title = entry.findtext("atom:title", default="", namespaces=ns)
                    pub = entry.findtext("atom:published", default="", namespaces=ns)
                    if not vid or not title:
                        continue
                    hay = f"{title} {meta['name']}".lower()
                    score = sum(1 for t in terms if t in hay)
                    if not terms or score > 0:
                        matches.append(
                            (
                                score,
                                YouTubeCandidate(
                                    youtube_video_id=vid,
                                    canonical_url=f"https://www.youtube.com/watch?v={vid}",
                                    title=title,
                                    description=f"Official upload from {meta['name']} ({meta['handle']}).",
                                    thumbnail_url=f"https://i.ytimg.com/vi/{vid}/hqdefault.jpg",
                                    channel_id=channel_id,
                                    channel_name=meta["name"],
                                    channel_url=f"https://www.youtube.com/{meta['handle']}",
                                    official_classification=meta["classification"],
                                    published_at=pub or None,
                                    availability_status="available",
                                    embedding_allowed=True,
                                    provenance_source="youtube_atom_rss",
                                ),
                            )
                        )
            except Exception:
                continue

        matches.sort(key=lambda pair: pair[0], reverse=True)
        return [c for _, c in matches[:max_results]]


class YouTubeSearchCache:
    """Redis-backed search cache with local TTL fallback to protect YouTube API quota."""

    def __init__(self, redis_client: Any = None, ttl_seconds: int | None = None) -> None:
        self.redis = redis_client
        self.ttl = ttl_seconds or get_settings().youtube_cache_ttl_seconds
        self._local: dict[str, tuple[float, list[dict[str, Any]]]] = {}

    @staticmethod
    def _key(provider_name: str, query: str) -> str:
        norm = f"{provider_name}:{' '.join(query.lower().split())}"
        return f"atlas:yt_search:{hashlib.sha256(norm.encode('utf-8')).hexdigest()}"

    def get(self, provider_name: str, query: str) -> list[YouTubeCandidate] | None:
        k = self._key(provider_name, query)
        if self.redis is not None:
            try:
                raw = self.redis.get(k)
                if raw:
                    return [YouTubeCandidate(**row) for row in json.loads(raw)]
            except Exception:
                pass
        entry = self._local.get(k)
        if entry and entry[0] > time.time():
            return [YouTubeCandidate(**row) for row in entry[1]]
        return None

    def set(self, provider_name: str, query: str, items: list[YouTubeCandidate]) -> None:
        k = self._key(provider_name, query)
        serialized = [item.__dict__ for item in items]
        if self.redis is not None:
            try:
                self.redis.setex(k, self.ttl, json.dumps(serialized))
                return
            except Exception:
                pass
        self._local[k] = (time.time() + self.ttl, serialized)


def get_youtube_provider() -> YouTubeProvider:
    settings = get_settings()
    if settings.has_youtube_api:
        return YouTubeDataAPIProvider(api_key=settings.youtube_api_key)
    return PublicYouTubeProvider()
