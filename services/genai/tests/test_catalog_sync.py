"""Catalogue sync: parsing, verification rules, dedupe keys and security (no network)."""
from __future__ import annotations

import json
import os

import pytest

from app.catalog_sync.connectors.mcp_sources import registry_record
from app.catalog_sync.connectors.plugin_marketplaces import parse_manifest
from app.catalog_sync.connectors.skills_sh import parse_skill_page, safe_xml
from app.catalog_sync.http import redact
from app.catalog_sync.records import make_slug, normalize_repo_url


def _registry_item(name: str, latest: bool = True, status: str = "active", **server):
    return {
        "server": {"name": name, "description": "Does things.", "version": "1.0.0", **server},
        "_meta": {"io.modelcontextprotocol.registry/official": {"status": status, "isLatest": latest,
                                                                "updatedAt": "2026-11-26T09:35:04Z"}},
    }


def test_registry_domain_namespace_is_official_with_evidence():
    rec = registry_record(_registry_item(
        "com.stripe/mcp",
        remotes=[{"type": "streamable-http", "url": "https://mcp.stripe.com"}],
        repository={"url": "https://github.com/stripe/agent-toolkit", "source": "github"},
    ))
    assert rec is not None
    assert rec.verification == "official"
    assert rec.evidence[0].type == "mcp_registry_domain_namespace"
    assert "stripe.com" in rec.evidence[0].detail
    assert rec.install_command == "claude mcp add --transport http mcp https://mcp.stripe.com"
    assert rec.canonical_key == "mcp:registry:com.stripe/mcp"


def test_registry_github_namespace_is_community_unless_platform_owner():
    community = registry_record(_registry_item("io.github.someone/tool",
                                               packages=[{"registryType": "npm", "identifier": "@someone/tool"}]))
    assert community.verification == "community"
    assert community.install_command == "claude mcp add tool -- npx -y @someone/tool"
    official = registry_record(_registry_item("io.github.modelcontextprotocol/servers"))
    assert official.verification == "official"


def test_registry_records_env_var_names_but_never_values():
    rec = registry_record(_registry_item("io.github.a/b", packages=[{
        "registryType": "pypi", "identifier": "b-mcp",
        "environmentVariables": [{"name": "API_KEY", "isSecret": True, "value": "sk-should-not-appear"}],
    }]))
    dumped = json.dumps(rec.source_metadata)
    assert "API_KEY" in dumped and "sk-should-not-appear" not in dumped


def test_registry_invalid_name_rejected_and_unsafe_remote_ignored():
    assert registry_record(_registry_item("noslash")) is None
    rec = registry_record(_registry_item("io.github.a/b", remotes=[{"type": "sse", "url": "javascript:alert(1)"}]))
    assert rec.install_command is None


def test_plugin_manifest_yields_individual_plugins_with_stable_source_keys():
    manifest = {
        "name": "acme-tools",
        "owner": {"name": "Acme"},
        "plugins": [
            {"name": "linter", "source": "./plugins/linter", "description": "Lint code", "category": "quality"},
            {"name": "deployer", "source": {"source": "github", "repo": "acme/deployer"}, "description": "Deploy"},
            {"name": "broken"},  # no source: skipped
            "not-an-object",
        ],
    }
    records, err = parse_manifest("Acme/tools", ".claude-plugin/marketplace.json", manifest)
    assert err is None
    assert [r.name for r in records] == ["linter", "deployer"]
    assert records[0].canonical_key == "plugin:acme/tools/plugins/linter:linter"
    assert records[1].canonical_key == "plugin:acme/deployer:deployer"
    assert records[0].install_command == "/plugin marketplace add Acme/tools\n/plugin install linter@acme-tools"
    assert all(r.verification == "community" for r in records)


def test_same_plugin_in_two_marketplaces_has_same_key():
    entry = {"name": "deployer", "source": {"source": "github", "repo": "acme/deployer"}}
    a, _ = parse_manifest("one/market", ".claude-plugin/marketplace.json", {"name": "m1", "plugins": [entry]})
    b, _ = parse_manifest("two/market", ".claude-plugin/marketplace.json", {"name": "m2", "plugins": [entry]})
    assert a[0].canonical_key == b[0].canonical_key


def test_anthropic_marketplace_plugins_are_official():
    records, _ = parse_manifest("anthropics/claude-plugins-official", ".claude-plugin/marketplace.json",
                                {"name": "claude-plugins-official", "plugins": [{"name": "x", "source": "./x"}]})
    assert records[0].verification == "official"
    assert any(e.type == "platform_owner" for e in records[0].evidence)


def test_manifest_without_plugins_rejected_and_shell_metachars_not_in_install_command():
    assert parse_manifest("a/b", ".claude-plugin/marketplace.json", {"name": "m"})[1] == "manifest_without_plugins"
    records, _ = parse_manifest("a/b", ".claude-plugin/marketplace.json",
                                {"name": "m; rm -rf /", "plugins": [{"name": "p", "source": "./p"}]})
    assert records[0].install_command is None


