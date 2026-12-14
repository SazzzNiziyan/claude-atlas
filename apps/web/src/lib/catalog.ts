import { and, asc, desc, eq, exists, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { cachedPublic } from "@/lib/public-cache";
import verifiedCatalogRaw from "@/db/data/verified_ecosystem_catalog.json";
import {
  categories,
  comments,
  compatibilitySurfaceEnum,
  difficultyEnum,
  pricingModelEnum,
  toolTypeEnum,
  reviews,
  sources,
  tags,
  toolCompatibility,
  toolTags,
  toolVersions,
  tools,
  tutorialsMetadata,
  users,
} from "@/db/schema";

export type ToolType =
  | "skill"
  | "plugin"
  | "mcp"
  | "connector"
  | "agent"
  | "workflow"
  | "framework"
  | "sdk"
  | "template"
  | "repository"
  | "documentation"
  | "course";

export interface CatalogTool {
  id: string;
  slug: string;
  name: string;
  toolType: ToolType;
  tagline: string;
  description: string;
  categoryName: string;
  categorySlug: string;
  websiteUrl: string | null;
  officialUrl: string;
  repoUrl: string | null;
  docsUrl: string | null;
  pricingModel: "free" | "open_source" | "freemium" | "paid";
  verificationStatus: "pending" | "verified" | "rejected" | "archived";
  publicationStatus: "draft" | "in_review" | "published" | "archived";
  isFeatured: boolean;
  isOfficial: boolean;
  originKind: string | null;
  licenseSpdx: string | null;
  difficulty: "beginner" | "intermediate" | "advanced";
  prerequisites: string[];
  permissionsNotes: string | null;
  examples: string[];
  popularityScore: number;
  availabilityStatus: string;
  sourceName: string | null;
  sourceBaseUrl: string | null;
  verifiedAt: string | null;
  /** When the resource was first added to Claude Atlas (discovery/import time). */
  addedAt: string | null;
  installCommand: string | null;
  configSnippet: Record<string, unknown> | null;
  averageRating: string;
  ratingCount: number;
  bookmarkCount: number;
  evidenceSummary: string | null;
  latestVersion: string | null;
  compatibility: Array<{ surface: string; status: string; notes: string | null }>;
  tags: string[];
  // Migration 0009 (null when the source did not provide the value).
  imageUrl: string | null;
  publisherName: string | null;
  publisherUrl: string | null;
  publisherAvatarUrl: string | null;
  githubStars: number | null;
  installCount: number | null;
  installCountSource: string | null;
  upstreamUpdatedAt: string | null;
  publisherVerification: "official" | "community" | "unverified";
  verificationEvidence: Array<{ type: string; detail: string; url?: string }>;
  marketlyCategories: string[];
  atlasScore: number;
  /** Detail pages only: source facts (registry packages, plugin components, ...). */
  sourceMetadata?: Record<string, unknown>;
}

export interface CatalogSource {
  id: string;
  name: string;
  baseUrl: string;
  sourceType: string;
  isApproved: boolean;
  isEnabled: boolean;
  discoveryFrequency: string;
  providerKind: string;
  accessStatus: string;
  discoveredCount: number;
  validatedCount: number;
  rejectedCount: number;
  importedCount: number;
  failedCount: number;
  brokenLinksCount: number;
  outdatedCount: number;
  apiQuotaNote: string | null;
  totalAvailableEstimate: number | null;
  inaccessibleSections: string[];
  lastDiscoveryStatus: string;
  lastError: string | null;
  lastSuccessfulSyncAt: string | null;
  trustTier: number;
}

export interface CatalogTutorial {
  id: string;
  slug: string;
  sanityDocumentId: string;
  contentType: "tutorial" | "article" | "course" | "learning_path" | "guide" | "creative_workflow";
  module: "discovery" | "education" | "creative_studio" | "development" | "automation" | "mastery";
  title: string;
  summary: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedMinutes: number;
  isFeatured: boolean;
}

const REFERENCE_TUTORIALS: CatalogTutorial[] = [
  {
    id: "ref-tut-1",
    slug: "mcp-from-first-principles",
    sanityDocumentId: "sanity-doc-mcp-first-principles",
    contentType: "course",
    module: "development",
    title: "Model Context Protocol from First Principles",
    summary: "Design read-only tools, resources, and schema-validated transports using the official MCP SDK.",
    difficulty: "intermediate",
    estimatedMinutes: 45,
    isFeatured: true,
  },
  {
    id: "ref-tut-2",
    slug: "context-engineering-and-prompt-caching",
    sanityDocumentId: "sanity-doc-context-engineering",
    contentType: "guide",
    module: "mastery",
    title: "Context Engineering, Prompt Caching & Token Budgets",
    summary: "Cut inference spend and latency by ordering static prefixes, pruning tool schemas, and measuring cache hits.",
    difficulty: "advanced",
    estimatedMinutes: 35,
    isFeatured: true,
  },
  {
    id: "ref-tut-3",
    slug: "claude-code-production-workflows",
    sanityDocumentId: "sanity-doc-claude-code-workflows",
    contentType: "learning_path",
    module: "education",
    title: "Zero to Production with Claude Code",
    summary: "Structured project-based path covering CLAUDE.md conventions, custom skills, test loops, and PR reviews.",
    difficulty: "beginner",
    estimatedMinutes: 90,
    isFeatured: true,
  },
  {
    id: "ref-tut-4",
    slug: "motion-graphics-and-film-previs-with-claude",
    sanityDocumentId: "sanity-doc-creative-motion-graphics",
    contentType: "creative_workflow",
    module: "creative_studio",
    title: "Motion Graphics, Reels & Film Pre-Visualization",
    summary: "Script pacing, color-grade LUT specs, 3D camera blocking, audio stems, and Remotion scene generation.",
    difficulty: "intermediate",
    estimatedMinutes: 40,
    isFeatured: true,
  },
  {
    id: "ref-tut-5",
    slug: "n8n-multi-agent-business-automation",
    sanityDocumentId: "sanity-doc-n8n-automation",
    contentType: "tutorial",
    module: "automation",
    title: "Reliable n8n Webhooks & Multi-Agent Business Workflows",
    summary: "Build idempotent webhook pipelines with HMAC verification, Claude structured outputs, and human escalation.",
    difficulty: "intermediate",
    estimatedMinutes: 30,
    isFeatured: false,
  },
  {
    id: "ref-tut-6",
    slug: "hybrid-rag-with-pgvector-and-langgraph",
    sanityDocumentId: "sanity-doc-hybrid-rag-langgraph",
    contentType: "article",
    module: "development",
    title: "Hybrid RAG with pgvector, RRF Reranking & Citation Validation",
    summary: "Combine dense vector similarity and PostgreSQL tsvector full-text search with LangGraph grounding gates.",
    difficulty: "advanced",
    estimatedMinutes: 50,
    isFeatured: true,
  },
];

const CATEGORY_NAMES: Record<string, string> = {
  "mcp-servers": "MCP Servers",
  "claude-skills": "Skills",
  "plugins-connectors": "Plugins & Connectors",
  "autonomous-agents": "Agents",
  "learning-paths": "Learning Paths",
  "creative-production": "Creative Production",
  "genai-engineering": "GenAI Engineering",
  "business-automation": "Business Automation",
  "prompt-context-mastery": "Prompt & Context Mastery",
};

interface VerifiedCatalogPayload {
  harvestedAt: string;
  sources: Array<{
    name: string;
    baseUrl: string;
    sourceType: string;
    providerKind: string;
    isOfficial: boolean;
    accessStatus: string;
    discoveredCount: number;
    validatedCount?: number;
    rejectedCount?: number;
    importedCount: number;
    failedCount?: number;
    brokenLinksCount?: number;
    outdatedCount?: number;
    apiQuotaNote?: string | null;
    totalAvailableEstimate: number | null;
    inaccessibleSections: string[];
    lastDiscoveryStatus: string;
    lastSuccessfulSyncAt: string | null;
  }>;
  resources: Array<{
    slug: string;
    name: string;
    tool_type: ToolType;
    category_slug: string;
    tagline: string;
    description: string;
    official_url: string;
    website_url?: string | null;
    source_base_url: string;
    source_name: string;
    is_official: boolean;
    repo_url: string | null;
    docs_url: string | null;
    pricing_model: "free" | "open_source" | "freemium" | "paid";
    difficulty: "beginner" | "intermediate" | "advanced";
    install_command: string | null;
    permissions_notes: string | null;
    prerequisites: string[];
    examples: string[];
    surfaces: string[];
    tags: string[];
    external_id: string | null;
    popularity_score: number;
    license_spdx?: string | null;
    origin_kind?: string | null;
  }>;
}

const verifiedCatalogData = verifiedCatalogRaw as unknown as VerifiedCatalogPayload;

const VERIFIED_ECOSYSTEM_TOOLS: CatalogTool[] = verifiedCatalogData.resources.map(
  (r, idx) => ({
    id: `ext-tool-${idx}-${r.slug}`,
    slug: r.slug,
    name: r.name,
    toolType: r.tool_type,
    tagline: r.tagline,
    description: r.description,
    categoryName: CATEGORY_NAMES[r.category_slug] ?? "Plugins & Connectors",
    categorySlug: r.category_slug,
    websiteUrl: r.website_url ?? null,
    officialUrl: r.official_url,
    repoUrl: r.repo_url,
    docsUrl: r.docs_url,
    pricingModel: r.pricing_model,
    verificationStatus: "verified",
    publicationStatus: "published",
    isFeatured:
      r.is_official &&
      (r.popularity_score >= 20 || r.tool_type === "course" || r.tool_type === "plugin"),
    isOfficial: r.is_official,
    originKind: r.origin_kind ?? (r.is_official ? "official_anthropic" : "community"),
    licenseSpdx: r.license_spdx ?? null,
    difficulty: r.difficulty,
    prerequisites: r.prerequisites,
    permissionsNotes: r.permissions_notes,
    examples: r.examples,
    popularityScore: r.popularity_score,
    availabilityStatus: "available",
    sourceName: r.source_name,
    sourceBaseUrl: r.source_base_url,
    verifiedAt: verifiedCatalogData.harvestedAt,
    addedAt: verifiedCatalogData.harvestedAt,
    installCommand: r.install_command,
    configSnippet: null,
    averageRating: "0.00",
    ratingCount: 0,
    bookmarkCount: 0,
    evidenceSummary: `Verified from ${r.source_name} (${verifiedCatalogData.harvestedAt.slice(0, 10)}).`,
    latestVersion: null,
    compatibility: r.surfaces.map((s) => ({
      surface: s,
      status: "supported",
      notes: `Indexed via ${r.source_name}.`,
    })),
    tags: r.tags,
    imageUrl: null,
    publisherName: null,
    publisherUrl: null,
    publisherAvatarUrl: null,
    githubStars: null,
    installCount: null,
    installCountSource: null,
    upstreamUpdatedAt: null,
    publisherVerification: r.is_official ? "official" : r.repo_url ? "community" : "unverified",
    verificationEvidence: [
      {
        type: r.is_official ? "official_source" : "source_listing",
        detail: `Listed by ${r.source_name}${r.is_official ? " (an official Anthropic/MCP source)" : ""}.`,
        url: r.source_base_url,
      },
    ],
    marketlyCategories: [],
    atlasScore: 0,
  }),
);

/** Default row cap when a caller does not pass `limit`. */
export const DEFAULT_LIST_CAP = 500;
const HYDRATION_CHUNK = 2_000;

async function inChunks<T>(ids: string[], run: (chunk: string[]) => Promise<T[]>): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < ids.length; i += HYDRATION_CHUNK) {
    out.push(...(await run(ids.slice(i, i + HYDRATION_CHUNK))));
  }
  return out;
}

