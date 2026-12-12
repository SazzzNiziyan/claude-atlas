import { and, desc, eq, ilike } from "drizzle-orm";
import { db } from "@/db";
import { comments, users } from "@/db/schema";
import {
  listPublishedTools,
  listTutorialsMetadata,
  MAX_SEARCH_QUERY_LENGTH,
  type CatalogTool,
  type CatalogTutorial,
} from "@/lib/catalog";
import { CREATIVE_CATEGORIES } from "@/lib/creative-studio";
import { CLAUDE_PRODUCTS } from "@/lib/products";
import {
  listPublishedVideos,
  listVideoChannels,
  listVideoLearningPaths,
  listVideoPlaylists,
  type CatalogVideo,
  type CatalogVideoLearningPath,
} from "@/lib/videos";

export type GlobalSearchCategory =
  | "all"
  | "marketly"
  | "skills"
  | "plugins"
  | "mcp"
  | "connectors"
  | "agents"
  | "courses"
  | "tutorials"
  | "paths"
  | "docs"
  | "videos"
  | "playlists"
  | "creators"
  | "build"
  | "automation"
  | "creative"
  | "community";

export interface GlobalSearchHit {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  category: Exclude<GlobalSearchCategory, "all">;
  categoryLabel: string;
  badge?: string;
  score: number;
  publisher?: string;
  description?: string;
  platforms?: string[];
  verified?: boolean;
  externalUrl?: string | null;
}

export interface GlobalSearchGroup {
  category: Exclude<GlobalSearchCategory, "all">;
  label: string;
  hits: GlobalSearchHit[];
}

export interface GlobalSearchResult {
  query: string;
  category: GlobalSearchCategory;
  totalCount: number;
  groups: GlobalSearchGroup[];
  counts: {
    videos: number;
    tools: number;
    tutorials: number;
    learningPaths: number;
    playlists: number;
    creators: number;
    build: number;
    automation: number;
    creative: number;
    community: number;
  };
  // Backward-compatible raw collections for existing /api/search consumers
  tools: CatalogTool[];
  videos: CatalogVideo[];
  tutorials: CatalogTutorial[];
  learningPaths: CatalogVideoLearningPath[];
}

export interface BuildSearchItem {
  slug: string;
  title: string;
  description: string;
  href: string;
  keywords: string[];
  kind: "build" | "automation";
}

export const BUILD_SEARCH_INDEX: BuildSearchItem[] = [
  {
    slug: "claude-code",
    title: "Claude Code Studio",
    description:
      "3 structured courses (Fundamentals, Practical, Production) and 3 interactive multi-stage engineering workflows.",
    href: "/build/claude-code",
    keywords: ["claude code", "terminal", "cli", "claudemd", "hooks", "subagents", "mcp", "testing"],
    kind: "build",
  },
  {
    slug: "creative-studio",
    title: "Creative Studio",
    description:
      "12 interactive creative production disciplines: AI Video, Filmmaking, Image Gen, 3D & Blender, Motion Graphics & Audio.",
    href: "/creative-studio",
    keywords: ["creative", "video", "blender", "3d", "film", "motion graphics", "audio", "design", "reels"],
    kind: "build",
  },
  {
    slug: "app-web-development",
    title: "App & Web Development",
    description:
      "Build full-stack Next.js, React, TypeScript, and PostgreSQL web applications using structured Claude Code workflows.",
    href: "/build/app-web-development",
    keywords: ["web", "frontend", "backend", "nextjs", "react", "typescript", "fullstack", "database"],
    kind: "build",
  },
  {
    slug: "ai-agent-development",
    title: "AI Agent Development",
    description:
      "Design stateful LangGraph agents, Anthropic Agent SDK loops, tool use, memory, and human-in-the-loop checkpoints.",
    href: "/build/ai-agent-development",
    keywords: ["agent", "langgraph", "agent sdk", "a2a", "subagents", "multi-agent", "hitl"],
    kind: "build",
  },
  {
    slug: "mcp-development",
    title: "MCP Development",
    description:
      "Architect read-only and scoped Model Context Protocol servers in Python/TypeScript with .mcp.json and security guardrails.",
    href: "/build/mcp-development",
    keywords: ["mcp", "model context protocol", "server", "blender", "tools", "resources", "prompts"],
    kind: "build",
  },
  {
    slug: "rag-knowledge-systems",
    title: "RAG & Knowledge Systems",
    description:
      "Build hybrid pgvector + FTS retrieval, Reciprocal Rank Fusion, citation validation, and grounding evaluations.",
    href: "/build/rag-knowledge-systems",
    keywords: ["rag", "pgvector", "embeddings", "hybrid retrieval", "citations", "langchain", "evals"],
    kind: "build",
  },
  {
    slug: "automation-workflows",
    title: "Automation & Workflows",
    description:
      "Build resilient n8n, webhook, browser, email, and human-in-the-loop business automations powered by Claude.",
    href: "/build/automation",
    keywords: ["automation", "n8n", "webhook", "browser", "playwright", "cron", "sync", "workflow"],
    kind: "automation",
  },
  {
    slug: "api-development",
    title: "API Development",
    description:
      "Integrate Messages API, structured outputs, prompt caching breakpoints, streaming, and FastAPI/Next.js backends.",
    href: "/build/api-development",
    keywords: ["api", "messages api", "sdk", "fastapi", "prompt caching", "streaming", "structured output"],
    kind: "build",
  },
  {
    slug: "data-document-processing",
    title: "Data & Document Processing",
    description:
      "Extract structured JSON from PDFs, logs, and transcripts with schema validation, token optimization, and batching.",
    href: "/build/data-document-processing",
    keywords: ["data", "document", "pdf", "json", "extraction", "etl", "batch"],
    kind: "build",
  },
  {
    slug: "developer-productivity",
    title: "Developer Productivity",
    description:
      "Accelerate repository exploration, code review, refactoring, test authoring, and CI/CD pipelines.",
    href: "/build/developer-productivity",
    keywords: ["productivity", "code review", "refactor", "git", "ci", "cd", "testing"],
    kind: "build",
  },
];

