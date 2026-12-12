import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { blogArticles, newsSources } from "@/db/schema";
import { fetchSanityDocumentBySlug, isSanityConfigured } from "@/lib/sanity";

export interface BlogCategory {
  slug: string;
  name: string;
  description: string;
}

export const BLOG_CATEGORIES: BlogCategory[] = [
  { slug: "ai-industry-news", name: "AI Industry News", description: "Major model launches, platform announcements, and ecosystem shifts." },
  { slug: "anthropic-and-claude", name: "Anthropic and Claude", description: "Claude models, Claude Code, Skills, Projects, and official Anthropic updates." },
  { slug: "openai", name: "OpenAI", description: "OpenAI models, Codex, API updates, and comparative developer workflows." },
  { slug: "google-gemini", name: "Google Gemini", description: "Gemini models, multimodal workflows, and Google AI developer tooling." },
  { slug: "ai-coding", name: "AI Coding", description: "Terminal agents, IDE workflows, automated code review, and test-driven AI engineering." },
  { slug: "ai-agents", name: "AI Agents", description: "Stateful orchestration, LangGraph, A2A interoperability, and agent evaluation." },
  { slug: "mcp", name: "MCP", description: "Model Context Protocol servers, security boundaries, and enterprise connectors." },
  { slug: "automation", name: "Automation", description: "n8n pipelines, signed webhooks, browser QA, and human-in-the-loop operations." },
  { slug: "open-source-ai", name: "Open Source AI", description: "Open MCP servers, community Skills, local tooling, and open benchmarks." },
  { slug: "research", name: "Research", description: "Grounding, hybrid retrieval, context engineering, and AI evaluation research." },
  { slug: "ai-security", name: "AI Security", description: "Hard/soft guardrails, SSRF defense, RBAC, and prompt injection mitigations." },
  { slug: "cloud-and-infrastructure", name: "Cloud and Infrastructure", description: "Docker, pgvector scaling, prompt caching economics, and observability." },
];

export interface NewsSourceConfig {
  slug: string;
  name: string;
  publisher: string;
  feedUrl: string;
  homepageUrl: string;
  sourceType: "rss" | "official_newsroom" | "engineering_blog";
}

export const APPROVED_NEWS_SOURCES: NewsSourceConfig[] = [
  {
    slug: "anthropic-news",
    name: "Anthropic Newsroom",
    publisher: "Anthropic",
    feedUrl: "https://www.anthropic.com/news",
    homepageUrl: "https://www.anthropic.com/news",
    sourceType: "official_newsroom",
  },
  {
    slug: "mcp-spec-updates",
    name: "Model Context Protocol Docs",
    publisher: "Model Context Protocol",
    feedUrl: "https://modelcontextprotocol.io/introduction",
    homepageUrl: "https://modelcontextprotocol.io/",
    sourceType: "official_newsroom",
  },
  {
    slug: "openai-news-rss",
    name: "OpenAI News RSS",
    publisher: "OpenAI",
    feedUrl: "https://openai.com/news/rss.xml",
    homepageUrl: "https://openai.com/news/",
    sourceType: "rss",
  },
  {
    slug: "google-ai-blog-rss",
    name: "Google AI Blog RSS",
    publisher: "Google",
    feedUrl: "https://blog.google/technology/ai/rss/",
    homepageUrl: "https://blog.google/technology/ai/",
    sourceType: "rss",
  },
  {
    slug: "langchain-blog-rss",
    name: "LangChain Engineering Blog",
    publisher: "LangChain",
    feedUrl: "https://blog.langchain.dev/rss/",
    homepageUrl: "https://blog.langchain.dev/",
    sourceType: "engineering_blog",
  },
];

export interface BlogArticleRecord {
  slug: string;
  title: string;
  seoDescription: string;
  summary: string;
  bodyMarkdown: string;
  categorySlug: string;
  categoryName: string;
  tags: string[];
  entities: string[];
  authorSlug: string;
  authorName: string;
  authorRole: string;
  reportingKind: "original_analysis" | "sourced_summary" | "technical_explainer";
  canonicalSourceUrl: string | null;
  sourcePublisher: string | null;
  sourceReferences: Array<{ label: string; url: string }>;
  featuredImageUrl: string | null;
  editorialStatus: "published" | "pending_review" | "rejected";
  isFeatured: boolean;
  publishedAt: string;
  updatedAt: string;
  relatedToolKeywords: string[];
  relatedVideoKeywords: string[];
}