/** Maximum accepted search-term length; longer input is truncated. */
export const MAX_SEARCH_QUERY_LENGTH = 200;

/** Escape LIKE/ILIKE wildcards so user input is matched literally. */
export function escapeLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

function isEnumValue<T extends string>(values: readonly T[], v: string | undefined): v is T {
  return v !== undefined && (values as readonly string[]).includes(v);
}

/** True when a filter value is set (not "all") but is not a valid enum member. */
function invalidFilter(values: readonly string[], v: string | undefined): boolean {
  return Boolean(v && v !== "all" && !values.includes(v));
}

function emptyResult(page: number, dbConnected: boolean) {
  return { tools: [] as CatalogTool[], totalCount: 0, page, totalPages: 1, dbConnected };
}

/** Errors that mean "the database is unreachable", as opposed to a bug or bad query. */
function isConnectionError(err: unknown): boolean {
  for (let e: unknown = err, depth = 0; e && depth < 4; depth++) {
    const code = (e as { code?: unknown }).code;
    if (typeof code === "string") {
      if (["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "ENOTFOUND", "CONNECT_TIMEOUT", "EAI_AGAIN"].includes(code)) return true;
      if (code.startsWith("08") || code === "28P01" || code === "3D000" || code === "57P03") return true;
    }
    e = (e as { cause?: unknown }).cause;
  }
  return false;
}

/** Log non-connection failures instead of silently serving the snapshot. */
function logCatalogFallback(context: string, err: unknown): void {
  if (!isConnectionError(err)) {
    console.error(`[catalog] ${context} failed; serving verified JSON snapshot`, err);
  }
}

/** Default "popular" ranking shared by listings and homepage highlights. */
const POPULAR_ORDER = () => [
  desc(tools.isFeatured),
  desc(tools.atlasScore),
  desc(tools.popularityScore),
  desc(tools.averageRating),
];

export async function listPublishedTools(filters?: {
  q?: string;
  toolType?: string;
  /** Restrict to any of these tool types (used by Marketly sections). */
  toolTypes?: string[];
  /** Restrict to these slugs (used by Compare). */
  slugs?: string[];
  pricing?: string;
  surface?: string;
  origin?: string;
  difficulty?: string;
  category?: string;
  sort?: "popular" | "rating" | "recent";
  page?: number;
  limit?: number;
  /** Skip the exact COUNT(*) when the caller does not use totalCount/totalPages. */
  withCount?: boolean;
}): Promise<{
  tools: CatalogTool[];
  totalCount: number;
  page: number;
  totalPages: number;
  dbConnected: boolean;
}> {
  const page = Math.max(1, filters?.page ?? 1);
  // Callers that omit a limit get the best-ranked DEFAULT_LIST_CAP rows: the catalogue
  // holds tens of thousands of resources, so "all rows" is never returned.
  const limit = filters?.limit && filters.limit > 0 ? filters.limit : DEFAULT_LIST_CAP;

  // Validate enum-typed filters up front. Passing an unknown value to Postgres
  // raises an enum cast error, which previously made every bad URL parameter
  // fall back to the JSON snapshot and show a false "database unavailable" banner.
  if (
    invalidFilter(toolTypeEnum.enumValues, filters?.toolType) ||
    invalidFilter(pricingModelEnum.enumValues, filters?.pricing) ||
    invalidFilter(difficultyEnum.enumValues, filters?.difficulty) ||
    invalidFilter(compatibilitySurfaceEnum.enumValues, filters?.surface)
  ) {
    return emptyResult(page, true);
  }
  const toolTypes = filters?.toolTypes?.filter((t) => isEnumValue(toolTypeEnum.enumValues, t));
  if (filters?.toolTypes && (!toolTypes || toolTypes.length === 0)) {
    return emptyResult(page, true);
  }
  const slugs = filters?.slugs?.map((s) => s.trim()).filter(Boolean).slice(0, 50);
  if (filters?.slugs && (!slugs || slugs.length === 0)) {
    return emptyResult(page, true);
  }

  try {
    const conditions = [eq(tools.publicationStatus, "published")];
    if (filters?.toolType && filters.toolType !== "all") {
      conditions.push(eq(tools.toolType, filters.toolType as CatalogTool["toolType"]));
    }
    if (toolTypes && toolTypes.length > 0) {
      conditions.push(inArray(tools.toolType, toolTypes as CatalogTool["toolType"][]));
    }
    if (slugs && slugs.length > 0) {
      conditions.push(inArray(tools.slug, slugs));
    }
    if (filters?.pricing && filters.pricing !== "all") {
      conditions.push(eq(tools.pricingModel, filters.pricing as CatalogTool["pricingModel"]));
    }
    if (filters?.origin === "official") {
      conditions.push(eq(tools.isOfficial, true));
    } else if (filters?.origin === "community") {
      conditions.push(eq(tools.isOfficial, false));
    }
    if (filters?.difficulty && filters.difficulty !== "all") {
      conditions.push(eq(tools.difficulty, filters.difficulty as CatalogTool["difficulty"]));
    }
    if (filters?.category && filters.category !== "all") {
      conditions.push(eq(categories.slug, filters.category));
    }
    const searchTerm = filters?.q?.trim().slice(0, MAX_SEARCH_QUERY_LENGTH);
    if (filters?.surface && filters.surface !== "all") {
      conditions.push(
        exists(
          db
            .select({ one: sql`1` })
            .from(toolCompatibility)
            .where(
              and(
                eq(toolCompatibility.toolId, tools.id),
                eq(
                  toolCompatibility.surface,
                  filters.surface as (typeof toolCompatibility.surface.enumValues)[number],
                ),
                eq(toolCompatibility.status, "supported"),
              ),
            ),
        ),
      );
    }
    if (searchTerm) {
      const pattern = `%${escapeLikePattern(searchTerm)}%`;
      conditions.push(
        or(
          ilike(tools.name, pattern),
          ilike(tools.tagline, pattern),
          ilike(tools.description, pattern),
        )!,
      );
    }

    const orderByClauses =
      filters?.sort === "recent"
        ? [desc(tools.verifiedAt), desc(tools.createdAt)]
        : filters?.sort === "rating"
          ? [desc(tools.averageRating), desc(tools.popularityScore)]
          : POPULAR_ORDER();

    const whereClause = and(...conditions);
    const rowsQuery = db
      .select({
        id: tools.id,
        slug: tools.slug,
        name: tools.name,
        toolType: tools.toolType,
        tagline: tools.tagline,
        description: tools.description,
        categoryName: categories.name,
        categorySlug: categories.slug,
        websiteUrl: tools.websiteUrl,
        officialUrl: tools.officialUrl,
        repoUrl: tools.repoUrl,
        docsUrl: tools.docsUrl,
        pricingModel: tools.pricingModel,
        verificationStatus: tools.verificationStatus,
        publicationStatus: tools.publicationStatus,
        isFeatured: tools.isFeatured,
        isOfficial: tools.isOfficial,
        originKind: tools.originKind,
        licenseSpdx: tools.licenseSpdx,
        difficulty: tools.difficulty,
        prerequisites: tools.prerequisites,
        permissionsNotes: tools.permissionsNotes,
        examples: tools.examples,
        popularityScore: tools.popularityScore,
        availabilityStatus: tools.availabilityStatus,
        sourceName: sources.name,
        sourceBaseUrl: sources.baseUrl,
        verifiedAt: tools.verifiedAt,
        discoveredAt: tools.discoveredAt,
        createdAt: tools.createdAt,
        installCommand: tools.installCommand,
        configSnippet: tools.configSnippet,
        averageRating: tools.averageRating,
        ratingCount: tools.ratingCount,
        bookmarkCount: tools.bookmarkCount,
        evidenceSummary: tools.evidenceSummary,
        imageUrl: tools.imageUrl,
        publisherName: tools.publisherName,
        publisherUrl: tools.publisherUrl,
        publisherAvatarUrl: tools.publisherAvatarUrl,
        githubStars: tools.githubStars,
        installCount: tools.installCount,
        installCountSource: tools.installCountSource,
        upstreamUpdatedAtRaw: tools.upstreamUpdatedAt,
        publisherVerification: tools.publisherVerification,
        verificationEvidence: tools.verificationEvidence,
        marketlyCategories: tools.marketlyCategories,
        atlasScore: tools.atlasScore,
      })
      .from(tools)
      .innerJoin(categories, eq(tools.categoryId, categories.id))
      .leftJoin(sources, eq(tools.sourceId, sources.id))
      .where(whereClause)
      .orderBy(...orderByClauses, asc(tools.id))
      .$dynamic();

    // Paginate in SQL rather than loading every published tool and slicing in JS.
    // The page and the total count are independent, so they run concurrently.
    const wantCount = limit > 0 && filters?.withCount !== false;
    const [rows, countRows] = await Promise.all([
      limit > 0 ? rowsQuery.limit(limit).offset((page - 1) * limit) : rowsQuery,
      wantCount
        ? db
            .select({ n: sql<number>`count(*)::int` })
            .from(tools)
            .innerJoin(categories, eq(tools.categoryId, categories.id))
            .where(whereClause)
        : Promise.resolve(null),
    ]);
    // Without a count query, the total is a lower bound: the rows on pages so far.
    const totalCount = countRows ? countRows[0].n : (page - 1) * limit + rows.length;

    if (rows.length === 0) {
      // Keep the real total so an out-of-range page still reports the catalogue size.
      const emptyPages = limit > 0 ? Math.max(1, Math.ceil(totalCount / limit)) : 1;
      return { tools: [], totalCount, page, totalPages: emptyPages, dbConnected: true };
    }

    const toolIds = rows.map((r) => r.id);
    // Hydrate in chunks so no query approaches PostgreSQL's 65,535 bind-parameter limit.
    // The three hydration lookups are independent: run them concurrently.
    const [compatRows, verRows, tagRows] = await Promise.all([
      inChunks(toolIds, (ids) =>
        db.select().from(toolCompatibility).where(inArray(toolCompatibility.toolId, ids)),
      ),
      inChunks(toolIds, (ids) =>
        db
          .select()
          .from(toolVersions)
          .where(and(inArray(toolVersions.toolId, ids), eq(toolVersions.isLatest, true))),
      ),
      inChunks(toolIds, (ids) =>
        db
          .select({ toolId: toolTags.toolId, slug: tags.slug })
          .from(toolTags)
          .innerJoin(tags, eq(toolTags.tagId, tags.id))
          .where(inArray(toolTags.toolId, ids)),
      ),
    ]);

    const latestVersionByTool = new Map(verRows.map((v) => [v.toolId, v.version]));
    const compatByTool = new Map<string, CatalogTool["compatibility"]>();
    for (const c of compatRows) {
      const list = compatByTool.get(c.toolId) ?? [];
      list.push({ surface: c.surface, status: c.status, notes: c.notes });
      compatByTool.set(c.toolId, list);
    }
    const tagsByTool = new Map<string, string[]>();
    for (const t of tagRows) {
      const list = tagsByTool.get(t.toolId) ?? [];
      list.push(t.slug);
      tagsByTool.set(t.toolId, list);
    }

    const hydrated: CatalogTool[] = rows.map(({ discoveredAt, createdAt, upstreamUpdatedAtRaw, ...r }) => ({
      ...r,
      upstreamUpdatedAt: upstreamUpdatedAtRaw ? upstreamUpdatedAtRaw.toISOString() : null,
      verifiedAt: r.verifiedAt ? r.verifiedAt.toISOString() : null,
      addedAt: (discoveredAt ?? createdAt)?.toISOString() ?? null,
      latestVersion: latestVersionByTool.get(r.id) ?? null,
      compatibility: compatByTool.get(r.id) ?? [],
      tags: tagsByTool.get(r.id) ?? [],
    }));

    const totalPages = limit > 0 ? Math.max(1, Math.ceil(totalCount / limit)) : 1;
    return { tools: hydrated, totalCount, page, totalPages, dbConnected: true };
  } catch (err) {
    logCatalogFallback("listPublishedTools", err);
    let items = VERIFIED_ECOSYSTEM_TOOLS;
    if (filters?.toolType && filters.toolType !== "all") {
      items = items.filter((t) => t.toolType === filters.toolType);
    }
    if (toolTypes && toolTypes.length > 0) {
      items = items.filter((t) => toolTypes.includes(t.toolType));
    }
    if (slugs && slugs.length > 0) {
      items = items.filter((t) => slugs.includes(t.slug));
    }
    if (filters?.pricing && filters.pricing !== "all") {
      items = items.filter((t) => t.pricingModel === filters.pricing);
    }
    if (filters?.origin === "official") {
      items = items.filter((t) => t.isOfficial);
    } else if (filters?.origin === "community") {
      items = items.filter((t) => !t.isOfficial);
    }
    if (filters?.difficulty && filters.difficulty !== "all") {
      items = items.filter((t) => t.difficulty === filters.difficulty);
    }
    if (filters?.category && filters.category !== "all") {
      items = items.filter((t) => t.categorySlug === filters.category);
    }
    if (filters?.surface && filters.surface !== "all") {
      items = items.filter((t) =>
        t.compatibility.some((c) => c.surface === filters.surface),
      );
    }
    if (filters?.q && filters.q.trim()) {
      const q = filters.q.trim().toLowerCase();
      items = items.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.tagline.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          (t.sourceName?.toLowerCase().includes(q) ?? false) ||
          t.tags.some((tg) => tg.includes(q)),
      );
    }

    const sorted = [...items].sort((a, b) => {
      if (filters?.sort === "rating") {
        return Number(b.averageRating) - Number(a.averageRating) || b.popularityScore - a.popularityScore;
      }
      if (filters?.sort === "recent") {
        return (b.verifiedAt ?? "").localeCompare(a.verifiedAt ?? "");
      }
      return (
        b.popularityScore - a.popularityScore ||
        Number(b.isOfficial) - Number(a.isOfficial) ||
        Number(b.isFeatured) - Number(a.isFeatured)
      );
    });

    const totalCount = sorted.length;
    const totalPages = limit > 0 ? Math.max(1, Math.ceil(totalCount / limit)) : 1;
    const sliced = limit > 0 ? sorted.slice((page - 1) * limit, page * limit) : sorted;

    return { tools: sliced, totalCount, page, totalPages, dbConnected: false };
  }
}

export async function getPublishedToolCountsByType(): Promise<{
  total: number;
  byType: Record<string, number>;
  officialCount: number;
  communityCount: number;
}> {
  try {
    const [typeRows, originRows] = await Promise.all([
      db
        .select({
          toolType: tools.toolType,
          cnt: sql<number>`count(*)::int`,
        })
        .from(tools)
        .where(eq(tools.publicationStatus, "published"))
        .groupBy(tools.toolType),
      db
        .select({
          isOfficial: tools.isOfficial,
          cnt: sql<number>`count(*)::int`,
        })
        .from(tools)
        .where(eq(tools.publicationStatus, "published"))
        .groupBy(tools.isOfficial),
    ]);

    const byType: Record<string, number> = {};
    let total = 0;
    for (const r of typeRows) {
      byType[r.toolType] = Number(r.cnt ?? 0);
      total += Number(r.cnt ?? 0);
    }

    let officialCount = 0;
    let communityCount = 0;
    for (const r of originRows) {
      if (r.isOfficial) officialCount = Number(r.cnt ?? 0);
      else communityCount = Number(r.cnt ?? 0);
    }

    return { total, byType, officialCount, communityCount };
  } catch (err) {
    logCatalogFallback("getPublishedToolCountsByType", err);
    const byType: Record<string, number> = {};
    let officialCount = 0;
    let communityCount = 0;
    for (const item of VERIFIED_ECOSYSTEM_TOOLS) {
      byType[item.toolType] = (byType[item.toolType] ?? 0) + 1;
      if (item.isOfficial) officialCount += 1;
      else communityCount += 1;
    }
    return {
      total: VERIFIED_ECOSYSTEM_TOOLS.length,
      byType,
      officialCount,
      communityCount,
    };
  }
}

export async function listEcosystemSources(): Promise<{
  sources: CatalogSource[];
  dbConnected: boolean;
}> {
  try {
    const rows = await db
      .select()
      .from(sources)
      .orderBy(desc(sources.trustTier), asc(sources.name));
    return {
      sources: rows.map((s) => ({
        id: s.id,
        name: s.name,
        baseUrl: s.baseUrl,
        sourceType: s.sourceType,
        isApproved: s.isApproved,
        isEnabled: s.isEnabled,
        discoveryFrequency: s.discoveryFrequency,
        providerKind: s.providerKind,
        accessStatus: s.accessStatus,
        discoveredCount: s.discoveredCount,
        validatedCount: s.validatedCount,
        rejectedCount: s.rejectedCount,
        importedCount: s.importedCount,
        failedCount: s.failedCount,
        brokenLinksCount: s.brokenLinksCount,
        outdatedCount: s.outdatedCount,
        apiQuotaNote: s.apiQuotaNote,
        totalAvailableEstimate: s.totalAvailableEstimate,
        inaccessibleSections: s.inaccessibleSections ?? [],
        lastDiscoveryStatus: s.lastDiscoveryStatus,
        lastError: s.lastError,
        lastSuccessfulSyncAt: s.lastSuccessfulSyncAt ? s.lastSuccessfulSyncAt.toISOString() : null,
        trustTier: s.trustTier,
      })),
      dbConnected: true,
    };
  } catch {
    return {
      sources: verifiedCatalogData.sources.map((s, idx) => ({
        id: `ext-src-${idx}`,
        name: s.name,
        baseUrl: s.baseUrl,
        sourceType: s.sourceType,
        isApproved: true,
        isEnabled: true,
        discoveryFrequency: "weekly",
        providerKind: s.providerKind,
        accessStatus: s.accessStatus,
        discoveredCount: s.discoveredCount,
        validatedCount: s.validatedCount ?? s.discoveredCount,
        rejectedCount: s.rejectedCount ?? 0,
        importedCount: s.importedCount,
        failedCount: s.failedCount ?? 0,
        brokenLinksCount: s.brokenLinksCount ?? 0,
        outdatedCount: s.outdatedCount ?? 0,
        apiQuotaNote: s.apiQuotaNote ?? null,
        totalAvailableEstimate: s.totalAvailableEstimate,
        inaccessibleSections: s.inaccessibleSections,
        lastDiscoveryStatus: s.lastDiscoveryStatus,
        lastError: null,
        lastSuccessfulSyncAt: s.lastSuccessfulSyncAt,
        trustTier: s.isOfficial ? 5 : 3,
      })),
      dbConnected: false,
    };
  }
}

export async function getToolDetailBySlug(slug: string): Promise<{
  tool: CatalogTool | null;
  relatedTools: CatalogTool[];
  versions: Array<{ id: string; version: string; changelog: string | null; releasedAt: string; isLatest: boolean }>;
  reviewsList: Array<{ id: string; title: string; body: string; pros: string | null; cons: string | null; authorName: string; authorUsername: string; createdAt: string }>;
  commentsList: Array<{ id: string; body: string; authorName: string; authorUsername: string; createdAt: string }>;
  dbConnected: boolean;
}> {
  try {
    const [row] = await db
      .select({
        id: tools.id,
        slug: tools.slug,
        name: tools.name,
        toolType: tools.toolType,
        tagline: tools.tagline,
        description: tools.description,
        categoryName: categories.name,
        categorySlug: categories.slug,
        websiteUrl: tools.websiteUrl,
        officialUrl: tools.officialUrl,
        repoUrl: tools.repoUrl,
        docsUrl: tools.docsUrl,
        pricingModel: tools.pricingModel,
        verificationStatus: tools.verificationStatus,
        publicationStatus: tools.publicationStatus,
        isFeatured: tools.isFeatured,
        isOfficial: tools.isOfficial,
        originKind: tools.originKind,
        licenseSpdx: tools.licenseSpdx,
        difficulty: tools.difficulty,
        prerequisites: tools.prerequisites,
        permissionsNotes: tools.permissionsNotes,
        examples: tools.examples,
        popularityScore: tools.popularityScore,
        availabilityStatus: tools.availabilityStatus,
        sourceName: sources.name,
        sourceBaseUrl: sources.baseUrl,
        verifiedAt: tools.verifiedAt,
        discoveredAt: tools.discoveredAt,
        createdAt: tools.createdAt,
        installCommand: tools.installCommand,
        configSnippet: tools.configSnippet,
        averageRating: tools.averageRating,
        ratingCount: tools.ratingCount,
        bookmarkCount: tools.bookmarkCount,
        evidenceSummary: tools.evidenceSummary,
        imageUrl: tools.imageUrl,
        publisherName: tools.publisherName,
        publisherUrl: tools.publisherUrl,
        publisherAvatarUrl: tools.publisherAvatarUrl,
        githubStars: tools.githubStars,
        installCount: tools.installCount,
        installCountSource: tools.installCountSource,
        upstreamUpdatedAtRaw: tools.upstreamUpdatedAt,
        publisherVerification: tools.publisherVerification,
        verificationEvidence: tools.verificationEvidence,
        marketlyCategories: tools.marketlyCategories,
        atlasScore: tools.atlasScore,
        sourceMetadata: tools.sourceMetadata,
      })
      .from(tools)
      .innerJoin(categories, eq(tools.categoryId, categories.id))
      .leftJoin(sources, eq(tools.sourceId, sources.id))
      .where(and(eq(tools.slug, slug), eq(tools.publicationStatus, "published")))
      .limit(1);

    if (!row) {
      return { tool: null, relatedTools: [], versions: [], reviewsList: [], commentsList: [], dbConnected: true };
    }

    // Everything below depends only on `row`: run the six lookups concurrently.
    const [compat, versions, tagRows, reviewsList, commentsList, sameCat] = await Promise.all([
      db.select().from(toolCompatibility).where(eq(toolCompatibility.toolId, row.id)),
      db
        .select()
        .from(toolVersions)
        .where(eq(toolVersions.toolId, row.id))
        .orderBy(desc(toolVersions.releasedAt)),
      db
        .select({ slug: tags.slug })
        .from(toolTags)
        .innerJoin(tags, eq(toolTags.tagId, tags.id))
        .where(eq(toolTags.toolId, row.id)),
      db
        .select({
          id: reviews.id,
          title: reviews.title,
          body: reviews.body,
          pros: reviews.pros,
          cons: reviews.cons,
          authorName: users.name,
          authorUsername: users.username,
          createdAt: reviews.createdAt,
        })
        .from(reviews)
        .innerJoin(users, eq(reviews.userId, users.id))
        .where(and(eq(reviews.toolId, row.id), eq(reviews.moderationStatus, "visible")))
        .orderBy(desc(reviews.createdAt)),
      db
        .select({
          id: comments.id,
          body: comments.body,
          authorName: users.name,
          authorUsername: users.username,
          createdAt: comments.createdAt,
        })
        .from(comments)
        .innerJoin(users, eq(comments.userId, users.id))
        .where(and(eq(comments.toolId, row.id), eq(comments.moderationStatus, "visible")))
        .orderBy(desc(comments.createdAt)),
      listPublishedTools({ category: row.categorySlug, limit: 6, withCount: false }),
    ]);
    const relatedTools = sameCat.tools.filter((t) => t.slug !== row.slug).slice(0, 3);

    const { discoveredAt, createdAt, upstreamUpdatedAtRaw, ...rowRest } = row;
    return {
      tool: {
        ...rowRest,
        upstreamUpdatedAt: upstreamUpdatedAtRaw ? upstreamUpdatedAtRaw.toISOString() : null,
        verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
        addedAt: (discoveredAt ?? createdAt)?.toISOString() ?? null,
        latestVersion: versions.find((v) => v.isLatest)?.version ?? versions[0]?.version ?? null,
        compatibility: compat.map((c) => ({ surface: c.surface, status: c.status, notes: c.notes })),
        tags: tagRows.map((t) => t.slug),
      },
      relatedTools,
      versions: versions.map((v) => ({
        id: v.id,
        version: v.version,
        changelog: v.changelog,
        releasedAt: v.releasedAt.toISOString(),
        isLatest: v.isLatest,
      })),
      reviewsList: reviewsList.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
      commentsList: commentsList.map((c) => ({ ...c, createdAt: c.createdAt.toISOString() })),
      dbConnected: true,
    };
  } catch (err) {
    logCatalogFallback("getToolDetailBySlug", err);
    const ref = VERIFIED_ECOSYSTEM_TOOLS.find((t) => t.slug === slug) ?? null;
    const relatedTools = ref
      ? VERIFIED_ECOSYSTEM_TOOLS.filter(
          (t) =>
            t.slug !== ref.slug &&
            (t.categorySlug === ref.categorySlug || t.tags.some((tg) => ref.tags.includes(tg))),
        ).slice(0, 3)
      : [];
    return {
      tool: ref,
      relatedTools,
      versions: ref?.latestVersion
        ? [{ id: "ref-v1", version: ref.latestVersion, changelog: "Reference catalog release.", releasedAt: new Date().toISOString(), isLatest: true }]
        : [],
      reviewsList: [],
      commentsList: [],
      dbConnected: false,
    };
  }
}

export async function listTutorialsMetadata(filters?: {
  module?: string;
  difficulty?: string;
  contentType?: string;
}): Promise<{ tutorials: CatalogTutorial[]; dbConnected: boolean }> {
  try {
    const conditions = [];
    if (filters?.module && filters.module !== "all") {
      conditions.push(eq(tutorialsMetadata.module, filters.module as CatalogTutorial["module"]));
    }
    if (filters?.difficulty && filters.difficulty !== "all") {
      conditions.push(eq(tutorialsMetadata.difficulty, filters.difficulty as CatalogTutorial["difficulty"]));
    }
    if (filters?.contentType && filters.contentType !== "all") {
      conditions.push(eq(tutorialsMetadata.contentType, filters.contentType as CatalogTutorial["contentType"]));
    }

    const rows = await db
      .select({
        id: tutorialsMetadata.id,
        slug: tutorialsMetadata.slug,
        sanityDocumentId: tutorialsMetadata.sanityDocumentId,
        contentType: tutorialsMetadata.contentType,
        module: tutorialsMetadata.module,
        title: tutorialsMetadata.title,
        summary: tutorialsMetadata.summary,
        difficulty: tutorialsMetadata.difficulty,
        estimatedMinutes: tutorialsMetadata.estimatedMinutes,
        isFeatured: tutorialsMetadata.isFeatured,
      })
      .from(tutorialsMetadata)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(tutorialsMetadata.isFeatured), desc(tutorialsMetadata.publishedAt));

    return { tutorials: rows, dbConnected: true };
  } catch {
    let items = REFERENCE_TUTORIALS;
    if (filters?.module && filters.module !== "all") {
      items = items.filter((t) => t.module === filters.module);
    }
    if (filters?.difficulty && filters.difficulty !== "all") {
      items = items.filter((t) => t.difficulty === filters.difficulty);
    }
    if (filters?.contentType && filters.contentType !== "all") {
      items = items.filter((t) => t.contentType === filters.contentType);
    }
    return { tutorials: items, dbConnected: false };
  }
}