export const AUTOMATION_SEARCH_INDEX: BuildSearchItem[] = [
  {
    slug: "n8n-workflows",
    title: "n8n Workflows (Customer Support & Triage)",
    description:
      "Incoming Message → Webhook → Validate → Retrieve Context → Claude Draft → Human Approval → Send & Log.",
    href: "/build/automation#n8n-workflows",
    keywords: ["n8n", "customer support", "webhook", "triage", "slack", "crm"],
    kind: "automation",
  },
  {
    slug: "browser-automation",
    title: "Browser Automation & Playwright QA",
    description:
      "Headless Playwright accessibility-tree verification, multi-viewport checks, and automated regression flows.",
    href: "/build/automation#browser-automation",
    keywords: ["browser", "playwright", "qa", "e2e", "scraping"],
    kind: "automation",
  },
  {
    slug: "webhooks-api-automation",
    title: "Webhooks & API Automation",
    description:
      "HMAC-verified webhook ingestion, idempotency keys, and schema-validated API orchestration.",
    href: "/build/automation#api-automation",
    keywords: ["webhook", "api", "hmac", "idempotency"],
    kind: "automation",
  },
  {
    slug: "human-in-the-loop-automation",
    title: "Human-in-the-Loop (HITL) Automation",
    description:
      "Checkpointed multi-agent automation that pauses for explicit moderator/human approval before side effects.",
    href: "/build/automation#human-in-the-loop",
    keywords: ["hitl", "human approval", "langgraph", "review queue"],
    kind: "automation",
  },
];

function scoreTextMatch(qLower: string, title: string, body: string, bonus = 0): number {
  if (!qLower) return 10 + bonus;
  const t = title.toLowerCase();
  const b = body.toLowerCase();
  const tokens = qLower.split(/\s+/).filter((tk) => tk.length >= 2);
  let score = 0;

  if (t === qLower) score += 100;
  else if (t.startsWith(qLower)) score += 60;
  else if (t.includes(qLower)) score += 45;

  if (b.includes(qLower)) score += 20;

  for (const tk of tokens) {
    if (t.includes(tk)) score += 18;
    if (b.includes(tk)) score += 8;
  }

  return score > 0 ? score + bonus : 0;
}

const TOOL_TYPE_TO_GROUP: Record<
  CatalogTool["toolType"],
  { cat: Exclude<GlobalSearchCategory, "all">; label: string }
