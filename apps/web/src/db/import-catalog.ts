/**
 * CLI: bulk-copy the catalogue from a local source database into production (Neon).
 *
 *   CATALOG_SOURCE_URL=<local db> DATABASE_URL_UNPOOLED=<neon direct> pnpm db:import-catalog [--dry-run]
 *
 * The source can be the full local catalogue (`claude_atlas`) or a curated copy produced by
 * `python -m app.catalog_sync.cli export-curated`. That exporter upserts row by row, which is
 * far too slow over a WAN link; this script moves 1,000 rows per statement instead.
 *
 * Safety:
 * - The source is only read (SELECT). It must be a localhost database.
 * - The target is never truncated or deleted from. Rows are merged with
 *   INSERT ... ON CONFLICT DO NOTHING on natural keys (canonical_key / slug / base_url),
 *   so existing users, seed rows and earlier imports win over incoming duplicates.
 * - One transaction per batch: an interrupted run is resumed by running it again.
 * - Aborts if the target database grows beyond IMPORT_MAX_DB_MB (default 900).
 */
import postgres from "postgres";

const BATCH = Number(process.env.IMPORT_BATCH ?? 1000);
const MAX_DB_MB = Number(process.env.IMPORT_MAX_DB_MB ?? 900);
const LOCAL = ["127.0.0.1", "localhost", "::1"];
const ZERO = "00000000-0000-0000-0000-000000000000";

// Every non-generated tools column except the remapped foreign keys (category, source, author).
const TOOL_COLS = [
  "id", "slug", "name", "tool_type", "tagline", "description", "official_url", "repo_url",
  "docs_url", "pricing_model", "verification_status", "publication_status", "is_featured", "install_command",
  "config_snippet", "average_rating", "rating_count", "bookmark_count", "evidence_summary", "verified_at",
  "created_at", "updated_at", "external_id", "is_official", "difficulty", "prerequisites", "permissions_notes",
  "examples", "popularity_score", "availability_status", "license_spdx", "origin_kind", "discovered_at",
  "website_url", "documentation", "canonical_key", "image_url", "publisher_name", "publisher_url",
  "publisher_avatar_url", "github_stars", "install_count", "install_count_source", "upstream_updated_at",
  "publisher_verification", "verification_evidence", "source_metadata", "marketly_categories", "atlas_score",
  "marketly_indexed_at", "last_seen_at",
];
const SOURCE_COLS = [
  "id", "name", "base_url", "source_type", "is_approved", "trust_tier", "last_fetched_at", "created_at",
  "is_enabled", "discovery_frequency", "provider_kind", "access_status", "discovered_count", "imported_count",
  "total_available_estimate", "inaccessible_sections", "last_discovery_status", "last_error",
  "last_successful_sync_at", "validated_count", "rejected_count", "broken_links_count", "outdated_count",
  "failed_count", "api_quota_note",
];

const host = (url: string) => {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
};
const mb = (b: unknown) => (Number(b) / 1e6).toFixed(1);
const list = (cols: string[], p = "") => cols.map((c) => p + c).join(",");