export async function getTutorialMetadataBySlug(slug: string): Promise<{
  tutorial: CatalogTutorial | null;
  dbConnected: boolean;
}> {
  try {
    const [row] = await db
      .select({
        id: tutorialsMetadata.id,
        slug: tutorialsMetadata.slug,
        sanityDocumentId: tutorialsMetadata.sanityDocumentId,
        contentType: tutorialsMetadata.contentType,
        module: tutorialsMetadata.module,
        title: tutorialsMetadata.title,
        summary: tutorialsMetadata.summary,
        difficulty: tutorialsMetadata.difficulty,
        estimatedMinutes: tutorialsMetadata.estimatedMinutes,
        isFeatured: tutorialsMetadata.isFeatured,
      })
      .from(tutorialsMetadata)
      .where(eq(tutorialsMetadata.slug, slug))
      .limit(1);

    return { tutorial: row ?? null, dbConnected: true };
  } catch {
    return {
      tutorial: REFERENCE_TUTORIALS.find((t) => t.slug === slug) ?? null,
      dbConnected: false,
    };
  }
}

/**
 * Ranked pool (DEFAULT_LIST_CAP rows) plus every explicitly referenced slug, so
 * pages that resolve specific tools never lose them to the default cap.
 */
export async function listPublishedToolsIncluding(
  slugs: string[],
  filters: Parameters<typeof listPublishedTools>[0] = {},
): Promise<Awaited<ReturnType<typeof listPublishedTools>>> {
  const wanted = Array.from(new Set(slugs.filter(Boolean)));
  const chunks: string[][] = [];
  for (let i = 0; i < wanted.length; i += 50) chunks.push(wanted.slice(i, i + 50));
  // The default pool (no filters, popular order) is the shared cached top list.
  const isDefaultPool = Object.entries(filters).every(
    ([k, v]) => v === undefined || (k === "sort" && v === "popular"),
  );
  const [pool, ...extra] = await Promise.all([
    isDefaultPool ? listTopPublishedTools() : listPublishedTools(filters),
    ...chunks.map((c) => listPublishedTools({ slugs: c, limit: c.length, withCount: false })),
  ]);
  const seen = new Set(pool.tools.map((t) => t.slug));
  const merged = [...pool.tools];
  for (const r of extra) {
    for (const t of r.tools) {
      if (!seen.has(t.slug)) {
        seen.add(t.slug);
        merged.push(t);
      }
    }
  }
  return { ...pool, tools: merged };
}