const VERIFIED_EDITORIAL_ARTICLES: BlogArticleRecord[] = [
  {
    slug: "how-mcp-standardizes-ai-tool-integrations",
    title: "How the Model Context Protocol (MCP) Standardizes AI Tool Integrations",
    seoDescription:
      "Technical explainer on MCP architecture, stdio vs Streamable HTTP transports, read-only database safety, and how Claude Code connects to external systems.",
    summary:
      "An architectural breakdown of MCP servers, resources, and tools—and why separating host-enforced security from LLM reasoning is essential in production.",
    bodyMarkdown: `## Why Standardizing Tool Context Matters

Before the Model Context Protocol (MCP), every AI application maintained custom glue code for GitHub, PostgreSQL, Slack, and local filesystems. MCP replaces one-off integrations with a typed JSON-RPC contract separating **clients** (Claude Desktop, Claude Code, Cursor) from **servers** exposing tools, resources, and prompt templates.

## Core Primitives: Tools, Resources & Prompts

- **Tools**: Model-invoked actions validated against strict JSON Schemas (for example, \`search_tools\` or \`get_tutorial\`).
- **Resources**: Read-only URI-addressable context slices loaded cleanly without arbitrary shell execution.
- **Prompts**: Reusable parameterized workflows owned by the server.

## Security & Least-Privilege Patterns

In production deployments, critical boundaries must never rely solely on prompt instructions:
1. Enforce read-only SQL transactions (\`default_transaction_read_only = on\`) on database MCP servers.
2. Validate outbound URLs against explicit HTTPS allowlists to prevent SSRF.
3. Redact credentials and store secrets in environment variables referenced by \`.mcp.json\`, never inside repository files.

## Next Steps in Claude Atlas

Explore the interactive **MCP Development** track in Build or browse verified MCP servers in **Marketly**.`,
    categorySlug: "mcp",
    categoryName: "MCP",
    tags: ["mcp", "claude-code", "security", "architecture"],
    entities: ["Anthropic", "Model Context Protocol", "Claude Code", "PostgreSQL"],
    authorSlug: "claude-atlas-editorial",
    authorName: "Claude Atlas Editorial",
    authorRole: "Independent GenAI Architecture Team",
    reportingKind: "technical_explainer",
    canonicalSourceUrl: "https://modelcontextprotocol.io/introduction",
    sourcePublisher: "Model Context Protocol",
    sourceReferences: [
      { label: "Official MCP Specification & Docs", url: "https://modelcontextprotocol.io/introduction" },
      { label: "Anthropic MCP Announcement", url: "https://www.anthropic.com/news/model-context-protocol" },
    ],
    featuredImageUrl: null,
    editorialStatus: "published",
    isFeatured: true,
    publishedAt: "2026-11-18T10:00:00Z",
    updatedAt: "2026-12-01T12:00:00Z",
    relatedToolKeywords: ["mcp", "github", "postgres"],
    relatedVideoKeywords: ["mcp", "claude code", "server"],
  },
  {
    slug: "claude-code-terminal-engineering-workflows",
    title: "Claude Code in Practice: Context Hygiene, Hooks, and Subagent Verification",
    seoDescription:
      "Practical engineering guide to structuring CLAUDE.md, progressive-disclosure SKILL.md files, deterministic hooks, and subagent delegation in Claude Code.",
    summary:
      "How experienced engineering teams structure repositories for Claude Code using scoped context, deterministic test hooks, and isolated subagent research.",
    bodyMarkdown: `## Why Terminal-Native Agents Change Repo Workflows

Claude Code operates directly inside your repository shell—reading files on demand, inspecting \`git diff\`, running test suites, and verifying builds before you commit.

## Three Practices That Prevent Context Drift

1. **Maintain a Concise \`CLAUDE.md\`**: Document exact build, lint, and test commands plus forbidden patterns so every session starts aligned.
2. **Use Progressive-Disclosure \`SKILL.md\` Files**: Load only ~100-token skill metadata upfront and pull full instructions only when a task matches.
3. **Enforce Deterministic Hooks**: Use \`PreToolUse\` / \`PostToolUse\` host scripts to run linters and block unsafe commands deterministically.

## Isolating Heavy Exploration in Subagents

When auditing an unfamiliar codebase, delegating read-only exploration to a subagent keeps verbose search output out of the parent implementation context.`,
    categorySlug: "anthropic-and-claude",
    categoryName: "Anthropic and Claude",
    tags: ["claude-code", "skills", "hooks", "subagents"],
    entities: ["Anthropic", "Claude Code", "Agent Skills"],
    authorSlug: "claude-atlas-editorial",
    authorName: "Claude Atlas Editorial",
    authorRole: "Independent GenAI Architecture Team",
    reportingKind: "original_analysis",
    canonicalSourceUrl: "https://code.claude.com/docs/en/overview",
    sourcePublisher: "Anthropic Docs",
    sourceReferences: [
      { label: "Claude Code Official Documentation", url: "https://code.claude.com/docs/en/overview" },
      { label: "Anthropic Official Skills Repo", url: "https://github.com/anthropics/skills" },
    ],
    featuredImageUrl: null,
    editorialStatus: "published",
    isFeatured: true,
    publishedAt: "2026-11-24T09:30:00Z",
    updatedAt: "2026-12-05T14:00:00Z",
    relatedToolKeywords: ["claude code", "skill", "git"],
    relatedVideoKeywords: ["claude code", "terminal", "skill"],
  },
  {
    slug: "hybrid-rag-pgvector-and-postgresql-fts",
    title: "Hybrid RAG with pgvector and PostgreSQL Full-Text Search: A Production Blueprint",
    seoDescription:
      "Learn why combining dense pgvector embeddings with sparse PostgreSQL tsvector FTS via Reciprocal Rank Fusion outperforms single-retriever RAG.",
    summary:
      "A technical deep dive into Reciprocal Rank Fusion (RRF), citation validation, and embedding reuse in PostgreSQL.",
    bodyMarkdown: `## Why Pure Vector Search Misses Exact Identifiers

Dense embeddings excel at semantic paraphrasing, but exact symbol names, error codes, and tool slugs (like \`blender-mcp\` or \`0006_blog_pulse_seo.sql\`) frequently rank poorly without lexical matching.

## Combining Dense + Sparse Retrieval via RRF

Using a single PostgreSQL database with **pgvector** (\`HNSW\` cosine index) alongside **GIN \`tsvector\`** full-text search lets you fuse top-k candidates with Reciprocal Rank Fusion (\`1 / (k + rank)\`) in one transactional store.

## Grounded Generation & Citation Validation

Every retrieved chunk should carry canonical provenance (\`source_url\`, \`content_hash\`). After generation, host code validates that every cited ID maps to a retrieved chunk—refusing unsupported claims cleanly.`,
    categorySlug: "research",
    categoryName: "Research",
    tags: ["rag", "pgvector", "postgresql", "langgraph"],
    entities: ["PostgreSQL", "pgvector", "LangGraph", "LangSmith"],
    authorSlug: "genai-systems-desk",
    authorName: "GenAI Systems Desk",
    authorRole: "RAG & Retrieval Engineering",
    reportingKind: "technical_explainer",
    canonicalSourceUrl: "https://docs.anthropic.com/en/docs/build-with-claude/embeddings",
    sourcePublisher: "Anthropic Documentation",
    sourceReferences: [
      { label: "Anthropic Embeddings & Retrieval Guide", url: "https://docs.anthropic.com/en/docs/build-with-claude/embeddings" },
      { label: "pgvector GitHub Repository", url: "https://github.com/pgvector/pgvector" },
    ],
    featuredImageUrl: null,
    editorialStatus: "published",
    isFeatured: true,
    publishedAt: "2026-11-29T11:15:00Z",
    updatedAt: "2026-12-06T09:00:00Z",
    relatedToolKeywords: ["rag", "pgvector", "postgres"],
    relatedVideoKeywords: ["rag", "pgvector", "embeddings"],
  },
  {
    slug: "comparing-ai-coding-surfaces-claude-code-cursor-codex-windsurf",
    title: "AI Coding Surfaces Compared: Claude Code, Cursor, Windsurf, Gemini CLI & Codex",
    seoDescription:
      "Objective comparison of terminal-native and IDE AI coding workflows, MCP compatibility, and shared Skills across modern AI developer platforms.",
    summary:
      "How MCP servers and standardized SKILL.md conventions let developers share tooling across Claude Code, Cursor, Windsurf, Gemini, and OpenAI Codex.",
    bodyMarkdown: `## Portable Tooling Across AI Coding Platforms

Modern AI developers rarely rely on a single surface. Terminal agents like **Claude Code** and **OpenAI Codex** excel at multi-file refactors and test loops, while AI-native IDEs like **Cursor** and **Windsurf** optimize inline edits and visual diffs.

## Why MCP Bridges Platforms

Because MCP defines a transport-agnostic protocol, a single verified MCP server (such as GitHub MCP, Postgres MCP, or Blender MCP) can serve context consistently across multiple compatible clients.`,
    categorySlug: "ai-coding",
    categoryName: "AI Coding",
    tags: ["ai-coding", "claude-code", "cursor", "codex", "mcp"],
    entities: ["Claude Code", "Cursor", "Windsurf", "OpenAI Codex", "Google Gemini"],
    authorSlug: "claude-atlas-editorial",
    authorName: "Claude Atlas Editorial",
    authorRole: "Independent Technical Editors",
    reportingKind: "original_analysis",
    canonicalSourceUrl: null,
    sourcePublisher: "Claude Atlas",
    sourceReferences: [
      { label: "Claude Code Documentation", url: "https://code.claude.com/docs/en/overview" },
      { label: "Model Context Protocol Clients", url: "https://modelcontextprotocol.io/clients" },
    ],
    featuredImageUrl: null,
    editorialStatus: "published",
    isFeatured: false,
    publishedAt: "2026-12-03T15:00:00Z",
    updatedAt: "2026-12-08T10:00:00Z",
    relatedToolKeywords: ["claude code", "cursor", "mcp"],
    relatedVideoKeywords: ["claude code", "coding", "agent"],
  },
  {
    slug: "resilient-n8n-claude-automation-with-hitl-gates",
    title: "Designing Resilient n8n + Claude Automations with Human-in-the-Loop Gates",
    seoDescription:
      "How to build idempotent n8n + Claude workflows with HMAC webhook verification, RAG policy lookup, and Slack/dashboard human approval gates.",
    summary:
      "A practical security and reliability checklist for moving AI business automations from fragile demos to auditable production pipelines.",
    bodyMarkdown: `## Never Skip Deterministic Validation on Webhooks

Every webhook trigger should verify HMAC signatures, enforce strict payload size caps, and record an idempotency key before invoking an LLM.

## Pairing Haiku Triage with Sonnet Drafting

Route high-volume classification to **Claude Haiku** for low latency and predictable cost, then escalate complex grounded drafting to **Claude Sonnet** with retrieved policy chunks.

## Mandatory Human Approval for Outbound Actions

Before sending customer emails or modifying CRM records, pause execution for explicit human review in Slack or an internal approval queue.`,
    categorySlug: "automation",
    categoryName: "Automation",
    tags: ["n8n", "automation", "hitl", "security"],
    entities: ["n8n", "Claude Haiku", "Claude Sonnet", "Slack"],
    authorSlug: "genai-systems-desk",
    authorName: "GenAI Systems Desk",
    authorRole: "Automation & Workflows",
    reportingKind: "technical_explainer",
    canonicalSourceUrl: null,
    sourcePublisher: "Claude Atlas",
    sourceReferences: [
      { label: "n8n Official Documentation", url: "https://docs.n8n.io/" },
      { label: "Claude Atlas Automation Studio", url: "https://docs.anthropic.com/" },
    ],
    featuredImageUrl: null,
    editorialStatus: "published",
    isFeatured: false,
    publishedAt: "2026-12-07T08:45:00Z",
    updatedAt: "2026-12-09T11:30:00Z",
    relatedToolKeywords: ["n8n", "webhook", "slack"],
    relatedVideoKeywords: ["n8n", "automation", "workflow"],
  },
  {
    slug: "prompt-caching-and-model-routing-economics",
    title: "Prompt Caching and Model Routing: Measuring Real GenAI Cost Optimization",
    seoDescription:
      "Understand Anthropic prompt caching prefixes, token counting, embedding reuse, and Haiku/Sonnet routing without guessing savings.",
    summary:
      "Practical engineering strategies to reduce GenAI latency and token spend using prefix caching, context pruning, and measured telemetry.",
    bodyMarkdown: `## Structure System Prompts for Cache Hits

Place static conventions, tool schemas, and reference examples at the start of the prompt (>= 1,024 tokens) with explicit \`cache_control\` breakpoints, keeping volatile user inputs at the end.

## Track Measured Costs, Never Guesses

Log actual \`input_tokens\`, \`output_tokens\`, \`cache_read_tokens\`, and estimated USD spend in PostgreSQL and LangSmith so optimizations are backed by real measurements.`,
    categorySlug: "cloud-and-infrastructure",
    categoryName: "Cloud and Infrastructure",
    tags: ["prompt-caching", "cost-optimization", "observability", "langsmith"],
    entities: ["Anthropic", "Claude Sonnet", "Claude Haiku", "LangSmith"],
    authorSlug: "claude-atlas-editorial",
    authorName: "Claude Atlas Editorial",
    authorRole: "Independent GenAI Architecture Team",
    reportingKind: "technical_explainer",
    canonicalSourceUrl: "https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching",
    sourcePublisher: "Anthropic Documentation",
    sourceReferences: [
      { label: "Anthropic Prompt Caching Docs", url: "https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching" },
    ],
    featuredImageUrl: null,
    editorialStatus: "published",
    isFeatured: false,
    publishedAt: "2026-12-09T16:00:00Z",
    updatedAt: "2026-12-10T09:00:00Z",
    relatedToolKeywords: ["claude", "langsmith", "sdk"],
    relatedVideoKeywords: ["prompt", "caching", "claude"],
  },
];

