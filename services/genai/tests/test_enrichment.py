from app.sources.enrichment import extract_structured_documentation


def test_extract_structured_documentation_honest_unknowns() -> None:
    doc = extract_structured_documentation(
        name="Blender MCP",
        tool_type="mcp",
        description="Connect Blender to Claude via MCP.",
        readme_text="# Blender MCP\nRequires Python 3.10+ and uvx.\n- Procedural scene editing\n- PBR material setup",
        source_url="https://github.com/ahujasid/blender-mcp",
    )

    assert doc["name"] == "Blender MCP"
    assert "Python 3.10+ / uvx" in doc["prerequisites"]
    assert len(doc["capabilities"]) == 2
    assert doc["compatibilityStatus"] == "unknown"
    assert doc["reviewStatus"] == "pending_review"
