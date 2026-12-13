"""Catalogue sync persistence against a real PostgreSQL (throwaway test database).

Skipped unless CATALOG_SYNC_TEST_DATABASE_URL points at a migrated + seeded
database that may be written to (never the main catalogue database).
"""
from __future__ import annotations

import os
import uuid

import pytest

from app.catalog_sync.records import CatalogRecord
from app.catalog_sync.store import CatalogStore, RunCounts

DB_URL = os.environ.get("CATALOG_SYNC_TEST_DATABASE_URL", "")
pytestmark = pytest.mark.skipif(not DB_URL, reason="CATALOG_SYNC_TEST_DATABASE_URL not set")


@pytest.fixture()
def store():
    s = CatalogStore(DB_URL)
    tag = uuid.uuid4().hex[:8]
    s.test_prefix = f"test-{tag}"  # type: ignore[attr-defined]
    yield s
    with s.conn.cursor() as cur:
        cur.execute("DELETE FROM tools WHERE canonical_key LIKE %s OR external_id LIKE %s",
                    (f"%{s.test_prefix}%", f"%{s.test_prefix}%"))  # type: ignore[attr-defined]
        cur.execute("DELETE FROM sources WHERE base_url LIKE %s", (f"%{s.test_prefix}%",))  # type: ignore[attr-defined]
    s.conn.commit()
    s.close()


def _src(store, suffix="a"):
    return store.ensure_source(f"Test {suffix}", f"https://example.test/{store.test_prefix}/{suffix}", "registry", "json_api", 1)


def _rec(store, key="one", **kw):
    p = store.test_prefix
    base = dict(tool_type="mcp", canonical_key=f"mcp:{p}:{key}", name=f"Server {key}", description="A server.",
                official_url=f"https://example.test/{p}/{key}", external_id=f"{p}-{key}")
    base.update(kw)
    return CatalogRecord(**base)


def _count(store, key_like):
    with store.conn.cursor() as cur:
        cur.execute("SELECT count(*) AS n FROM tools WHERE canonical_key LIKE %s", (key_like,))
        return cur.fetchone()["n"]


def test_upsert_is_idempotent(store):
    sid, c1, c2 = _src(store), RunCounts(), RunCounts()
    store.upsert([_rec(store)], sid, c1)
    store.upsert([_rec(store)], sid, c2)
    assert (c1.inserted, c2.inserted, c2.unchanged) == (1, 0, 1)
    assert _count(store, f"%{store.test_prefix}%") == 1


def test_seeded_row_is_adopted_not_duplicated(store):
    sid = _src(store)
    p = store.test_prefix
    with store.conn.cursor() as cur:
        cur.execute("SELECT id FROM categories WHERE slug = 'mcp-servers'")
        cat = cur.fetchone()["id"]
        cur.execute(
            """INSERT INTO tools (slug, external_id, name, tool_type, tagline, description, category_id,
               official_url, repo_url, publication_status)
               VALUES (%s, %s, 'Legacy', 'mcp', 't', 'd', %s, 'https://x', %s, 'published')""",
            (f"legacy-{p}", f"{p}-legacy", cat, f"https://github.com/{p}/legacy"),
        )
    store.conn.commit()
    counts = RunCounts()
    store.upsert([_rec(store, "legacy", repo_url=f"https://github.com/{p}/legacy",
                       legacy_external_ids=[f"{p}-legacy"])], sid, counts)
    assert counts.inserted == 0 and counts.updated == 1
    with store.conn.cursor() as cur:
        cur.execute("SELECT count(*) AS n FROM tools WHERE external_id LIKE %s OR canonical_key LIKE %s",
                    (f"%{p}%", f"%{p}%"))
        assert cur.fetchone()["n"] == 1


def test_cross_source_duplicate_is_merged_with_provenance(store):
    a, b = _src(store, "a"), _src(store, "b")
    counts = RunCounts()
    store.upsert([_rec(store, "reg", dedupe_key=f"mcp-src:{store.test_prefix}/x/")], a, counts)
    store.upsert([_rec(store, "smi", dedupe_key=f"mcp-src:{store.test_prefix}/x/", install_count=42,
                       install_count_source="Smithery uses")], b, counts)
    assert counts.inserted == 1 and counts.duplicate == 1
    with store.conn.cursor() as cur:
        cur.execute("SELECT id, install_count FROM tools WHERE canonical_key LIKE %s", (f"%{store.test_prefix}%",))
        rows = cur.fetchall()
        assert len(rows) == 1 and rows[0]["install_count"] == 42  # gap filled from the duplicate
        cur.execute("SELECT count(*) AS n FROM tool_source_provenance WHERE tool_id = %s", (rows[0]["id"],))
        assert cur.fetchone()["n"] == 2