type HighlightCandidate = Pick<CatalogTool, "slug" | "name" | "toolType" | "isFeatured" | "sourceName">;

/** Homepage selection rules, applied to the top DEFAULT_LIST_CAP tools by popularity. */
function pickHomepageHighlights<T extends HighlightCandidate>(list: T[]) {
  return {
    featured: list.filter((t) => t.isFeatured).slice(0, 3),
    academy: list.filter((t) => t.toolType === "course").slice(0, 3),
    cookbook: list
      .filter(
        (t) =>
          t.sourceName?.includes("cookbooks") ||
          t.slug.includes("code-review") ||
          t.slug.includes("agent-sdk"),
      )
      .slice(0, 4),
    automation: list
      .filter(
        (t) =>
          t.toolType === "connector" ||
          t.toolType === "agent" ||
          t.name.toLowerCase().includes("n8n"),
      )
      .slice(0, 3),
  };
}

export interface HomepageHighlights {
  featured: CatalogTool[];
  academy: CatalogTool[];
  cookbook: CatalogTool[];
  automation: CatalogTool[];
  totalCount: number;
  dbConnected: boolean;
}

/**
 * Homepage tool sections. Same result as filtering listPublishedTools({ sort: "popular" }),
 * but the 500-row ranking scan selects only five narrow columns, and full hydration
 * (compatibility, versions, tags, large text/JSON columns) runs for the ≤13 tools shown.
 */