SKILL_PAGE = """<html><head><title>x</title></head><body>
<a href="https://github.com/vercel-labs/skills">repo</a>
<code>npx skills add vercel-labs/skills --skill find-skills</code>
<script type="application/ld+json">{"@type":"SoftwareApplication","name":"find-skills",
"description":"Helps users discover skills.","publisher":{"name":"vercel-labs"},
"interactionStatistic":{"interactionType":"https://schema.org/InstallAction","userInteractionCount":4789520}}</script>
</body></html>"""


def test_skill_page_parsed_from_structured_data():
    rec = parse_skill_page("https://www.skills.sh/vercel-labs/skills/find-skills", SKILL_PAGE, "2026-12-01")
    assert rec.canonical_key == "skill:vercel-labs/skills/find-skills"
    assert rec.install_count == 4789520 and rec.install_count_source == "skills.sh installs"
    assert rec.repo_url == "https://github.com/vercel-labs/skills"
    assert rec.install_command == "npx skills add vercel-labs/skills --skill find-skills"
    assert rec.verification == "community"  # identity known; official only with explicit evidence


def test_skill_page_without_structured_data_or_bad_url_rejected():
    assert parse_skill_page("https://www.skills.sh/a/b/c", "<html></html>", None) is None
    assert parse_skill_page("https://evil.example/a/b/c", SKILL_PAGE, None) is None


def test_popularity_never_makes_a_skill_official():
    page = SKILL_PAGE.replace("4789520", "999999999")
    rec = parse_skill_page("https://www.skills.sh/vercel-labs/skills/find-skills", page, None)
    assert rec.verification != "official"


def test_safe_xml_rejects_entities_and_doctype():
    with pytest.raises(ValueError):
        safe_xml(b'<?xml version="1.0"?><!DOCTYPE x [<!ENTITY a "aaaa">]><x>&a;</x>')
    assert safe_xml(b"<urlset><url><loc>https://x</loc></url></urlset>").tag == "urlset"


def test_redact_hides_github_tokens(monkeypatch):
    monkeypatch.setenv("GITHUB_TOKEN", "ghp_" + "A" * 36)
    assert "ghp_" not in redact(f"401 for https://api.github.com?t={os.environ['GITHUB_TOKEN']}")
    assert redact("token github_pat_" + "b" * 40) == "token [REDACTED]"


def test_slug_and_repo_normalisation_are_deterministic():
    assert make_slug("skill", "Find Skills!", "k1") == make_slug("skill", "Find Skills!", "k1")
    assert make_slug("skill", "x", "k1") != make_slug("skill", "x", "k2")
    assert normalize_repo_url("https://www.GitHub.com/Foo/Bar.git/tree/main") == "https://github.com/foo/bar"
    assert normalize_repo_url("javascript:alert(1)") is None


def test_hosting_namespace_is_never_official():
    rec = registry_record(_registry_item("ai.smithery/someone-server"), frozenset({"ai.smithery"}))
    assert rec.verification == "community"
    assert rec.evidence[0].type == "mcp_registry_hosting_namespace"


@pytest.mark.parametrize("ident", ["pkg; rm -rf ~", "$(curl evil.sh)", "`id`", "a|b", "pkg && x", "-rf", "x y"])
def test_install_command_rejects_shell_metacharacters_in_package(ident):
    rec = registry_record(_registry_item("io.github.a/b", packages=[{"registryType": "npm", "identifier": ident}]))
    assert rec.install_command is None


@pytest.mark.parametrize("url", ["https://x.test/mcp;id", "https://x.test/$(id)", "https://x.test/a b", "https://x.test/`id`"])
def test_install_command_rejects_unsafe_remote_urls(url):
    rec = registry_record(_registry_item("io.github.a/b", remotes=[{"type": "streamable-http", "url": url}]))
    assert rec.install_command is None


def test_install_command_sanitises_server_short_name():
    rec = registry_record(_registry_item("io.github.a/b;id", packages=[{"registryType": "npm", "identifier": "@a/b"}]))
    assert rec.install_command == "claude mcp add b-id -- npx -y @a/b"


def test_remote_url_with_query_is_shell_quoted():
    rec = registry_record(_registry_item("io.github.a/b", remotes=[{"type": "streamable-http",
                                                                     "url": "https://x.test/mcp?a=1&b=2"}]))
    assert rec.install_command == "claude mcp add --transport http b 'https://x.test/mcp?a=1&b=2'"


def test_github_account_url_is_not_a_repository():
    from app.catalog_sync.records import github_owner_repo

    assert github_owner_repo("https://github.com/someone") is None
    assert github_owner_repo("https://github.com/someone/") is None
    assert github_owner_repo("https://github.com/a/b/tree/main") == ("a", "b")


def test_verbatim_plugin_copies_share_a_dedupe_key_but_generic_blurbs_do_not():
    from app.catalog_sync.connectors.plugin_marketplaces import copy_dedupe_key

    desc = "Reviews pull requests for security issues and suggests concrete fixes."
    assert copy_dedupe_key("Reviewer", desc) == copy_dedupe_key("reviewer", "  " + desc.upper() + " ")
    assert copy_dedupe_key("reviewer", desc) != copy_dedupe_key("other", desc)
    assert copy_dedupe_key("reviewer", "A plugin.") is None