> = {
  skill: { cat: "skills", label: "Skills" },
  plugin: { cat: "plugins", label: "Plugins" },
  mcp: { cat: "mcp", label: "MCP Servers" },
  connector: { cat: "connectors", label: "Connectors" },
  agent: { cat: "agents", label: "Agents" },
  course: { cat: "courses", label: "Courses" },
  documentation: { cat: "docs", label: "Documentation" },
  workflow: { cat: "automation", label: "Automation Workflows" },
  framework: { cat: "marketly", label: "Marketly Resources" },
  sdk: { cat: "marketly", label: "Marketly Resources" },
  template: { cat: "marketly", label: "Marketly Resources" },
  repository: { cat: "marketly", label: "Marketly Resources" },
};

export async function executeGlobalSearch(options: {
  q?: string;
  category?: GlobalSearchCategory;
  difficulty?: string;
  origin?: string;
  toolType?: string;
  limit?: number;
}): Promise<GlobalSearchResult> {
  const q = (options.q ?? "").trim().slice(0, MAX_SEARCH_QUERY_LENGTH);
  const qLower = q.toLowerCase();
  const category = options.category ?? "all";
  const difficulty = options.difficulty ?? "all";
  const origin = options.origin ?? "all";
  const toolType = options.toolType ?? "all";
  const limit = Math.min(Math.max(options.limit ?? 60, 1), 60);

  const [
    { tools, totalCount: toolsTotal },
    { videos },
    { tutorials },
    learningPaths,
    playlists,
    channels,
  ] = await Promise.all([
    listPublishedTools({ q, difficulty, origin, toolType, limit }),
    listPublishedVideos({ q, difficulty, limit: 30 }),
    listTutorialsMetadata({ difficulty }),
    listVideoLearningPaths(),
    listVideoPlaylists(),
    listVideoChannels(),
  ]);

  const matchedTutorials = qLower
    ? tutorials.filter((t) => scoreTextMatch(qLower, t.title, `${t.summary} ${t.module}`) > 0)
    : tutorials;

  const matchedPaths = qLower
    ? learningPaths.filter(
        (p) =>
          scoreTextMatch(
            qLower,
            p.title,
            `${p.summary} ${p.steps.map((s) => s.title).join(" ")}`,
          ) > 0,
      )
    : learningPaths;

  const matchedPlaylists = qLower
    ? playlists.filter(
        (pl) => scoreTextMatch(qLower, pl.title, `${pl.description} ${pl.difficulty}`) > 0,
      )
    : playlists;

  const matchedCreators = qLower
    ? channels.filter(
        (ch) =>
          scoreTextMatch(
            qLower,
            ch.name,
            `${ch.description} ${ch.topicsCovered.join(" ")}`,
          ) > 0,
      )
    : channels;

  const matchedBuild = BUILD_SEARCH_INDEX.filter(
    (b) =>
      b.kind === "build" &&
      scoreTextMatch(qLower, b.title, `${b.description} ${b.keywords.join(" ")}`) > 0,
  );

  const matchedAutomation = AUTOMATION_SEARCH_INDEX.filter(
    (a) => scoreTextMatch(qLower, a.title, `${a.description} ${a.keywords.join(" ")}`) > 0,
  );

  const matchedCreative = CREATIVE_CATEGORIES.filter(
    (c) =>
      scoreTextMatch(
        qLower,
        c.name,
        `${c.tagline} ${c.introduction} ${c.toolKeywords.join(" ")} ${c.videoKeywords.join(" ")}`,
      ) > 0,
  );

  const matchedProducts = CLAUDE_PRODUCTS.filter(
    (p) =>
      scoreTextMatch(
        qLower,
        p.name,
        `${p.tagline} ${p.whatItIs} ${p.toolKeywords.join(" ")}`,
      ) > 0,
  );

  // Public community contributors & visible comments (only when DB reachable)
  let communityHits: GlobalSearchHit[] = [];
  if (qLower && (category === "all" || category === "community")) {
    try {
      const pattern = `%${q}%`;
      const [userRows, commentRows] = await Promise.all([
        db
          .select({ name: users.name, username: users.username, headline: users.headline })
          .from(users)
          .where(and(eq(users.isActive, true), ilike(users.name, pattern)))
          .limit(4),
        db
          .select({
            id: comments.id,
            body: comments.body,
            authorName: users.name,
            authorUsername: users.username,
          })
          .from(comments)
          .innerJoin(users, eq(comments.userId, users.id))
          .where(and(eq(comments.moderationStatus, "visible"), ilike(comments.body, pattern)))
          .orderBy(desc(comments.createdAt))
          .limit(4),
      ]);

      communityHits = [
        ...userRows.map((u) => ({
          id: `comm-user-${u.username}`,
          title: u.name,
          subtitle: u.headline ?? `@${u.username} · Community Contributor`,
          href: `/community/${u.username}`,
          category: "community" as const,
          categoryLabel: "Community",
          badge: "Contributor",
          score: scoreTextMatch(qLower, u.name, u.headline ?? "", 5),
        })),
        ...commentRows.map((c) => ({
          id: `comm-post-${c.id}`,
          title: `Discussion by ${c.authorName}`,
          subtitle: c.body.slice(0, 120),
          href: "/community",
          category: "community" as const,
          categoryLabel: "Community",
          badge: "Discussion",
          score: scoreTextMatch(qLower, c.authorName, c.body),
        })),
      ];
    } catch {
      communityHits = [];
    }
  }

  // Group hits cleanly
  const groupMap = new Map<Exclude<GlobalSearchCategory, "all">, GlobalSearchGroup>();
  const addHit = (hit: GlobalSearchHit, label: string) => {
    const existing = groupMap.get(hit.category);
    if (existing) {
      existing.hits.push(hit);
    } else {
      groupMap.set(hit.category, { category: hit.category, label, hits: [hit] });
    }
  };

  for (const tool of tools) {
    const mapped = TOOL_TYPE_TO_GROUP[tool.toolType] ?? {
      cat: "marketly" as const,
      label: "Marketly Resources",
    };
    const score =
      scoreTextMatch(
        qLower,
        tool.name,
        `${tool.tagline} ${tool.tags.join(" ")}`,
        (tool.isOfficial ? 8 : 0) + (tool.verificationStatus === "verified" ? 4 : 0),
      ) || 10;
    const platforms = Array.from(
      new Set(
        tool.compatibility
          .filter((c) => c.status !== "unsupported")
          .map((c) => c.surface.replace(/_/g, " "))
          .slice(0, 4),
      ),
    );
    const groupLabel = !qLower
      ? mapped.cat === "skills"
        ? "Popular Skills"
        : mapped.cat === "mcp"
          ? "Popular MCP Servers"
          : mapped.cat === "plugins"
            ? "Popular Plugins"
            : mapped.cat === "connectors"
              ? "Popular Connectors"
              : mapped.label
      : mapped.label;
    addHit(
      {
        id: `tool-${tool.slug}`,
        title: tool.name,
        subtitle: tool.tagline,
        href: `/discover/${tool.slug}`,
        category: mapped.cat,
        categoryLabel: groupLabel,
        badge: tool.isOfficial ? "Official" : tool.toolType.toUpperCase(),
        score,
        publisher: tool.isOfficial ? "Anthropic" : tool.sourceName ?? "Claude Atlas Registry",
        description: tool.description ? tool.description.slice(0, 260) : tool.tagline,
        platforms,
        verified: tool.verificationStatus === "verified",
        externalUrl: tool.websiteUrl ?? tool.repoUrl ?? tool.docsUrl ?? null,
      },
      groupLabel,
    );
  }

  for (const prod of matchedProducts) {
    addHit(
      {
        id: `prod-${prod.slug}`,
        title: prod.name,
        subtitle: prod.tagline,
        href: `/products/${prod.slug}`,
        category: "marketly",
        categoryLabel: "Marketly · Claude Products",
        badge: "Product Guide",
        score: scoreTextMatch(qLower, prod.name, prod.tagline, 12),
      },
      "Marketly Resources",
    );
  }

  for (const tut of matchedTutorials) {
    addHit(
      {
        id: `tut-${tut.slug}`,
        title: tut.title,
        subtitle: tut.summary,
        href: `/learn/${tut.slug}`,
        category: "tutorials",
        categoryLabel: "Tutorials",
        badge: tut.difficulty,
        score: scoreTextMatch(qLower, tut.title, tut.summary, 6),
      },
      "Tutorials",
    );
  }

  for (const lp of matchedPaths) {
    addHit(
      {
        id: `lp-${lp.slug}`,
        title: lp.title,
        subtitle: lp.summary,
        href: "/videos/learning-paths",
        category: "paths",
        categoryLabel: "Learning Paths",
        badge: `${lp.estimatedMinutes} min`,
        score: scoreTextMatch(qLower, lp.title, lp.summary, 5),
      },
      "Learning Paths",
    );
  }

  for (const v of videos) {
    addHit(
      {
        id: `vid-${v.slug}`,
        title: v.title,
        subtitle: `${v.channelName} · ${v.whyUseful}`,
        href: `/videos/${v.slug}`,
        category: "videos",
        categoryLabel: "YouTube Videos",
        badge: v.isOfficial ? "Official" : v.difficulty,
        score: scoreTextMatch(qLower, v.title, `${v.description} ${v.channelName}`, 4),
      },
      "YouTube Videos",
    );
  }

  for (const pl of matchedPlaylists) {
    addHit(
      {
        id: `pl-${pl.slug}`,
        title: pl.title,
        subtitle: pl.description,
        href: "/videos/playlists",
        category: "playlists",
        categoryLabel: "Playlists",
        badge: `${pl.videos.length} videos`,
        score: scoreTextMatch(qLower, pl.title, pl.description),
      },
      "Playlists",
    );
  }

  for (const ch of matchedCreators) {
    addHit(
      {
        id: `ch-${ch.youtubeChannelId}`,
        title: ch.name,
        subtitle: ch.description,
        href: "/videos/creators",
        category: "creators",
        categoryLabel: "Creators",
        badge: ch.officialClassification === "official" ? "Official" : "Creator",
        score: scoreTextMatch(qLower, ch.name, ch.description),
      },
      "Creators",
    );
  }

  for (const b of matchedBuild) {
    addHit(
      {
        id: `build-${b.slug}`,
        title: b.title,
        subtitle: b.description,
        href: b.href,
        category: "build",
        categoryLabel: "Build Workflows",
        badge: "Build",
        score: scoreTextMatch(qLower, b.title, `${b.description} ${b.keywords.join(" ")}`, 10),
      },
      "Build Workflows",
    );
  }

  for (const a of matchedAutomation) {
    addHit(
      {
        id: `auto-${a.slug}`,
        title: a.title,
        subtitle: a.description,
        href: a.href,
        category: "automation",
        categoryLabel: "Automation Workflows",
        badge: "Automation",
        score: scoreTextMatch(qLower, a.title, `${a.description} ${a.keywords.join(" ")}`, 8),
      },
      "Automation Workflows",
    );
  }

  for (const c of matchedCreative) {
    addHit(
      {
        id: `creative-${c.slug}`,
        title: c.name,
        subtitle: c.tagline,
        href: `/creative-studio/${c.slug}`,
        category: "creative",
        categoryLabel: "Creative Studio",
        badge: "Creative",
        score: scoreTextMatch(
          qLower,
          c.name,
          `${c.tagline} ${c.toolKeywords.join(" ")}`,
          8,
        ),
      },
      "Creative Studio",
    );
  }

  for (const ch of communityHits) {
    addHit(ch, "Community");
  }

  // Sort hits inside each group and filter if a specific category was requested
  const GROUP_ORDER: Array<Exclude<GlobalSearchCategory, "all">> = [
    "mcp",
    "skills",
    "plugins",
    "connectors",
    "agents",
    "marketly",
    "courses",
    "tutorials",
    "paths",
    "docs",
    "videos",
    "playlists",
    "creators",
    "build",
    "automation",
    "creative",
    "community",
  ];

  const groups: GlobalSearchGroup[] = [];
  for (const key of GROUP_ORDER) {
    if (category !== "all" && category !== key) continue;
    const grp = groupMap.get(key);
    if (!grp || grp.hits.length === 0) continue;
    grp.hits.sort((a, b) => b.score - a.score);
    grp.hits = grp.hits.slice(0, category === "all" ? 5 : 20);
    groups.push(grp);
  }

  const totalCount = groups.reduce((acc, g) => acc + g.hits.length, 0);

  return {
    query: q,
    category,
    totalCount,
    groups,
    counts: {
      videos: videos.length,
      tools: toolsTotal,
      tutorials: matchedTutorials.length,
      learningPaths: matchedPaths.length,
      playlists: matchedPlaylists.length,
      creators: matchedCreators.length,
      build: matchedBuild.length,
      automation: matchedAutomation.length,
      creative: matchedCreative.length,
      community: communityHits.length,
    },
    tools,
    videos,
    tutorials: matchedTutorials,
    learningPaths: matchedPaths,
  };
}