export function extractTocHeadings(markdown: string): Array<{ id: string; text: string }> {
  const lines = markdown.split("\n");
  const headings: Array<{ id: string; text: string }> = [];
  for (const line of lines) {
    const m = /^##\s+(.+)$/.exec(line.trim());
    if (m) {
      const text = m[1].trim();
      const id = text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      headings.push({ id, text });
    }
  }
  return headings;
}

export async function listPublishedArticles(options?: {
  categorySlug?: string;
  tag?: string;
  authorSlug?: string;
  q?: string;
  limit?: number;
}): Promise<BlogArticleRecord[]> {
  let dbRows: BlogArticleRecord[] = [];
  try {
    const rows = await db
      .select()
      .from(blogArticles)
      .where(eq(blogArticles.editorialStatus, "published"))
      .orderBy(desc(blogArticles.publishedAt));

    dbRows = rows.map((r) => ({
      slug: r.slug,
      title: r.title,
      seoDescription: r.seoDescription,
      summary: r.summary,
      bodyMarkdown: r.bodyMarkdown,
      categorySlug: r.categorySlug,
      categoryName: r.categoryName,
      tags: r.tags,
      entities: r.entities,
      authorSlug: r.authorSlug,
      authorName: r.authorName,
      authorRole: r.authorRole,
      reportingKind: (r.reportingKind as BlogArticleRecord["reportingKind"]) ?? "original_analysis",
      canonicalSourceUrl: r.canonicalSourceUrl,
      sourcePublisher: r.sourcePublisher,
      sourceReferences: r.sourceReferences,
      featuredImageUrl: r.featuredImageUrl,
      editorialStatus: "published",
      isFeatured: r.isFeatured,
      publishedAt: (r.publishedAt ?? r.updatedAt).toISOString(),
      updatedAt: r.updatedAt.toISOString(),
      relatedToolKeywords: r.tags.slice(0, 3),
      relatedVideoKeywords: r.tags.slice(0, 3),
    }));
  } catch {
    dbRows = [];
  }

  // Merge DB-published articles with verified fallback editorial articles, deduplicated by slug
  const mergedMap = new Map<string, BlogArticleRecord>();
  for (const art of dbRows) mergedMap.set(art.slug, art);
  for (const art of VERIFIED_EDITORIAL_ARTICLES) {
    if (!mergedMap.has(art.slug)) mergedMap.set(art.slug, art);
  }

  let items = Array.from(mergedMap.values()).sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt),
  );

  if (options?.categorySlug && options.categorySlug !== "all") {
    items = items.filter((a) => a.categorySlug === options.categorySlug);
  }
  if (options?.tag) {
    const tLower = options.tag.toLowerCase();
    items = items.filter((a) => a.tags.some((t) => t.toLowerCase() === tLower));
  }
  if (options?.authorSlug) {
    items = items.filter((a) => a.authorSlug === options.authorSlug);
  }
  if (options?.q?.trim()) {
    const qLower = options.q.trim().toLowerCase();
    items = items.filter(
      (a) =>
        a.title.toLowerCase().includes(qLower) ||
        a.summary.toLowerCase().includes(qLower) ||
        a.categoryName.toLowerCase().includes(qLower) ||
        a.tags.some((t) => t.toLowerCase().includes(qLower)),
    );
  }

  return items.slice(0, options?.limit ?? 50);
}

