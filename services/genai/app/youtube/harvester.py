from __future__ import annotations

import re
import xml.etree.ElementTree as ET
from datetime import UTC, datetime
from typing import Any

import httpx

ATOM_NS = {"atom": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015", "media": "http://search.yahoo.com/mrss/"}

OFFICIAL_AND_ECOSYSTEM_CHANNELS = [
    {
        "youtubeChannelId": "UCrDwWp7EBBv4NwvScIpBDOA",
        "handle": "@anthropic-ai",
        "name": "Anthropic",
        "channelUrl": "https://www.youtube.com/@anthropic-ai",
        "description": "Official Anthropic YouTube channel covering Claude models, Claude Code, MCP, and safety research.",
        "officialClassification": "official",
        "topicsCovered": ["Claude Code", "Claude Fundamentals", "MCP Development", "Context Engineering"],
    },
    {
        "youtubeChannelId": "UCC-lyoTfSrcJzA1ab3APAgw",
        "handle": "@LangChain",
        "name": "LangChain",
        "channelUrl": "https://www.youtube.com/@LangChain",
        "description": "Official LangChain & LangGraph channel covering stateful agent architectures, RAG, memory, and LangSmith evals.",
        "officialClassification": "official",
        "topicsCovered": ["LangGraph", "RAG & Context Memory", "Agent Evaluation", "Context Engineering"],
    },
    {
        "youtubeChannelId": "UCiHVTkJtWSdc9N3h0nUGWLg",
        "handle": "@n8n-io",
        "name": "n8n",
        "channelUrl": "https://www.youtube.com/@n8n-io",
        "description": "Official n8n workflow automation channel covering AI agents, MCP integrations, webhooks, and debugging.",
        "officialClassification": "official",
        "topicsCovered": ["n8n Workflows", "Workflow Automation", "MCP Development"],
    },
]

CURATED_REAL_VIDEO_IDS = [
    {"youtube_video_id": "6eBSHbLKuN0", "topic_slugs": ["claude-code", "claude-fundamentals"], "category_slug": "claude-ecosystem", "difficulty": "beginner"},
    {"youtube_video_id": "kQmXtrmQ5Zg", "topic_slugs": ["mcp-development", "claude-fundamentals"], "category_slug": "ai-development", "difficulty": "intermediate"},
]


def _slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:68] or "claude-video"


def _classify_video(title: str, description: str) -> tuple[str, list[dict[str, str]], str]:
    low = f"{title} {description}".lower()
    topics: list[dict[str, str]] = []
    if "claude code" in low:
        topics.append({"slug": "claude-code", "name": "Claude Code"})
    if "mcp" in low or "model context protocol" in low:
        topics.append({"slug": "mcp-development", "name": "MCP Development"})
    if "langgraph" in low or "langchain" in low or "subagent" in low:
        topics.append({"slug": "langgraph", "name": "LangGraph"})
    if "rag" in low or "retriev" in low or "memory" in low:
        topics.append({"slug": "rag-and-memory", "name": "RAG & Context Memory"})
    if "eval" in low:
        topics.append({"slug": "agent-evaluation", "name": "Agent Evaluation"})
    if "n8n" in low or "workflow" in low or "webhook" in low:
        topics.append({"slug": "n8n", "name": "n8n Workflows"})
    if "skill" in low:
        topics.append({"slug": "claude-skills", "name": "Claude Skills"})
    if "context" in low or "prompt" in low:
        topics.append({"slug": "context-engineering", "name": "Context Engineering"})
    if not topics:
        topics.append({"slug": "claude-fundamentals", "name": "Claude Fundamentals"})

    cat_slug = "claude-ecosystem"
    if any(t["slug"] in ("mcp-development", "langgraph", "rag-and-memory", "agent-evaluation") for t in topics):
        cat_slug = "ai-development"
    elif any(t["slug"] == "n8n" for t in topics):
        cat_slug = "automation"

    diff = "intermediate"
    if any(k in low for k in ("intro", "getting started", "course", "101", "mastering", "levels")):
        diff = "beginner"
    elif any(k in low for k in ("deep dive", "production", "eval", "architecture", "benchmark", "advanced")):
        diff = "advanced"
    return cat_slug, topics[:3], diff


