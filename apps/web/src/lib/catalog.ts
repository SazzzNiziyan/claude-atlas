import { and, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import {
  categories,
  comments,
  reviews,
  tags,
  toolCompatibility,
  toolTags,
  toolVersions,
  tools,
  tutorialsMetadata,
  users,
} from "@/db/schema";

export interface CatalogTool {
  id: string;
  slug: string;
  name: string;
  toolType: "skill" | "plugin" | "mcp" | "connector" | "agent" | "workflow";
  tagline: string;
  description: string;
  categoryName: string;
  categorySlug: string;
  officialUrl: string;
  repoUrl: string | null;
  docsUrl: string | null;
  pricingModel: "free" | "open_source" | "freemium" | "paid";
  verificationStatus: "pending" | "verified" | "rejected" | "archived";
  publicationStatus: "draft" | "in_review" | "published" | "archived";
  isFeatured: boolean;
  installCommand: string | null;
  configSnippet: Record<string, unknown> | null;
  averageRating: string;
  ratingCount: number;
  bookmarkCount: number;
  evidenceSummary: string | null;
  latestVersion: string | null;
  compatibility: Array<{ surface: string; status: string; notes: string | null }>;
  tags: string[];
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

const REFERENCE_TOOLS: CatalogTool[] = [
  {
    id: "ref-tool-1",
    slug: "postgres-mcp-inspector",
    name: "PostgreSQL Read-Only MCP Server",
    toolType: "mcp",
    tagline: "Inspect schemas, explain query plans, and run bounded read-only SQL via MCP.",
    description:
      "A hardened Model Context Protocol server enabling Claude Desktop and Claude Code to inspect normalized PostgreSQL schemas, analyze pgvector HNSW indexes, and execute read-only analytical queries with row limits.",
    categoryName: "MCP Servers",
    categorySlug: "mcp-servers",
    officialUrl: "https://modelcontextprotocol.io/examples",
    repoUrl: "https://github.com/modelcontextprotocol/servers",
    docsUrl: "https://modelcontextprotocol.io/docs",
    pricingModel: "open_source",
    verificationStatus: "verified",
    publicationStatus: "published",
    isFeatured: true,
    installCommand: "npx -y @modelcontextprotocol/server-postgres postgresql://localhost:5432/claude_atlas",
    configSnippet: { mcpServers: { postgres: { command: "npx", args: ["-y", "@modelcontextprotocol/server-postgres"] } } },
    averageRating: "4.90",
    ratingCount: 42,
    bookmarkCount: 128,
    evidenceSummary: "Verified against official MCP specification and read-only transaction guardrails.",
    latestVersion: "1.4.2",
    compatibility: [
      { surface: "claude_desktop", status: "supported", notes: "Tested over stdio transport." },
      { surface: "claude_code", status: "supported", notes: "Supports /mcp inspect." },
      { surface: "mcp_client", status: "supported", notes: "Compliant with MCP 2.x." },
    ],
    tags: ["mcp", "postgresql", "security"],
  },
  {
    id: "ref-tool-2",
    slug: "claude-code-architect-skill",
    name: "Claude Code Principal Architect Skill",
    toolType: "skill",
    tagline: "Structured repository auditing, ADR drafting, and test-driven refactor instructions.",
    description:
      "An instructional SKILL.md bundle for Claude Code enforcing codebase discovery before editing, dependency-ordered migration planning, and mandatory regression verification.",
    categoryName: "Skills",
    categorySlug: "claude-skills",
    officialUrl: "https://docs.anthropic.com/en/docs/claude-code",
    repoUrl: "https://github.com/anthropics/claude-code",
    docsUrl: "https://docs.anthropic.com/en/docs/claude-code",
    pricingModel: "free",
    verificationStatus: "verified",
    publicationStatus: "published",
    isFeatured: true,
    installCommand: "mkdir -p ~/.claude/skills/architect",
    configSnippet: { skill: "claude-code-architect", permissions: ["read", "edit", "test"] },
    averageRating: "4.85",
    ratingCount: 31,
    bookmarkCount: 96,
    evidenceSummary: "Validated across multi-file TypeScript and Python repositories.",
    latestVersion: "2.1.0",
    compatibility: [
      { surface: "claude_code", status: "supported", notes: "Primary target surface." },
      { surface: "claude_desktop", status: "supported", notes: "Compatible via project instructions." },
    ],
    tags: ["claude-code", "typescript"],
  },
  {
    id: "ref-tool-3",
    slug: "context-hygiene-plugin",
    name: "Context Budget & Prompt Cache Plugin",
    toolType: "plugin",
    tagline: "Track prompt cache hit rates, token ceilings, and context pruning thresholds live.",
    description:
      "Developer plugin surfacing real-time token budgets, Anthropic prompt caching breakpoints, and redundant file-read alerts inside coding sessions.",
    categoryName: "Plugins & Connectors",
    categorySlug: "plugins-connectors",
    officialUrl: "https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching",
    repoUrl: "https://github.com/claude-atlas/context-hygiene-plugin",
    docsUrl: "https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching",
    pricingModel: "open_source",
    verificationStatus: "verified",
    publicationStatus: "published",
    isFeatured: true,
    installCommand: "pnpm add -D @claude-atlas/context-hygiene-plugin",
    configSnippet: { cacheBreakpointMinTokens: 1024, maxContextRatio: 0.75 },
    averageRating: "4.75",
    ratingCount: 19,
    bookmarkCount: 64,
    evidenceSummary: "Measured against Anthropic prompt caching minimum token requirements.",
    latestVersion: "1.1.0",
    compatibility: [
      { surface: "claude_code", status: "supported", notes: "IDE telemetry panel." },
      { surface: "api", status: "supported", notes: "Compatible with Messages API usage metadata." },
    ],
    tags: ["claude-code", "security"],
  },
  {
    id: "ref-tool-4",
    slug: "n8n-claude-triage-connector",
    name: "n8n Webhook & Claude Triage Connector",
    toolType: "connector",
    tagline: "Route inbound support and GitHub webhooks through deterministic Claude classification.",
    description:
      "Production connector linking n8n webhook triggers with structured JSON Claude responses, retry backoff, and Slack/Linear escalation.",
    categoryName: "Business Automation",
    categorySlug: "business-automation",
    officialUrl: "https://n8n.io/integrations/",
    repoUrl: "https://github.com/claude-atlas/n8n-claude-connector",
    docsUrl: "https://docs.n8n.io/",
    pricingModel: "open_source",
    verificationStatus: "verified",
    publicationStatus: "published",
    isFeatured: true,
    installCommand: "npm install n8n-nodes-claude-atlas",
    configSnippet: { webhookMethod: "POST", responseFormat: "json_schema", maxRetries: 3 },
    averageRating: "4.70",
    ratingCount: 24,
    bookmarkCount: 73,
    evidenceSummary: "Verified webhook HMAC signature verification and structured output parsing.",
    latestVersion: "1.3.0",
    compatibility: [
      { surface: "n8n", status: "supported", notes: "Custom node & webhook trigger." },
      { surface: "api", status: "supported", notes: "Messages API JSON schema." },
    ],
    tags: ["n8n", "security"],
  },
  {
    id: "ref-tool-5",
    slug: "langgraph-rag-verifier-agent",
    name: "Grounded Citation Verification Agent",
    toolType: "agent",
    tagline: "Multi-step LangGraph agent that audits RAG answers against retrieved source chunks.",
    description:
      "A stateful LangGraph agent implementing hybrid pgvector + BM25 retrieval, reranking, and deterministic citation validation before emitting responses.",
    categoryName: "Agents",
    categorySlug: "autonomous-agents",
    officialUrl: "https://langchain-ai.github.io/langgraph/",
    repoUrl: "https://github.com/claude-atlas/rag-verifier-agent",
    docsUrl: "https://langchain-ai.github.io/langgraph/",
    pricingModel: "open_source",
    verificationStatus: "verified",
    publicationStatus: "published",
    isFeatured: true,
    installCommand: "pip install claude-atlas-rag-verifier",
    configSnippet: { graph: "rag_verifier", checkpoint: "postgres", minCitations: 1 },
    averageRating: "4.92",
    ratingCount: 37,
    bookmarkCount: 112,
    evidenceSummary: "Evaluated with LangSmith citation correctness and retrieval relevance datasets.",
    latestVersion: "1.0.4",
    compatibility: [
      { surface: "api", status: "supported", notes: "FastAPI + LangGraph runtime." },
      { surface: "mcp_client", status: "supported", notes: "Can consume MCP retrieval tools." },
    ],
    tags: ["rag", "langgraph", "postgresql"],
  },
  {
    id: "ref-tool-6",
    slug: "remotion-storyboard-workflow",
    name: "Claude Storyboard to Motion Graphics Pipeline",
    toolType: "workflow",
    tagline: "Convert creative briefs into shot lists, React Remotion scenes, and audio cues.",
    description:
      "End-to-end Creative Studio automation generating structured scene timelines, typography tokens, and camera-motion keyframes for short-form reels and film pre-visualization.",
    categoryName: "Creative Production",
    categorySlug: "creative-production",
    officialUrl: "https://www.remotion.dev/",
    repoUrl: "https://github.com/claude-atlas/remotion-storyboard-workflow",
    docsUrl: "https://www.remotion.dev/docs/",
    pricingModel: "free",
    verificationStatus: "verified",
    publicationStatus: "published",
    isFeatured: false,
    installCommand: "npx create-video@latest --template claude-atlas-storyboard",
    configSnippet: { fps: 30, aspectRatios: ["16:9", "9:16"], exportFormat: "mp4" },
    averageRating: "4.80",
    ratingCount: 18,
    bookmarkCount: 54,
    evidenceSummary: "Tested across 1080p vertical reel and 16:9 explainer templates.",
    latestVersion: "1.2.0",
    compatibility: [
      { surface: "claude_web", status: "supported", notes: "Artifacts & storyboard JSON." },
      { surface: "claude_code", status: "supported", notes: "Remotion TSX generation." },
    ],
    tags: ["creative-ai", "typescript"],
  },
];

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

export async function listPublishedTools(filters?: {
  q?: string;
  toolType?: string;
  pricing?: string;
  surface?: string;
}): Promise<{ tools: CatalogTool[]; dbConnected: boolean }> {
  try {
    const conditions = [eq(tools.publicationStatus, "published")];
    if (filters?.toolType && filters.toolType !== "all") {
      conditions.push(eq(tools.toolType, filters.toolType as CatalogTool["toolType"]));
    }
    if (filters?.pricing && filters.pricing !== "all") {
      conditions.push(eq(tools.pricingModel, filters.pricing as CatalogTool["pricingModel"]));
    }
    if (filters?.q && filters.q.trim()) {
      const pattern = `%${filters.q.trim()}%`;
      conditions.push(
        or(
          ilike(tools.name, pattern),
          ilike(tools.tagline, pattern),
          ilike(tools.description, pattern),
        )!,
      );
    }

    const rows = await db
      .select({
        id: tools.id,
        slug: tools.slug,
        name: tools.name,
        toolType: tools.toolType,
        tagline: tools.tagline,
        description: tools.description,
        categoryName: categories.name,
        categorySlug: categories.slug,
        officialUrl: tools.officialUrl,
        repoUrl: tools.repoUrl,
        docsUrl: tools.docsUrl,
        pricingModel: tools.pricingModel,
        verificationStatus: tools.verificationStatus,
        publicationStatus: tools.publicationStatus,
        isFeatured: tools.isFeatured,
        installCommand: tools.installCommand,
        configSnippet: tools.configSnippet,
        averageRating: tools.averageRating,
        ratingCount: tools.ratingCount,
        bookmarkCount: tools.bookmarkCount,
        evidenceSummary: tools.evidenceSummary,
      })
      .from(tools)
      .innerJoin(categories, eq(tools.categoryId, categories.id))
      .where(and(...conditions))
      .orderBy(desc(tools.isFeatured), desc(tools.averageRating));

    if (rows.length === 0 && !filters?.q && !filters?.toolType) {
      return { tools: [], dbConnected: true };
    }

    const toolIds = rows.map((r) => r.id);
    const compatRows =
      toolIds.length > 0
        ? await db.select().from(toolCompatibility).where(inArray(toolCompatibility.toolId, toolIds))
        : [];
    const verRows =
      toolIds.length > 0
        ? await db
            .select()
            .from(toolVersions)
            .where(and(inArray(toolVersions.toolId, toolIds), eq(toolVersions.isLatest, true)))
        : [];
    const tagRows =
      toolIds.length > 0
        ? await db
            .select({ toolId: toolTags.toolId, slug: tags.slug })
            .from(toolTags)
            .innerJoin(tags, eq(toolTags.tagId, tags.id))
            .where(inArray(toolTags.toolId, toolIds))
        : [];

    let hydrated: CatalogTool[] = rows.map((r) => ({
      ...r,
      latestVersion: verRows.find((v) => v.toolId === r.id)?.version ?? null,
      compatibility: compatRows
        .filter((c) => c.toolId === r.id)
        .map((c) => ({ surface: c.surface, status: c.status, notes: c.notes })),
      tags: tagRows.filter((t) => t.toolId === r.id).map((t) => t.slug),
    }));

    if (filters?.surface && filters.surface !== "all") {
      hydrated = hydrated.filter((t) =>
        t.compatibility.some((c) => c.surface === filters.surface && c.status === "supported"),
      );
    }

    return { tools: hydrated, dbConnected: true };
  } catch {
    let items = REFERENCE_TOOLS;
    if (filters?.toolType && filters.toolType !== "all") {
      items = items.filter((t) => t.toolType === filters.toolType);
    }
    if (filters?.pricing && filters.pricing !== "all") {
      items = items.filter((t) => t.pricingModel === filters.pricing);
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
          t.tags.some((tg) => tg.includes(q)),
      );
    }
    return { tools: items, dbConnected: false };
  }
}

export async function getToolDetailBySlug(slug: string): Promise<{
  tool: CatalogTool | null;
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
        officialUrl: tools.officialUrl,
        repoUrl: tools.repoUrl,
        docsUrl: tools.docsUrl,
        pricingModel: tools.pricingModel,
        verificationStatus: tools.verificationStatus,
        publicationStatus: tools.publicationStatus,
        isFeatured: tools.isFeatured,
        installCommand: tools.installCommand,
        configSnippet: tools.configSnippet,
        averageRating: tools.averageRating,
        ratingCount: tools.ratingCount,
        bookmarkCount: tools.bookmarkCount,
        evidenceSummary: tools.evidenceSummary,
      })
      .from(tools)
      .innerJoin(categories, eq(tools.categoryId, categories.id))
      .where(and(eq(tools.slug, slug), eq(tools.publicationStatus, "published")))
      .limit(1);

    if (!row) {
      return { tool: null, versions: [], reviewsList: [], commentsList: [], dbConnected: true };
    }

    const compat = await db.select().from(toolCompatibility).where(eq(toolCompatibility.toolId, row.id));
    const versions = await db
      .select()
      .from(toolVersions)
      .where(eq(toolVersions.toolId, row.id))
      .orderBy(desc(toolVersions.releasedAt));
    const tagRows = await db
      .select({ slug: tags.slug })
      .from(toolTags)
      .innerJoin(tags, eq(toolTags.tagId, tags.id))
      .where(eq(toolTags.toolId, row.id));

    const reviewsList = await db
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
      .orderBy(desc(reviews.createdAt));

    const commentsList = await db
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
      .orderBy(desc(comments.createdAt));

    return {
      tool: {
        ...row,
        latestVersion: versions.find((v) => v.isLatest)?.version ?? versions[0]?.version ?? null,
        compatibility: compat.map((c) => ({ surface: c.surface, status: c.status, notes: c.notes })),
        tags: tagRows.map((t) => t.slug),
      },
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
  } catch {
    const ref = REFERENCE_TOOLS.find((t) => t.slug === slug) ?? null;
    return {
      tool: ref,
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