export async function getArticleBySlug(slug: string): Promise<BlogArticleRecord | null> {
  // Prefer Sanity if configured and matching an article document
  if (isSanityConfigured()) {
    try {
      const doc = await fetchSanityDocumentBySlug(slug);
      if (doc && doc._type === "article") {
        return {
          slug: doc.slug,
          title: doc.title,
          seoDescription: doc.summary,
          summary: doc.summary,
          bodyMarkdown: doc.summary,
          categorySlug: "ai-industry-news",
          categoryName: "AI Industry News",
          tags: doc.toolchain ?? [],
          entities: doc.toolchain ?? [],
          authorSlug: "claude-atlas-editorial",
          authorName: doc.author?.name ?? "Claude Atlas Editorial",
          authorRole: doc.author?.role ?? "Independent Technical Editors",
          reportingKind: "original_analysis",
          canonicalSourceUrl: null,
          sourcePublisher: "Sanity CMS",
          sourceReferences: [],
          featuredImageUrl: null,
          editorialStatus: "published",
          isFeatured: false,
          publishedAt: doc.publishedAt ?? new Date().toISOString(),
          updatedAt: doc.publishedAt ?? new Date().toISOString(),
          relatedToolKeywords: doc.toolchain?.slice(0, 3) ?? ["claude"],
          relatedVideoKeywords: doc.toolchain?.slice(0, 3) ?? ["claude"],
        };
      }
    } catch {
      // fall through to DB / curated
    }
  }

  const all = await listPublishedArticles({ limit: 100 });
  return all.find((a) => a.slug === slug) ?? null;
}

export async function listNewsSourcesStatus() {
  try {
    const rows = await db.select().from(newsSources);
    if (rows.length > 0) return rows;
  } catch {
    // fallback
  }
  return APPROVED_NEWS_SOURCES.map((s) => ({
    id: s.slug,
    slug: s.slug,
    name: s.name,
    publisher: s.publisher,
    feedUrl: s.feedUrl,
    homepageUrl: s.homepageUrl,
    sourceType: s.sourceType,
    isApproved: true,
    isEnabled: true,
    lastFetchedAt: null as Date | null,
    lastError: null as string | null,
    articleCount: 0,
  }));
}

export async function listPendingBlogArticles() {
  try {
    return await db
      .select()
      .from(blogArticles)
      .where(and(eq(blogArticles.editorialStatus, "pending_review")))
      .orderBy(desc(blogArticles.retrievedAt));
  } catch {
    return [];
  }
}

export function isValidPublicHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host === "169.254.169.254" ||
      host.endsWith(".local")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}