def test_enrichment_values_survive_a_resync_and_archived_rows_stay_archived(store):
    sid = _src(store)
    store.upsert([_rec(store)], sid, RunCounts())
    with store.conn.cursor() as cur:
        cur.execute("UPDATE tools SET github_stars = 77, publication_status = 'archived' WHERE canonical_key = %s",
                    (f"mcp:{store.test_prefix}:one",))
    store.conn.commit()
    store.upsert([_rec(store, description="Changed description.")], sid, RunCounts())
    with store.conn.cursor() as cur:
        cur.execute("SELECT github_stars, publication_status, description FROM tools WHERE canonical_key = %s",
                    (f"mcp:{store.test_prefix}:one",))
        row = cur.fetchone()
    assert row["github_stars"] == 77
    assert row["publication_status"] == "archived"
    assert row["description"] == "Changed description."


def test_record_without_description_is_stored_as_draft(store):
    sid = _src(store)
    store.upsert([_rec(store, "nodesc", description="")], sid, RunCounts())
    with store.conn.cursor() as cur:
        cur.execute("SELECT publication_status FROM tools WHERE canonical_key LIKE %s", (f"%{store.test_prefix}:nodesc",))
        assert cur.fetchone()["publication_status"] == "draft"


def test_checkpoints_and_stale_marking(store):
    key = f"{store.test_prefix}-source"
    store.save_checkpoint(key, {"cursor": "abc", "index": 5})
    assert store.get_checkpoint(key) == {"cursor": "abc", "index": 5}
    store.clear_checkpoint(key)
    assert store.get_checkpoint(key) == {}

    sid = _src(store)
    store.upsert([_rec(store, "gone")], sid, RunCounts())
    store.start_run(key)  # a later complete run that no longer sees "gone"
    store.upsert([_rec(store, "kept")], sid, RunCounts())
    assert store.mark_stale(f"mcp:{store.test_prefix}:", sid) == 1
    with store.conn.cursor() as cur:
        cur.execute("SELECT canonical_key, availability_status FROM tools WHERE canonical_key LIKE %s ORDER BY 1",
                    (f"%{store.test_prefix}%",))
        status = {r["canonical_key"].rsplit(":", 1)[1]: r["availability_status"] for r in cur.fetchall()}
    assert status == {"gone": "missing_from_source", "kept": "available"}


def test_nul_bytes_from_sources_are_stripped(store):
    counts = RunCounts()
    store.upsert([_rec(store, "nul", description="bad\x00byte", source_metadata={"x": "a\x00b"})], _src(store), counts)
    assert counts.inserted == 1 and counts.failed == 0


def test_collapse_plugin_copies_keeps_one_and_never_deletes(store):
    from app.catalog_sync.maintenance import collapse_plugin_copies

    sid = _src(store)
    desc = "Reviews pull requests for security issues and suggests concrete fixes."
    p = store.test_prefix
    recs = [
        _rec(store, f"c{i}", tool_type="plugin", canonical_key=f"plugin:{p}/repo{i}/x:reviewer", name="Reviewer",
             description=desc, github_stars=i)
        for i in range(3)
    ]
    store.upsert(recs, sid, RunCounts())
    collapse_plugin_copies(store)
    with store.conn.cursor() as cur:
        cur.execute("SELECT canonical_key, publication_status, source_metadata->>'duplicate_of' d FROM tools "
                    "WHERE canonical_key LIKE %s ORDER BY 1", (f"plugin:{p}/%",))
        rows = cur.fetchall()
    assert len(rows) == 3
    published = [r for r in rows if r["publication_status"] == "published"]
    assert len(published) == 1 and published[0]["canonical_key"].startswith(f"plugin:{p}/repo2")  # most stars kept
    assert all(r["d"] == published[0]["canonical_key"] for r in rows if r["publication_status"] == "draft")