export function getHomepageHighlights(): Promise<HomepageHighlights> {
  // Public, identical for every visitor: cache for 5 minutes (memory + Redis).
  // Snapshot fallbacks are not cached, so recovery from a DB outage is immediate.
  return cachedPublic("home:highlights:v1", 300, loadHomepageHighlights, {
    shouldCache: (r) => r.dbConnected,
  });
}

async function loadHomepageHighlights(): Promise<HomepageHighlights> {
  try {
    const published = eq(tools.publicationStatus, "published");
    const [candidates, [{ n: totalCount }]] = await Promise.all([
      db
        .select({
          slug: tools.slug,
          name: tools.name,
          toolType: tools.toolType,
          isFeatured: tools.isFeatured,
          sourceName: sources.name,
        })
        .from(tools)
        .innerJoin(categories, eq(tools.categoryId, categories.id))
        .leftJoin(sources, eq(tools.sourceId, sources.id))
        .where(published)
        .orderBy(...POPULAR_ORDER(), asc(tools.id))
        .limit(DEFAULT_LIST_CAP),
      db
        .select({ n: sql<number>`count(*)::int` })
        .from(tools)
        .innerJoin(categories, eq(tools.categoryId, categories.id))
        .where(published),
    ]);

    const picks = pickHomepageHighlights(candidates);
    const slugs = [...new Set(Object.values(picks).flat().map((t) => t.slug))];
    const bySlug = new Map<string, CatalogTool>();
    if (slugs.length > 0) {
      const full = await listPublishedTools({ slugs, limit: slugs.length, withCount: false });
      if (!full.dbConnected) throw new Error("hydration fell back to snapshot");
      for (const t of full.tools) bySlug.set(t.slug, t);
    }
    const resolve = (list: HighlightCandidate[]) =>
      list.map((t) => bySlug.get(t.slug)).filter((t): t is CatalogTool => Boolean(t));

    return {
      featured: resolve(picks.featured),
      academy: resolve(picks.academy),
      cookbook: resolve(picks.cookbook),
      automation: resolve(picks.automation),
      totalCount,
      dbConnected: true,
    };
  } catch (err) {
    logCatalogFallback("getHomepageHighlights", err);
    // listPublishedTools serves the verified snapshot when the database is unreachable.
    const { tools: list, totalCount, dbConnected } = await listPublishedTools({ sort: "popular" });
    return { ...pickHomepageHighlights(list), totalCount, dbConnected };
  }
}

/**
 * The DEFAULT_LIST_CAP most popular published tools, used by Build, Creative Studio and
 * Automation pages to match workflow stages to real catalogue tools. The list is the
 * same for every visitor and route, so one shared copy is cached in memory for 5 minutes
 * instead of each request loading ~500 hydrated rows plus an unused COUNT(*).
 * Memory only: ~1.3 MB of rows would cost more to move through Redis than to re-query.
 */
export function listTopPublishedTools(): ReturnType<typeof listPublishedTools> {
  return cachedPublic(
    "catalog:top-popular:v1",
    300,
    () => listPublishedTools({ sort: "popular", withCount: false }),
    { l2: false, shouldCache: (r) => r.dbConnected },
  );
}