async function main() {
  const sourceUrl = process.env.CATALOG_SOURCE_URL || process.env.CURATED_SOURCE_URL || "";
  const targetUrl = process.env.DATABASE_MIGRATION_URL || process.env.DATABASE_URL_UNPOOLED || "";
  if (!sourceUrl || !targetUrl) throw new Error("CATALOG_SOURCE_URL and DATABASE_URL_UNPOOLED are required");
  if (!LOCAL.includes(host(sourceUrl))) throw new Error("CATALOG_SOURCE_URL must be a localhost database");
  if (LOCAL.includes(host(targetUrl))) throw new Error("target is localhost; this loads the remote production database");
  if (host(targetUrl).includes("-pooler")) throw new Error("use the direct (unpooled) URL for bulk import");

  const src = postgres(sourceUrl, { max: 1, onnotice: () => {} });
  const dst = postgres(targetUrl, { max: 1, onnotice: () => {}, connect_timeout: 30 });
  try {
    const [s] = await src`SELECT current_database() AS db, (SELECT count(*)::int FROM tools) AS tools,
      pg_database_size(current_database())::bigint AS bytes`;
    const [t] = await dst`SELECT current_database() AS db, pg_database_size(current_database())::bigint AS bytes,
      (SELECT count(*)::int FROM tools) AS tools, (SELECT count(*)::int FROM users) AS users`;
    console.log(`[import] source db=${s.db} host=${host(sourceUrl)} tools=${s.tools} size=${mb(s.bytes)} MB`);
    console.log(`[import] target db=${t.db} host=<endpoint>.${host(targetUrl).split(".").slice(1).join(".")} tools=${t.tools} users=${t.users} size=${mb(t.bytes)} MB`);
    if (process.argv.includes("--dry-run")) return;

    // Leftover staging schema from the earlier COPY-based version (private to this script).
    await dst.unsafe(`DROP SCHEMA IF EXISTS atlas_import CASCADE`);

    // 1. sources and tags
    const [{ j: srcJson }] = await src.unsafe(`SELECT coalesce(json_agg(x), '[]') AS j FROM (SELECT ${list(SOURCE_COLS)} FROM sources) x`);
    const si = await dst.unsafe(
      `INSERT INTO sources (${list(SOURCE_COLS)}) SELECT ${list(SOURCE_COLS, "r.")}
       FROM json_populate_recordset(null::sources, $1::text::json) r ON CONFLICT DO NOTHING`, [JSON.stringify(srcJson)]);
    console.log(`[import] sources inserted: ${si.count}`);
    let tagsIn = 0;
    for (let off = 0; ; off += 5000) {
      const rows = await src.unsafe(`SELECT slug, name FROM tags ORDER BY slug LIMIT 5000 OFFSET ${off}`);
      if (rows.length === 0) break;
      const r = await dst.unsafe(
        `INSERT INTO tags (slug, name) SELECT slug, name FROM json_to_recordset($1::text::json) AS x(slug text, name text)
         ON CONFLICT DO NOTHING`, [JSON.stringify(rows)]);
      tagsIn += r.count;
    }
    console.log(`[import] tags inserted: ${tagsIn}`);

    // 2. tools + their tag links + provenance, one batch of tools per transaction
    const totals = { tools: 0, skipped: 0, tags: 0, prov: 0 };
    let after = ZERO;
    let batches = 0;
    for (;;) {
      const [{ j, last, n }] = await src.unsafe(`
        SELECT json_agg(x) AS j, max(x.id::text) AS last, count(*)::int AS n FROM (
          SELECT t.*, c.slug AS cat_slug, s.base_url AS src_url
          FROM tools t LEFT JOIN categories c ON c.id = t.category_id LEFT JOIN sources s ON s.id = t.source_id
          WHERE t.id > '${after}' ORDER BY t.id LIMIT ${BATCH}) x`);
      if (!n) break;
      const [{ j: links }] = await src.unsafe(`
        SELECT coalesce(json_agg(json_build_object('ck', t.canonical_key, 'slug', t.slug, 'tag', g.slug)), '[]') AS j
        FROM tool_tags tt JOIN tools t ON t.id = tt.tool_id JOIN tags g ON g.id = tt.tag_id
        WHERE t.id > '${after}' AND t.id <= '${last}'`);
      const [{ j: prov }] = await src.unsafe(`
        SELECT coalesce(json_agg(json_build_object('ck', t.canonical_key, 'slug', t.slug, 'src', s.base_url,
          'external_url', p.external_url, 'external_id', p.external_id, 'last_verified_at', p.last_verified_at)), '[]') AS j
        FROM tool_source_provenance p JOIN tools t ON t.id = p.tool_id JOIN sources s ON s.id = p.source_id
        WHERE t.id > '${after}' AND t.id <= '${last}'`);

      await dst.begin(async (tx) => {
        const ins = await tx.unsafe(`
          INSERT INTO tools (${list(TOOL_COLS)}, category_id, source_id)
          SELECT ${list(TOOL_COLS, "r.")}, c.id, s.id
          FROM json_array_elements($1::text::json) e
          CROSS JOIN LATERAL json_populate_record(null::tools, e) r
          LEFT JOIN categories c ON c.slug = e->>'cat_slug'
          LEFT JOIN sources s ON s.base_url = e->>'src_url'
          ON CONFLICT DO NOTHING`, [JSON.stringify(j)]);
        // Map links by canonical_key when present, else by slug, onto whichever row now holds the resource.
        const resolve = `JOIN tools t ON (x.ck IS NOT NULL AND t.canonical_key = x.ck) OR (x.ck IS NULL AND t.slug = x.slug)`;
        const tg = await tx.unsafe(`
          INSERT INTO tool_tags (tool_id, tag_id)
          SELECT DISTINCT t.id, g.id FROM json_to_recordset($1::text::json) AS x(ck text, slug text, tag text)
          ${resolve} JOIN tags g ON g.slug = x.tag
          ON CONFLICT DO NOTHING`, [JSON.stringify(links)]);
        const pv = await tx.unsafe(`
          INSERT INTO tool_source_provenance (tool_id, source_id, external_url, external_id, last_verified_at)
          SELECT DISTINCT ON (t.id, s.id) t.id, s.id, x.external_url, x.external_id, x.last_verified_at
          FROM json_to_recordset($1::text::json) AS x(ck text, slug text, src text, external_url text, external_id text, last_verified_at timestamptz)
          ${resolve} JOIN sources s ON s.base_url = x.src
          ON CONFLICT DO NOTHING`, [JSON.stringify(prov)]);
        totals.tools += ins.count;
        totals.skipped += n - ins.count;
        totals.tags += tg.count;
        totals.prov += pv.count;
      });
      after = last;
      if (++batches % 10 === 0 || n < BATCH) {
        const [{ bytes }] = await dst`SELECT pg_database_size(current_database())::bigint AS bytes`;
        console.log(`[import] tools +${totals.tools} (skipped existing ${totals.skipped}) tags +${totals.tags} provenance +${totals.prov} | target ${mb(bytes)} MB | cursor ${after.slice(0, 8)}`);
        if (Number(bytes) / 1e6 > MAX_DB_MB) throw new Error(`target is above IMPORT_MAX_DB_MB=${MAX_DB_MB}; stopping (re-run resumes)`);
      }
      if (n < BATCH) break;
    }

    await dst.unsafe(`ANALYZE tools; ANALYZE tool_tags; ANALYZE tool_source_provenance; ANALYZE tags; ANALYZE sources`);
    const [f] = await dst`SELECT pg_database_size(current_database())::bigint AS bytes, (SELECT count(*)::int FROM tools) AS tools`;
    console.log(`[import] done: inserted tools=${totals.tools} skipped=${totals.skipped} tag_links=${totals.tags} provenance=${totals.prov}; target tools=${f.tools} size=${mb(f.bytes)} MB`);
  } finally {
    await src.end();
    await dst.end();
  }
}

main().catch((err) => {
  console.error("[import] failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
