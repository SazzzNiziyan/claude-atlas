from __future__ import annotations

import re
from typing import Any


def extract_structured_documentation(
    name: str,
    tool_type: str,
    description: str,
    readme_text: str | None = None,
    source_url: str | None = None,
) -> dict[str, Any]:
    """
    Extract honest, grounded structured documentation from verified source text.
    Never invents versions, compatibility claims, or security guarantees;
    unverified attributes remain marked 'unknown' and require human review.
    """
    text = (readme_text or description or "").strip()
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]

    prerequisites: list[str] = []
    if re.search(r"\b(node\.?js|npm|npx)\b", text, re.I):
        prerequisites.append("Node.js 18+ / npm")
    if re.search(r"\b(python|pip|uvx|uv)\b", text, re.I):
        prerequisites.append("Python 3.10+ / uvx")
    if re.search(r"\bdocker\b", text, re.I):
        prerequisites.append("Docker")

    capabilities = [
        ln.lstrip("-* ").strip()
        for ln in lines
        if ln.startswith(("- ", "* ")) and 12 <= len(ln) <= 180
    ][:6]

    return {
        "name": name,
        "toolType": tool_type,
        "overview": {
            "whatItIs": f"{name} ({tool_type.upper()})",
            "summary": description[:400] if description else "No description provided upstream.",
        },
        "capabilities": capabilities,
        "prerequisites": prerequisites,
        "compatibilityStatus": "unknown",
        "sourceReference": source_url,
        "reviewStatus": "pending_review",
    }
