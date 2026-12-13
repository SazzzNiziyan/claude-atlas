"""Catalogue maintenance passes (idempotent; never delete rows)."""
from __future__ import annotations

from app.catalog_sync.store import CatalogStore

COLLAPSE_SQL = """
WITH keyed AS (
  SELECT id, canonical_key,
         'plugin-copy:' || lower(btrim(name)) || ':' ||
           md5(lower(btrim(regexp_replace(description, '\\s+', ' ', 'g')))) AS k,
         row_number() OVER (
           PARTITION BY lower(btrim(name)), md5(lower(btrim(regexp_replace(description, '\\s+', ' ', 'g'))))
           ORDER BY (publisher_verification = 'official') DESC, github_stars DESC NULLS LAST, created_at, id
         ) AS rn
  FROM tools
  WHERE canonical_key LIKE 'plugin:%%'
    AND length(btrim(regexp_replace(description, '\\s+', ' ', 'g'))) >= 40
),
keepers AS (SELECT k, canonical_key AS keep_key FROM keyed WHERE rn = 1),
upd_keep AS (
  UPDATE tools t SET source_metadata = jsonb_set(t.source_metadata, '{dedupe_key}', to_jsonb(k.k))
  FROM keyed k WHERE t.id = k.id AND k.rn = 1
    AND (t.source_metadata->>'dedupe_key') IS DISTINCT FROM k.k
  RETURNING 1
)
UPDATE tools t SET
  publication_status = 'draft',
  source_metadata = t.source_metadata || jsonb_build_object('duplicate_of', kp.keep_key, 'dedupe_key', k.k),
  marketly_indexed_at = NULL, updated_at = now()
FROM keyed k JOIN keepers kp ON kp.k = k.k
WHERE t.id = k.id AND k.rn > 1 AND t.publication_status = 'published'
"""


def collapse_plugin_copies(store: CatalogStore) -> int:
    """Hide verbatim copies of the same plugin published from different repositories."""
    with store.conn.cursor() as cur:
        cur.execute(COLLAPSE_SQL)
        hidden = cur.rowcount
    store.conn.commit()
    return hidden