def harvest_real_youtube_catalog(client: httpx.Client) -> dict[str, Any]:
    """
    Collect real, publicly verifiable YouTube videos via official Atom RSS feeds
    and verify every entry live via YouTube oEmbed (`youtube.com/oembed`).
    """
    now_iso = datetime.now(UTC).isoformat()
    seen_ids: dict[str, dict[str, Any]] = {}
    channels_out: list[dict[str, Any]] = []
    verified_count = 0
    unavailable_count = 0

    for ch in OFFICIAL_AND_ECOSYSTEM_CHANNELS:
        ch_id = ch["youtubeChannelId"]
        channels_out.append({**ch, "lastVerifiedAt": now_iso})
        feed_url = f"https://www.youtube.com/feeds/videos.xml?channel_id={ch_id}"
        try:
            r = client.get(feed_url)
            if r.status_code != 200:
                continue
            root = ET.fromstring(r.text)
            for entry in root.findall("atom:entry", ATOM_NS):
                vid_el = entry.find("yt:videoId", ATOM_NS)
                title_el = entry.find("atom:title", ATOM_NS)
                pub_el = entry.find("atom:published", ATOM_NS)
                desc_el = entry.find("media:group/media:description", ATOM_NS)
                if vid_el is None or not vid_el.text or title_el is None or not title_el.text:
                    continue
                vid_id = vid_el.text.strip()
                title = title_el.text.strip()
                published = pub_el.text.strip() if pub_el is not None and pub_el.text else None
                raw_desc = desc_el.text.strip() if desc_el is not None and desc_el.text else ""
                seen_ids[vid_id] = {
                    "youtubeVideoId": vid_id,
                    "title": title,
                    "description": raw_desc[:600] if raw_desc else f"Published by {ch['name']} on YouTube.",
                    "publishedAt": published,
                    "channel": ch,
                    "provenanceSource": "youtube_atom_rss+oembed",
                }
        except Exception:
            continue

    # Verify curated cross-ecosystem workshop IDs (e.g. AI Engineer MCP Workshop) via oEmbed
    for item in CURATED_REAL_VIDEO_IDS:
        vid_id = item["youtube_video_id"]
        if vid_id not in seen_ids:
            seen_ids[vid_id] = {
                "youtubeVideoId": vid_id,
                "title": "",
                "description": "",
                "publishedAt": None,
                "channel": None,
                "provenanceSource": "youtube_oembed",
                "presetCategory": item["category_slug"],
                "presetDifficulty": item["difficulty"],
            }

    videos_out: list[dict[str, Any]] = []
    seen_slugs: set[str] = set()
    for vid_id, rec in seen_ids.items():
        canonical_url = f"https://www.youtube.com/watch?v={vid_id}"
        oembed_res = client.get("https://www.youtube.com/oembed", params={"url": canonical_url, "format": "json"})
        if oembed_res.status_code != 200:
            unavailable_count += 1
            continue
        verified_count += 1
        oe = oembed_res.json()
        title = str(oe.get("title") or rec["title"]).strip()
        if not title:
            continue
        author_name = str(oe.get("author_name") or (rec["channel"]["name"] if rec["channel"] else "YouTube Creator")).strip()
        author_url = str(oe.get("author_url") or (rec["channel"]["channelUrl"] if rec["channel"] else "https://www.youtube.com")).strip()
        thumb = str(oe.get("thumbnail_url") or f"https://i.ytimg.com/vi/{vid_id}/hqdefault.jpg")

        ch_meta = rec["channel"] or next(
            (c for c in OFFICIAL_AND_ECOSYSTEM_CHANNELS if c["name"].lower() == author_name.lower()),
            None,
        )
        is_official = bool(ch_meta and ch_meta["officialClassification"] == "official")
        cat_slug, topics, diff = _classify_video(title, rec["description"])
        if rec.get("presetCategory"):
            cat_slug = str(rec["presetCategory"])
        if rec.get("presetDifficulty"):
            diff = str(rec["presetDifficulty"])

        base_slug = _slugify(title)
        slug = base_slug if base_slug not in seen_slugs else f"{base_slug}-{vid_id.lower()}"
        seen_slugs.add(slug)

        if not ch_meta and author_name:
            ch_id_synth = f"oembed-{_slugify(author_name)}"
            if not any(
                c["youtubeChannelId"] == ch_id_synth or c["name"].lower() == author_name.lower()
                for c in channels_out
            ):
                channels_out.append({
                    "youtubeChannelId": ch_id_synth,
                    "handle": None,
                    "name": author_name,
                    "channelUrl": author_url,
                    "description": f"Creator verified via YouTube oEmbed ({author_url}).",
                    "officialClassification": "community",
                    "topicsCovered": [t["name"] for t in topics],
                    "lastVerifiedAt": now_iso,
                })

        videos_out.append({
            "youtubeVideoId": vid_id,
            "slug": slug,
            "canonicalUrl": canonical_url,
            "title": title,
            "description": rec["description"] or f"{title} by {author_name}.",
            "whyUseful": f"Real {author_name} release verified via YouTube oEmbed on {now_iso[:10]}.",
            "prerequisites": [],
            "thumbnailUrl": thumb,
            "channelName": author_name,
            "channelUrl": author_url,
            "channelClassification": "official" if is_official else "community",
            "categorySlug": cat_slug,
            "durationSeconds": None,
            "durationLabel": None,
            "publishedAt": rec["publishedAt"],
            "difficulty": diff,
            "isFeatured": vid_id in ("6eBSHbLKuN0", "kQmXtrmQ5Zg"),
            "isOfficial": is_official,
            "popularityScore": 0,
            "availabilityStatus": "available",
            "embeddingAllowed": True,
            "transcriptAvailable": False,
            "provenanceSource": rec["provenanceSource"],
            "verifiedAt": now_iso,
            "topics": topics,
        })

    return {
        "harvestedAt": now_iso,
        "verifiedCount": verified_count,
        "unavailableCount": unavailable_count,
        "channels": channels_out,
        "videos": videos_out,
    }
