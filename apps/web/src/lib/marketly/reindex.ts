/**
 * Persist Marketly classification + Atlas Score into SQL (incremental, idempotent).
 * Shared by the CLI (src/db/marketly-reindex.ts), the internal post-sync endpoint
 * and the admin action. Uses the same taxonomy/classifier/ranking as the UI.
 */
import postgres from "postgres";
import type { CatalogTool } from "@/lib/catalog";
import { classifyTool } from "@/lib/marketly/classify";
import { computeAtlasScore } from "@/lib/marketly/ranking";

const BATCH = 1000;

export interface ReindexStats {
  backfilled: number;
  processed: number;
  categoriesInUse: number;
}

interface Row {
  id: string;
  name: string;
  tagline: string;
  description: string;
  tool_type: CatalogTool["toolType"];
  is_official: boolean;
  origin_kind: string;
  verification_status: CatalogTool["verificationStatus"];
  docs_url: string | null;
  repo_url: string | null;
  install_command: string | null;
  popularity_score: number;
  source_name: string | null;
  verified_at: Date | string | null;
  average_rating: string;
  rating_count: number;
  bookmark_count: number;
  license_spdx: string | null;
  github_stars: number | null;
  install_count: string | number | null;
  install_count_source: string | null;
  publisher_verification: CatalogTool["publisherVerification"];
  tags: string[] | null;
  compat: Array<{ surface: string; status: string }> | null;
}

async function backfillLegacyVerification(sql: postgres.Sql): Promise<number> {
  // Seeded rows (pre-0009) carry no evidence yet: derive it from their recorded source.
  const result = await sql`
    UPDATE tools t SET
      publisher_verification = CASE
        WHEN t.is_official THEN 'official'
        WHEN t.repo_url ILIKE 'https://github.com/%' THEN 'community'
        ELSE 'unverified' END,
      verification_evidence = jsonb_build_array(jsonb_build_object(
        'type', CASE WHEN t.is_official THEN 'official_source' ELSE 'source_listing' END,
        'detail', 'Listed by ' || coalesce(s.name, 'an imported source')
          || CASE WHEN t.is_official THEN ' (an official Anthropic / MCP organisation source).' ELSE '.' END,
        'url', s.base_url)),
      marketly_indexed_at = NULL
    FROM sources s
    WHERE s.id = t.source_id AND t.canonical_key IS NULL AND t.verification_evidence = '[]'::jsonb
  `;
  return result.count;
}

export async function reindexMarketly(
  sql: postgres.Sql,
  options: { all?: boolean; log?: (msg: string) => void } = {},
): Promise<ReindexStats> {
  const all = Boolean(options.all);
  const log = options.log ?? (() => {});
  const backfilled = await backfillLegacyVerification(sql);
  let lastId = "00000000-0000-0000-0000-000000000000";
  let processed = 0;
  const categoryTally = new Map<string, number>();
  for (;;) {
    const rows = await sql<Row[]>`
      SELECT t.id::text, t.name, t.tagline, t.description, t.tool_type, t.is_official, t.origin_kind::text,
             t.verification_status, t.docs_url, t.repo_url, t.install_command, t.popularity_score,
             s.name AS source_name, t.verified_at, t.average_rating::text, t.rating_count, t.bookmark_count,
             t.license_spdx, t.github_stars, t.install_count, t.install_count_source, t.publisher_verification,
             (SELECT array_agg(g.slug) FROM tool_tags tt JOIN tags g ON g.id = tt.tag_id WHERE tt.tool_id = t.id) AS tags,
             (SELECT json_agg(json_build_object('surface', c.surface, 'status', c.status))
                FROM tool_compatibility c WHERE c.tool_id = t.id) AS compat
      FROM tools t LEFT JOIN sources s ON s.id = t.source_id
      WHERE t.id > ${lastId}::uuid
        ${all ? sql`` : sql`AND (t.marketly_indexed_at IS NULL OR t.marketly_indexed_at < t.updated_at)`}
      ORDER BY t.id LIMIT ${BATCH}
    `;
    if (rows.length === 0) break;
    const updates = rows.map((r) => {
      const tool = {
        name: r.name,
        tagline: r.tagline,
        description: r.description,
        toolType: r.tool_type,
        tags: r.tags ?? [],
        isOfficial: r.is_official,
        originKind: r.origin_kind,
        verificationStatus: r.verification_status,
        docsUrl: r.docs_url,
        repoUrl: r.repo_url,
        installCommand: r.install_command,
        compatibility: (r.compat ?? []).map((c) => ({ surface: c.surface, status: c.status, notes: null })),
        popularityScore: r.popularity_score,
        sourceName: r.source_name,
        // Drizzle's shared client returns timestamps as strings; a plain postgres client returns Dates.
        verifiedAt: r.verified_at ? new Date(r.verified_at).toISOString() : null,
        averageRating: r.average_rating,
        ratingCount: r.rating_count,
        bookmarkCount: r.bookmark_count,
        licenseSpdx: r.license_spdx,
        githubStars: r.github_stars,
        installCount: r.install_count === null ? null : Number(r.install_count),
        installCountSource: r.install_count_source,
        publisherVerification: r.publisher_verification,
      };
      const cats = classifyTool(tool).matches.map((m) => m.slug);
      for (const c of cats) categoryTally.set(c, (categoryTally.get(c) ?? 0) + 1);
      return { id: r.id, cats, score: computeAtlasScore(tool).score };
    });
    await sql`
      -- Passed as text then cast: Drizzle's client and a plain postgres client serialise JSON differently.
      UPDATE tools t SET
        marketly_categories = ARRAY(SELECT jsonb_array_elements_text(v.cats)),
        atlas_score = v.score,
        marketly_indexed_at = now()
      FROM jsonb_to_recordset(${JSON.stringify(updates)}::text::jsonb) AS v(id uuid, cats jsonb, score int)
      WHERE t.id = v.id
    `;
    processed += rows.length;
    lastId = rows[rows.length - 1].id;
    log(`[reindex] ${processed} rows indexed`);
  }
  return { backfilled, processed, categoriesInUse: categoryTally.size };
}
