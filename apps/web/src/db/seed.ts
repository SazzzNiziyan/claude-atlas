import { eq, sql } from "drizzle-orm";
import { db, pgClient } from "./index";
import {
  automationBlueprints,
  categories,
  permissions,
  promptVersions,
  rolePermissions,
  roles,
  sourceDiscoveryLogs,
  sources,
  systemSettings,
  tags,
  toolCompatibility,
  toolSourceProvenance,
  toolTags,
  toolVersions,
  tools,
  tutorialsMetadata,
  userRoles,
  users,
  videoCategories,
  videoChannels,
  videoLearningPathSteps,
  videoLearningPaths,
  videoPlaylistItems,
  videoPlaylists,
  videoToolLinks,
  videoTopicLinks,
  videoTopics,
  videoTutorialLinks,
  videoVerificationHistory,
  videos,
} from "./schema";
import { hashPassword } from "../lib/password";
import { AUTOMATION_BLUEPRINTS } from "../lib/automation-blueprints";
import verifiedCatalogRaw from "./data/verified_ecosystem_catalog.json";
import verifiedVideosRaw from "./data/verified_videos_catalog.json";

interface VerifiedCatalogFile {
  harvestedAt: string;
  totalUniqueResources: number;
  duplicatesRemoved: number;
  sources: Array<{
    name: string;
    baseUrl: string;
    sourceType: "github" | "npm" | "pypi" | "registry" | "docs";
    providerKind: string;
    isOfficial: boolean;
    accessStatus: string;
    discoveredCount: number;
    importedCount: number;
    totalAvailableEstimate: number | null;
    inaccessibleSections: string[];
    lastDiscoveryStatus: string;
    lastSuccessfulSyncAt: string | null;
  }>;
  resources: Array<{
    slug: string;
    name: string;
    tool_type:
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
  }>;
}

const verifiedCatalog = verifiedCatalogRaw as VerifiedCatalogFile;

async function seed() {
  console.log("[seed] Starting idempotent seed for Claude Atlas...");

  // 1. Roles & Permissions
  const roleSeeds = [
    { slug: "member", name: "Member", description: "Authenticated learner and community participant." },
    { slug: "contributor", name: "Contributor", description: "Can submit tools, agents, and workflows." },
    { slug: "moderator", name: "Moderator", description: "Can moderate reviews, comments, and community submissions." },
    { slug: "admin", name: "Administrator", description: "Full platform governance, discovery approval, and AI observability." },
  ];

  for (const r of roleSeeds) {
    await db.insert(roles).values(r).onConflictDoNothing({ target: roles.slug });
  }

  const permSeeds = [
    { key: "tool:submit", description: "Submit new tools, agents, or workflows for review" },
    { key: "review:moderate", description: "Moderate user reviews and ratings" },
    { key: "comment:moderate", description: "Moderate reported comments" },
    { key: "discovery:trigger", description: "Trigger automated LangGraph discovery runs" },
    { key: "discovery:approve", description: "Approve or reject human-in-the-loop discovery items" },
    { key: "admin:users", description: "Manage users and role assignments" },
    { key: "admin:evals", description: "Run and inspect AI evaluations and LangSmith experiments" },
    { key: "admin:config", description: "Update system guardrails and cost settings" },
  ];

  for (const p of permSeeds) {
    await db.insert(permissions).values(p).onConflictDoNothing({ target: permissions.key });
  }

  const allRoles = await db.select().from(roles);
  const allPerms = await db.select().from(permissions);
  const roleBySlug = new Map(allRoles.map((r) => [r.slug, r.id]));
  const permByKey = new Map(allPerms.map((p) => [p.key, p.id]));

  const rolePermMatrix: Record<string, string[]> = {
    member: ["tool:submit"],
    contributor: ["tool:submit"],
    moderator: ["tool:submit", "review:moderate", "comment:moderate", "discovery:approve"],
    admin: permSeeds.map((p) => p.key),
  };

  for (const [rSlug, pKeys] of Object.entries(rolePermMatrix)) {
    const roleId = roleBySlug.get(rSlug);
    if (!roleId) continue;
    for (const pKey of pKeys) {
      const permId = permByKey.get(pKey);
      if (!permId) continue;
      await db
        .insert(rolePermissions)
        .values({ roleId, permissionId: permId })
        .onConflictDoNothing();
    }
  }

  // 2. Demo Users (development fixtures ONLY — opt-in via SEED_DEV_FIXTURES=true outside production)
  const seedDevFixtures =
    process.env.SEED_DEV_FIXTURES === "true" && process.env.NODE_ENV !== "production";
  if (seedDevFixtures) {
    if (!process.env.SEED_USER_PASSWORD && process.env.NODE_ENV === "production") {
      throw new Error(
        "SEED_USER_PASSWORD must be set when seeding with NODE_ENV=production; refusing to create demo accounts with the publicly documented development password.",
      );
    }
    const devPassword = process.env.SEED_USER_PASSWORD ?? "AtlasDev!2026";
    const userSeeds = [
      {
        name: "Elena Vance",
        username: "elena_admin",
        email: "admin@claudeatlas.local",
        headline: "Principal Systems Architect & Atlas Maintainer",
        bio: "Maintains curated MCP verification pipelines and LangGraph evaluation suites.",
        roleSlug: "admin",
      },
      {
        name: "Marcus Chen",
        username: "marcus_mod",
        email: "moderator@claudeatlas.local",
        headline: "Community Editor & Workflow Reviewer",
        bio: "Reviews community skills, n8n automations, and security permissions.",
        roleSlug: "moderator",
      },
      {
        name: "Priya Nair",
        username: "priya_builds",
        email: "contributor@claudeatlas.local",
        headline: "GenAI Engineer & Creative Technologist",
        bio: "Publishes Claude Code workflows, RAG guides, and motion graphics pipelines.",
        roleSlug: "contributor",
      },
    ];

    for (const u of userSeeds) {
      await db
        .insert(users)
        .values({
          name: u.name,
          username: u.username,
          email: u.email,
          passwordHash: hashPassword(devPassword),
          headline: u.headline,
          bio: u.bio,
          emailVerified: new Date(),
        })
        .onConflictDoNothing({ target: users.email });

      const [dbUser] = await db.select().from(users).where(eq(users.email, u.email));
      const roleId = roleBySlug.get(u.roleSlug);
      if (dbUser && roleId) {
        await db
          .insert(userRoles)
          .values({ userId: dbUser.id, roleId })
          .onConflictDoNothing();
      }
    }
  }

  const [adminUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, "admin@claudeatlas.local"));

  // 3. Categories across all 6 product modules
  const categorySeeds = [
    { slug: "mcp-servers", name: "MCP Servers", module: "discovery" as const, description: "Model Context Protocol servers exposing tools, resources, and prompts.", icon: "Plug", sortOrder: 1 },
    { slug: "claude-skills", name: "Skills", module: "discovery" as const, description: "Reusable instructional skills and domain playbooks for Claude.", icon: "Sparkles", sortOrder: 2 },
    { slug: "plugins-connectors", name: "Plugins & Connectors", module: "discovery" as const, description: "IDE, desktop, and third-party SaaS connectors.", icon: "Puzzle", sortOrder: 3 },
    { slug: "autonomous-agents", name: "Agents", module: "discovery" as const, description: "Specialized single- and multi-agent architectures.", icon: "Bot", sortOrder: 4 },
    { slug: "learning-paths", name: "Learning Paths", module: "education" as const, description: "Structured step-by-step mastery tracks.", icon: "Map", sortOrder: 5 },
    { slug: "creative-production", name: "Creative Production", module: "creative_studio" as const, description: "Motion graphics, film, audio, 3D, and visual design workflows.", icon: "Film", sortOrder: 6 },
    { slug: "genai-engineering", name: "GenAI Engineering", module: "development" as const, description: "Claude Code, RAG, MCP SDKs, and full-stack engineering.", icon: "Code2", sortOrder: 7 },
    { slug: "business-automation", name: "Business Automation", module: "automation" as const, description: "n8n pipelines, webhooks, and browser automation.", icon: "Workflow", sortOrder: 8 },
    { slug: "prompt-context-mastery", name: "Prompt & Context Mastery", module: "mastery" as const, description: "Token optimization, caching, guardrails, and cost engineering.", icon: "Gauge", sortOrder: 9 },
  ];

  for (const c of categorySeeds) {
    await db.insert(categories).values(c).onConflictDoNothing({ target: categories.slug });
  }
  const allCats = await db.select().from(categories);
  const catBySlug = new Map(allCats.map((c) => [c.slug, c.id]));

  // 4. Approved Sources (Core + 11 Verified External Ecosystem Sources)
  const sourceSeeds = [
    { name: "Model Context Protocol Registry", baseUrl: "https://modelcontextprotocol.io", sourceType: "registry" as const, isApproved: true, trustTier: 5 },
    { name: "GitHub Official Repositories", baseUrl: "https://github.com", sourceType: "github" as const, isApproved: true, trustTier: 4 },
    { name: "Anthropic Documentation", baseUrl: "https://docs.anthropic.com", sourceType: "docs" as const, isApproved: true, trustTier: 5 },
    { name: "npm Package Registry", baseUrl: "https://www.npmjs.com", sourceType: "npm" as const, isApproved: true, trustTier: 4 },
    { name: "Python Package Index", baseUrl: "https://pypi.org", sourceType: "pypi" as const, isApproved: true, trustTier: 4 },
  ];
  for (const s of sourceSeeds) {
    await db.insert(sources).values(s).onConflictDoNothing({ target: sources.baseUrl });
  }
  for (const extSrc of verifiedCatalog.sources) {
    await db
      .insert(sources)
      .values({
        name: extSrc.name,
        baseUrl: extSrc.baseUrl,
        sourceType: extSrc.sourceType,
        isApproved: true,
        isEnabled: true,
        discoveryFrequency: "weekly",
        providerKind: extSrc.providerKind,
        accessStatus: extSrc.accessStatus,
        discoveredCount: extSrc.discoveredCount,
        importedCount: extSrc.importedCount,
        totalAvailableEstimate: extSrc.totalAvailableEstimate,
        inaccessibleSections: extSrc.inaccessibleSections,
        lastDiscoveryStatus: extSrc.lastDiscoveryStatus,
        lastSuccessfulSyncAt: extSrc.lastSuccessfulSyncAt
          ? new Date(extSrc.lastSuccessfulSyncAt)
          : new Date(),
        lastFetchedAt: new Date(verifiedCatalog.harvestedAt),
        trustTier: extSrc.isOfficial ? 5 : 3,
      })
      .onConflictDoUpdate({
        target: sources.baseUrl,
        set: {
          name: extSrc.name,
          providerKind: extSrc.providerKind,
          accessStatus: extSrc.accessStatus,
          discoveredCount: extSrc.discoveredCount,
          importedCount: extSrc.importedCount,
          totalAvailableEstimate: extSrc.totalAvailableEstimate,
          inaccessibleSections: extSrc.inaccessibleSections,
          lastDiscoveryStatus: extSrc.lastDiscoveryStatus,
          lastSuccessfulSyncAt: extSrc.lastSuccessfulSyncAt
            ? new Date(extSrc.lastSuccessfulSyncAt)
            : new Date(),
          lastFetchedAt: new Date(verifiedCatalog.harvestedAt),
        },
      });
  }
  const allSources = await db.select().from(sources);
  const sourceByBaseUrl = new Map(allSources.map((s) => [s.baseUrl, s.id]));
  const mcpSourceId = allSources.find((s) => s.baseUrl.includes("modelcontextprotocol"))?.id ?? null;
  const ghSourceId = allSources.find((s) => s.baseUrl.includes("github.com"))?.id ?? null;

  for (const extSrc of verifiedCatalog.sources) {
    const srcId = sourceByBaseUrl.get(extSrc.baseUrl);
    if (!srcId) continue;
    const existingLogs = await db
      .select({ id: sourceDiscoveryLogs.id })
      .from(sourceDiscoveryLogs)
      .where(eq(sourceDiscoveryLogs.sourceId, srcId))
      .limit(1);
    if (existingLogs.length === 0) {
      await db.insert(sourceDiscoveryLogs).values({
        sourceId: srcId,
        triggeredById: adminUser?.id ?? null,
        status: extSrc.accessStatus,
        discoveredCount: extSrc.discoveredCount,
        importedCount: extSrc.importedCount,
        duplicateCount: 0,
        inaccessibleSections: extSrc.inaccessibleSections,
        completedAt: new Date(verifiedCatalog.harvestedAt),
      });
    }
  }

  // 5. Tags
  const tagSeeds = [
    { slug: "mcp", name: "MCP" },
    { slug: "claude-code", name: "Claude Code" },
    { slug: "rag", name: "RAG" },
    { slug: "postgresql", name: "PostgreSQL" },
    { slug: "n8n", name: "n8n" },
    { slug: "creative-ai", name: "Creative AI" },
    { slug: "security", name: "Security" },
    { slug: "langgraph", name: "LangGraph" },
    { slug: "browser", name: "Browser" },
    { slug: "typescript", name: "TypeScript" },
  ];
  for (const t of tagSeeds) {
    await db.insert(tags).values(t).onConflictDoNothing({ target: tags.slug });
  }
  const allTags = await db.select().from(tags);
  const tagBySlug = new Map(allTags.map((t) => [t.slug, t.id]));

  // 6. Tools (Skills, Plugins, MCP, Connectors, Agents, Workflows)
  const toolSeeds = [
    {
      slug: "postgres-mcp-inspector",
      name: "PostgreSQL Read-Only MCP Server",
      toolType: "mcp" as const,
      tagline: "Inspect schemas, explain query plans, and run bounded read-only SQL via MCP.",
      description: "A hardened Model Context Protocol server enabling Claude Desktop and Claude Code to inspect normalized PostgreSQL schemas, analyze pgvector HNSW indexes, and execute read-only analytical queries with row limits and query-plan validation.",
      categorySlug: "mcp-servers",
      sourceId: mcpSourceId,
      officialUrl: "https://modelcontextprotocol.io/examples",
      repoUrl: "https://github.com/modelcontextprotocol/servers",
      docsUrl: "https://modelcontextprotocol.io/docs",
      pricingModel: "open_source" as const,
      isFeatured: true,
      installCommand: "npx -y @modelcontextprotocol/server-postgres postgresql://localhost:5432/claude_atlas",
      configSnippet: { mcpServers: { postgres: { command: "npx", args: ["-y", "@modelcontextprotocol/server-postgres"] } } },
      evidenceSummary: "Verified against official MCP specification and read-only transaction guardrails.",
      version: "1.4.2",
      surfaces: ["claude_desktop", "claude_code", "mcp_client"] as const,
      tags: ["mcp", "postgresql", "security"],
    },
    {
      slug: "claude-code-architect-skill",
      name: "Claude Code Principal Architect Skill",
      toolType: "skill" as const,
      tagline: "Structured repository auditing, ADR drafting, and test-driven refactor instructions.",
      description: "An instructional SKILL.md bundle for Claude Code that enforces codebase discovery before editing, dependency-ordered migration planning, and mandatory regression verification.",
      categorySlug: "claude-skills",
      sourceId: ghSourceId,
      officialUrl: "https://docs.anthropic.com/en/docs/claude-code",
      repoUrl: "https://github.com/anthropics/claude-code",
      docsUrl: "https://docs.anthropic.com/en/docs/claude-code",
      pricingModel: "free" as const,
      isFeatured: true,
      installCommand: "mkdir -p ~/.claude/skills/architect && curl -fsSL https://claudeatlas.local/skills/architect/SKILL.md -o ~/.claude/skills/architect/SKILL.md",
      configSnippet: { skill: "claude-code-architect", permissions: ["read", "edit", "test"] },
      evidenceSummary: "Validated across multi-file TypeScript and Python repositories.",
      version: "2.1.0",
      surfaces: ["claude_code", "claude_desktop"] as const,
      tags: ["claude-code", "typescript"],
    },
    {
      slug: "context-hygiene-plugin",
      name: "Context Budget & Prompt Cache Plugin",
      toolType: "plugin" as const,
      tagline: "Track prompt cache hit rates, token ceilings, and context pruning thresholds live.",
      description: "Developer plugin that surfaces real-time token budgets, Anthropic prompt caching breakpoints, and redundant file-read alerts inside coding sessions.",
      categorySlug: "plugins-connectors",
      sourceId: ghSourceId,
      officialUrl: "https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching",
      repoUrl: "https://github.com/claude-atlas/context-hygiene-plugin",
      docsUrl: "https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching",
      pricingModel: "open_source" as const,
      isFeatured: true,
      installCommand: "pnpm add -D @claude-atlas/context-hygiene-plugin",
      configSnippet: { cacheBreakpointMinTokens: 1024, maxContextRatio: 0.75 },
      evidenceSummary: "Measured against Anthropic prompt caching minimum token requirements.",
      version: "1.1.0",
      surfaces: ["claude_code", "api"] as const,
      tags: ["claude-code", "security"],
    },
    {
      slug: "n8n-claude-triage-connector",
      name: "n8n Webhook & Claude Triage Connector",
      toolType: "connector" as const,
      tagline: "Route inbound support and GitHub webhooks through deterministic Claude classification.",
      description: "Production connector linking n8n webhook triggers with structured JSON Claude responses, retry backoff, and Slack/Linear escalation.",
      categorySlug: "business-automation",
      sourceId: ghSourceId,
      officialUrl: "https://n8n.io/integrations/",
      repoUrl: "https://github.com/claude-atlas/n8n-claude-connector",
      docsUrl: "https://docs.n8n.io/",
      pricingModel: "open_source" as const,
      isFeatured: true,
      installCommand: "npm install n8n-nodes-claude-atlas",
      configSnippet: { webhookMethod: "POST", responseFormat: "json_schema", maxRetries: 3 },
      evidenceSummary: "Verified webhook HMAC signature verification and structured output parsing.",
      version: "1.3.0",
      surfaces: ["n8n", "api"] as const,
      tags: ["n8n", "security"],
    },
    {
      slug: "langgraph-rag-verifier-agent",
      name: "Grounded Citation Verification Agent",
      toolType: "agent" as const,
      tagline: "Multi-step LangGraph agent that audits RAG answers against retrieved source chunks.",
      description: "A stateful LangGraph agent implementing hybrid pgvector + BM25 retrieval, cross-encoder style reranking, and deterministic citation validation before emitting responses.",
      categorySlug: "autonomous-agents",
      sourceId: ghSourceId,
      officialUrl: "https://langchain-ai.github.io/langgraph/",
      repoUrl: "https://github.com/claude-atlas/rag-verifier-agent",
      docsUrl: "https://langchain-ai.github.io/langgraph/",
      pricingModel: "open_source" as const,
      isFeatured: true,
      installCommand: "pip install claude-atlas-rag-verifier",
      configSnippet: { graph: "rag_verifier", checkpoint: "postgres", minCitations: 1 },
      evidenceSummary: "Evaluated with LangSmith citation correctness and retrieval relevance datasets.",
      version: "1.0.4",
      surfaces: ["api", "mcp_client"] as const,
      tags: ["rag", "langgraph", "postgresql"],
    },
    {
      slug: "remotion-storyboard-workflow",
      name: "Claude Storyboard to Motion Graphics Pipeline",
      toolType: "workflow" as const,
      tagline: "Convert creative briefs into shot lists, React Remotion scenes, and audio cues.",
      description: "End-to-end Creative Studio automation generating structured scene timelines, typography tokens, and camera-motion keyframes for short-form reels and film pre-visualization.",
      categorySlug: "creative-production",
      sourceId: ghSourceId,
      officialUrl: "https://www.remotion.dev/",
      repoUrl: "https://github.com/claude-atlas/remotion-storyboard-workflow",
      docsUrl: "https://www.remotion.dev/docs/",
      pricingModel: "free" as const,
      isFeatured: false,
      installCommand: "npx create-video@latest --template claude-atlas-storyboard",
      configSnippet: { fps: 30, aspectRatios: ["16:9", "9:16"], exportFormat: "mp4" },
      evidenceSummary: "Tested across 1080p vertical reel and 16:9 explainer templates.",
      version: "1.2.0",
      surfaces: ["claude_web", "claude_code"] as const,
      tags: ["creative-ai", "typescript"],
    },
    {
      slug: "playwright-browser-qa-workflow",
      name: "Autonomous Browser QA & E2E Workflow",
      toolType: "workflow" as const,
      tagline: "Combine Claude Code test authoring with headless Playwright regression verification.",
      description: "Structured browser automation workflow that captures accessibility trees, validates responsive viewports, and flags layout regressions in CI.",
      categorySlug: "business-automation",
      sourceId: ghSourceId,
      officialUrl: "https://playwright.dev/",
      repoUrl: "https://github.com/microsoft/playwright-mcp",
      docsUrl: "https://playwright.dev/docs/intro",
      pricingModel: "open_source" as const,
      isFeatured: false,
      installCommand: "npx @playwright/mcp@latest",
      configSnippet: { headless: true, viewport: { width: 1440, height: 900 } },
      evidenceSummary: "Verified in headless Chromium CI pipelines.",
      version: "1.5.1",
      surfaces: ["claude_code", "mcp_client"] as const,
      tags: ["browser", "mcp", "typescript"],
    },
  ];

  if (seedDevFixtures) {
    for (const item of toolSeeds) {
      const categoryId = catBySlug.get(item.categorySlug);
      if (!categoryId) continue;

      await db
        .insert(tools)
        .values({
          slug: item.slug,
          name: item.name,
          toolType: item.toolType,
          tagline: item.tagline,
          description: item.description,
          categoryId,
          sourceId: item.sourceId,
          authorId: adminUser?.id ?? null,
          officialUrl: item.officialUrl,
          repoUrl: item.repoUrl,
          docsUrl: item.docsUrl,
          pricingModel: item.pricingModel,
          verificationStatus: "verified",
          publicationStatus: "published",
          isFeatured: item.isFeatured,
          installCommand: item.installCommand,
          configSnippet: item.configSnippet,
          evidenceSummary: item.evidenceSummary,
          verifiedAt: new Date(),
        })
        .onConflictDoNothing({ target: tools.slug });

      const [dbTool] = await db.select().from(tools).where(eq(tools.slug, item.slug));
      if (!dbTool) continue;

      await db
        .insert(toolVersions)
        .values({
          toolId: dbTool.id,
          version: item.version,
          changelog: `Initial verified release ${item.version} indexed by Claude Atlas.`,
          minClaudeVersion: "Claude 3.7+",
          isLatest: true,
        })
        .onConflictDoNothing();

      for (const surface of item.surfaces) {
        await db
          .insert(toolCompatibility)
          .values({
            toolId: dbTool.id,
            surface,
            status: "supported",
            notes: `Tested on ${surface.replace("_", " ")}.`,
          })
          .onConflictDoNothing();
      }

      for (const tSlug of item.tags) {
        const tagId = tagBySlug.get(tSlug);
        if (tagId) {
          await db
            .insert(toolTags)
            .values({ toolId: dbTool.id, tagId })
            .onConflictDoNothing();
        }
      }
    }
  }

  // 6b. Verified External Ecosystem Catalogue (1,249 deduplicated resources across 13 real official & community sources)
  const validSurfaces = new Set([
    "claude_desktop",
    "claude_code",
    "claude_web",
    "api",
    "mcp_client",
    "n8n",
  ]);
  for (const extRaw of verifiedCatalog.resources) {
    const ext = extRaw as typeof extRaw & {
      website_url?: string | null;
      license_spdx?: string | null;
      origin_kind?:
        | "official_anthropic"
        | "third_party"
        | "community"
        | "open_source"
        | "educational"
        | "user_submitted"
        | null;
    };
    const categoryId = catBySlug.get(ext.category_slug) ?? catBySlug.get("plugins-connectors");
    if (!categoryId) continue;
    const srcId = sourceByBaseUrl.get(ext.source_base_url) ?? null;

    await db
      .insert(tools)
      .values({
        slug: ext.slug,
        externalId: ext.external_id,
        name: ext.name,
        toolType: ext.tool_type,
        tagline: ext.tagline,
        description: ext.description,
        categoryId,
        sourceId: srcId,
        authorId: adminUser?.id ?? null,
        websiteUrl: ext.website_url ?? null,
        officialUrl: ext.official_url,
        repoUrl: ext.repo_url,
        docsUrl: ext.docs_url,
        pricingModel: ext.pricing_model,
        verificationStatus: "verified",
        publicationStatus: "published",
        isFeatured:
          ext.is_official &&
          (ext.popularity_score >= 20 || ext.tool_type === "course" || ext.tool_type === "plugin"),
        isOfficial: ext.is_official,
        originKind: ext.origin_kind ?? (ext.is_official ? "official_anthropic" : "community"),
        licenseSpdx: ext.license_spdx ?? null,
        difficulty: ext.difficulty,
        prerequisites: ext.prerequisites,
        permissionsNotes: ext.permissions_notes,
        examples: ext.examples,
        popularityScore: ext.popularity_score,
        availabilityStatus: "available",
        installCommand: ext.install_command,
        evidenceSummary: `Harvested from ${ext.source_name} with robots.txt compliance on ${verifiedCatalog.harvestedAt.slice(0, 10)}.`,
        discoveredAt: new Date(verifiedCatalog.harvestedAt),
        verifiedAt: new Date(verifiedCatalog.harvestedAt),
      })
      .onConflictDoUpdate({
        target: tools.slug,
        set: {
          websiteUrl: ext.website_url ? ext.website_url : sql`${tools.websiteUrl}`,
          repoUrl: ext.repo_url ? ext.repo_url : sql`${tools.repoUrl}`,
          docsUrl: ext.docs_url ? ext.docs_url : sql`${tools.docsUrl}`,
          licenseSpdx: ext.license_spdx ?? null,
          originKind: ext.origin_kind ?? (ext.is_official ? "official_anthropic" : "community"),
          popularityScore: ext.popularity_score,
          verifiedAt: new Date(verifiedCatalog.harvestedAt),
        },
      });

    const [dbExt] = await db.select({ id: tools.id }).from(tools).where(eq(tools.slug, ext.slug));
    if (!dbExt) continue;

    if (srcId) {
      await db
        .insert(toolSourceProvenance)
        .values({
          toolId: dbExt.id,
          sourceId: srcId,
          externalUrl: ext.official_url,
          externalId: ext.external_id,
          lastVerifiedAt: new Date(verifiedCatalog.harvestedAt),
        })
        .onConflictDoNothing();
    }

    for (const surface of ext.surfaces) {
      if (!validSurfaces.has(surface)) continue;
      await db
        .insert(toolCompatibility)
        .values({
          toolId: dbExt.id,
          surface: surface as "claude_desktop" | "claude_code" | "claude_web" | "api" | "mcp_client" | "n8n",
          status: "supported",
          notes: `Indexed from ${ext.source_name}.`,
        })
        .onConflictDoNothing();
    }

    for (const rawTag of ext.tags.slice(0, 6)) {
      const normalized = rawTag.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
      if (!normalized) continue;
      let tId = tagBySlug.get(normalized);
      if (!tId) {
        await db.insert(tags).values({ slug: normalized, name: rawTag }).onConflictDoNothing({ target: tags.slug });
        const [newTag] = await db.select({ id: tags.id }).from(tags).where(eq(tags.slug, normalized));
        if (newTag) {
          tId = newTag.id;
          tagBySlug.set(normalized, newTag.id);
        }
      }
      if (tId) {
        await db.insert(toolTags).values({ toolId: dbExt.id, tagId: tId }).onConflictDoNothing();
      }
    }
  }

  // 7. Tutorials Metadata (Sanity holds the editorial body)
  const tutorialSeeds = [
    {
      slug: "mcp-from-first-principles",
      sanityDocumentId: "sanity-doc-mcp-first-principles",
      contentType: "course" as const,
      module: "development" as const,
      categorySlug: "genai-engineering",
      title: "Model Context Protocol from First Principles",
      summary: "Design read-only tools, resources, and schema-validated transports using the official MCP SDK.",
      difficulty: "intermediate" as const,
      estimatedMinutes: 45,
      isFeatured: true,
    },
    {
      slug: "context-engineering-and-prompt-caching",
      sanityDocumentId: "sanity-doc-context-engineering",
      contentType: "guide" as const,
      module: "mastery" as const,
      categorySlug: "prompt-context-mastery",
      title: "Context Engineering, Prompt Caching & Token Budgets",
      summary: "Cut inference spend and latency by ordering static prefixes, pruning tool schemas, and measuring cache hits.",
      difficulty: "advanced" as const,
      estimatedMinutes: 35,
      isFeatured: true,
    },
    {
      slug: "claude-code-production-workflows",
      sanityDocumentId: "sanity-doc-claude-code-workflows",
      contentType: "learning_path" as const,
      module: "education" as const,
      categorySlug: "learning-paths",
      title: "Zero to Production with Claude Code",
      summary: "Structured project-based path covering CLAUDE.md conventions, custom skills, test loops, and PR reviews.",
      difficulty: "beginner" as const,
      estimatedMinutes: 90,
      isFeatured: true,
    },
    {
      slug: "motion-graphics-and-film-previs-with-claude",
      sanityDocumentId: "sanity-doc-creative-motion-graphics",
      contentType: "creative_workflow" as const,
      module: "creative_studio" as const,
      categorySlug: "creative-production",
      title: "Motion Graphics, Reels & Film Pre-Visualization",
      summary: "Script pacing, color-grade LUT specs, 3D camera blocking, audio stems, and Remotion scene generation.",
      difficulty: "intermediate" as const,
      estimatedMinutes: 40,
      isFeatured: true,
    },
    {
      slug: "n8n-multi-agent-business-automation",
      sanityDocumentId: "sanity-doc-n8n-automation",
      contentType: "tutorial" as const,
      module: "automation" as const,
      categorySlug: "business-automation",
      title: "Reliable n8n Webhooks & Multi-Agent Business Workflows",
      summary: "Build idempotent webhook pipelines with HMAC verification, Claude structured outputs, and human escalation.",
      difficulty: "intermediate" as const,
      estimatedMinutes: 30,
      isFeatured: false,
    },
    {
      slug: "hybrid-rag-with-pgvector-and-langgraph",
      sanityDocumentId: "sanity-doc-hybrid-rag-langgraph",
      contentType: "article" as const,
      module: "development" as const,
      categorySlug: "genai-engineering",
      title: "Hybrid RAG with pgvector, RRF Reranking & Citation Validation",
      summary: "Combine dense vector similarity and PostgreSQL tsvector full-text search with LangGraph grounding gates.",
      difficulty: "advanced" as const,
      estimatedMinutes: 50,
      isFeatured: true,
    },
  ];

  for (const tut of tutorialSeeds) {
    await db
      .insert(tutorialsMetadata)
      .values({
        slug: tut.slug,
        sanityDocumentId: tut.sanityDocumentId,
        contentType: tut.contentType,
        module: tut.module,
        categoryId: catBySlug.get(tut.categorySlug) ?? null,
        title: tut.title,
        summary: tut.summary,
        difficulty: tut.difficulty,
        estimatedMinutes: tut.estimatedMinutes,
        isFeatured: tut.isFeatured,
        publishedAt: new Date(),
      })
      .onConflictDoNothing({ target: tutorialsMetadata.slug });
  }

  // 8. Prompt Versions & System Settings
  const promptSeeds = [
    {
      promptKey: "rag_assistant",
      version: 1,
      systemPrompt:
        "You are the Claude Atlas Knowledge Assistant. Answer strictly from retrieved, approved context chunks and cite every factual claim using [source_id] markers. Never invent capabilities or fabricate URLs.",
      modelTier: "balanced",
      temperature: "0.20",
      maxTokens: 1536,
      isActive: true,
      createdById: adminUser?.id ?? null,
    },
    {
      promptKey: "discovery_classifier",
      version: 1,
      systemPrompt:
        "Classify candidate Claude ecosystem artifacts into skill, plugin, mcp, connector, agent, or workflow based strictly on verified repository metadata.",
      modelTier: "fast",
      temperature: "0.10",
      maxTokens: 768,
      isActive: true,
      createdById: adminUser?.id ?? null,
    },
  ];
  for (const pv of promptSeeds) {
    await db.insert(promptVersions).values(pv).onConflictDoNothing();
  }

  const settingSeeds = [
    {
      key: "ai_budget_controls",
      value: { dailyBudgetUsd: 25.0, maxContextTokens: 12000, maxOutputTokens: 2048, semanticCacheTtlSeconds: 3600 },
      description: "Global daily spend ceiling and context/output token limits.",
      updatedById: adminUser?.id ?? null,
    },
    {
      key: "discovery_policy",
      value: { requireHumanApproval: true, allowedDomains: ["github.com", "modelcontextprotocol.io", "docs.anthropic.com", "www.npmjs.com", "pypi.org"] },
      description: "Automated discovery source allowlist and mandatory human approval gate.",
      updatedById: adminUser?.id ?? null,
    },
  ];
  for (const s of settingSeeds) {
    await db.insert(systemSettings).values(s).onConflictDoNothing({ target: systemSettings.key });
  }

  // 9. YouTube Research & Video Learning Hub (Verified Real Videos via YouTube oEmbed & Atom Feeds)
  const channelSeeds = [
    {
      youtubeChannelId: "UCrDwWp7EBBv4NwvScIpBDOA",
      handle: "@anthropic-ai",
      name: "Anthropic",
      channelUrl: "https://www.youtube.com/@anthropic-ai",
      description: "Official Anthropic channel covering Claude models, Claude Code, safety research, and developer masterclasses.",
      officialClassification: "official" as const,
      topicsCovered: ["Claude Code", "Claude Fundamentals", "Reasoning", "AI Safety"],
    },
    {
      youtubeChannelId: "UC_ai_engineer_verified",
      handle: "@aiengineer",
      name: "AI Engineer",
      channelUrl: "https://www.youtube.com/@aiengineer",
      description: "Engineering talks and full technical workshops on Model Context Protocol, agents, and AI systems.",
      officialClassification: "community" as const,
      topicsCovered: ["MCP Development", "AI Agents", "Claude API"],
    },
    {
      youtubeChannelId: "UCC-lyoTfSrcJzA1ab3APAgw",
      handle: "@LangChain",
      name: "LangChain",
      channelUrl: "https://www.youtube.com/@LangChain",
      description: "Official LangChain & LangGraph channel covering stateful agent architectures, RAG memory, LangSmith evals, and HITL.",
      officialClassification: "official" as const,
      topicsCovered: ["LangGraph", "RAG", "Agent Evaluation", "Context Engineering"],
    },
    {
      youtubeChannelId: "UCiHVTkJtWSdc9N3h0nUGWLg",
      handle: "@n8n-io",
      name: "n8n",
      channelUrl: "https://www.youtube.com/@n8n-io",
      description: "Official n8n automation channel covering AI agent courses, MCP skills, tools, webhooks, and workflow debugging.",
      officialClassification: "official" as const,
      topicsCovered: ["n8n", "Workflow Automation", "MCP Skills", "AI Agents"],
    },
  ];

  for (const ch of channelSeeds) {
    await db
      .insert(videoChannels)
      .values({ ...ch, lastVerifiedAt: new Date() })
      .onConflictDoNothing({ target: videoChannels.youtubeChannelId });
  }
  const allChannels = await db.select().from(videoChannels);
  void allChannels;

  const vCatSeeds = [
    { slug: "claude-ecosystem", name: "Claude Ecosystem", domain: "claude_ecosystem" as const, description: "Claude fundamentals, Claude Code, Skills, plugins, API, and agents.", sortOrder: 1 },
    { slug: "ai-development", name: "AI Development", domain: "ai_development" as const, description: "Context engineering, RAG, LangGraph, MCP, A2A, evals, and guardrails.", sortOrder: 2 },
    { slug: "automation-workflows", name: "Automation", domain: "automation" as const, description: "n8n, webhooks, browser automation, and multi-agent business workflows.", sortOrder: 3 },
    { slug: "creative-applications", name: "Creative Applications", domain: "creative_applications" as const, description: "AI filmmaking, motion graphics, video/audio generation, and design.", sortOrder: 4 },
    { slug: "software-engineering", name: "Software Engineering", domain: "software_engineering" as const, description: "Full-stack, backend, frontend, DevOps, system design, and security.", sortOrder: 5 },
  ];
  for (const vc of vCatSeeds) {
    await db.insert(videoCategories).values(vc).onConflictDoNothing({ target: videoCategories.slug });
  }
  const allVCats = await db.select().from(videoCategories);
  const vCatBySlug = new Map(allVCats.map((c) => [c.slug, c.id]));

  const vTopicSeeds = [
    { slug: "claude-code", name: "Claude Code", cat: "claude-ecosystem" },
    { slug: "claude-fundamentals", name: "Claude Fundamentals", cat: "claude-ecosystem" },
    { slug: "claude-skills", name: "Claude Skills", cat: "claude-ecosystem" },
    { slug: "mcp-development", name: "MCP Development", cat: "ai-development" },
    { slug: "langgraph", name: "LangGraph", cat: "ai-development" },
    { slug: "rag-and-memory", name: "RAG & Context Memory", cat: "ai-development" },
    { slug: "agent-evaluation", name: "Agent Evaluation", cat: "ai-development" },
    { slug: "context-engineering", name: "Context Engineering", cat: "ai-development" },
    { slug: "n8n", name: "n8n Workflows", cat: "automation-workflows" },
    { slug: "multi-agent-workflows", name: "Multi-Agent Workflows", cat: "automation-workflows" },
    { slug: "motion-graphics", name: "Motion Graphics & Creative", cat: "creative-applications" },
    { slug: "system-design", name: "System Design & DevOps", cat: "software-engineering" },
  ];
  for (const vt of vTopicSeeds) {
    const categoryId = vCatBySlug.get(vt.cat);
    if (!categoryId) continue;
    await db
      .insert(videoTopics)
      .values({ slug: vt.slug, name: vt.name, categoryId })
      .onConflictDoNothing({ target: videoTopics.slug });
  }
  const allTopics = await db.select().from(videoTopics);
  const topicBySlug = new Map(allTopics.map((t) => [t.slug, t.id]));

  const videoSeeds = [
    {
      youtubeVideoId: "6eBSHbLKuN0",
      slug: "mastering-claude-code-in-30-minutes",
      title: "Mastering Claude Code in 30 minutes",
      channelHandle: "@anthropic-ai",
      catSlug: "claude-ecosystem",
      difficulty: "beginner" as const,
      durationSeconds: 1800,
      durationLabel: "30:00",
      publishedAt: new Date("2025-05-22T00:00:00Z"),
      isFeatured: true,
      isOfficial: true,
      popularityScore: 98,
      description: "Official Anthropic walkthrough by Boris Cherny covering Claude Code terminal setup, CLAUDE.md memory, agentic explore-plan-code loops, slash commands, and MCP integration.",
      whyUseful: "Establishes canonical Claude Code habits directly from its creator—how to pair verification loops with CLAUDE.md context.",
      prerequisites: ["Basic terminal familiarity", "Git repository basics"],
      topics: ["claude-code", "claude-fundamentals", "system-design"],
      tutorialSlug: "claude-code-production-workflows",
      toolSlug: "claude-code-architect-skill",
    },
    {
      youtubeVideoId: "kQmXtrmQ5Zg",
      slug: "building-agents-with-model-context-protocol",
      title: "Building Agents with Model Context Protocol - Full Workshop",
      channelHandle: "@aiengineer",
      catSlug: "ai-development",
      difficulty: "intermediate" as const,
      durationSeconds: 3900,
      durationLabel: "1:05:00",
      publishedAt: new Date("2025-03-01T00:00:00Z"),
      isFeatured: true,
      isOfficial: false,
      popularityScore: 95,
      description: "Full technical workshop with Mahesh Murag of Anthropic covering MCP clients, servers, tool schemas, resources, prompts, and agentic interoperability.",
      whyUseful: "Bridges conceptual MCP architecture with real server/client tool design and agentic sampling.",
      prerequisites: ["Python or TypeScript fundamentals", "Basic LLM API experience"],
      topics: ["mcp-development", "claude-fundamentals"],
      tutorialSlug: "mcp-from-first-principles",
      toolSlug: "postgres-mcp-inspector",
    },
    {
      youtubeVideoId: "rKV5JcALQoQ",
      slug: "the-different-levels-of-how-claude-thinks",
      title: "The different levels of how Claude thinks",
      channelHandle: "@anthropic-ai",
      catSlug: "claude-ecosystem",
      difficulty: "beginner" as const,
      durationLabel: "12:00",
      publishedAt: new Date("2026-07-06T00:00:00Z"),
      isFeatured: false,
      isOfficial: true,
      popularityScore: 86,
      description: "Anthropic conceptual overview explaining how Claude scales reasoning effort and extended thinking across simple versus complex tasks.",
      whyUseful: "Helps engineers match reasoning depth and model selection to task complexity and cost constraints.",
      prerequisites: ["None"],
      topics: ["claude-fundamentals", "context-engineering"],
      tutorialSlug: "context-engineering-and-prompt-caching",
      toolSlug: "context-hygiene-plugin",
    },
    {
      youtubeVideoId: "O9zBMb9QWlw",
      slug: "why-agents-get-worse-over-time-subagents",
      title: "Why Agents Get Worse Over Time and How Subagents Fix It",
      channelHandle: "@LangChain",
      catSlug: "ai-development",
      difficulty: "advanced" as const,
      publishedAt: new Date("2026-12-11T00:00:00Z"),
      isFeatured: true,
      isOfficial: true,
      popularityScore: 93,
      description: "Deep technical analysis of long-horizon context degradation in single-loop agents and how isolated subagent contexts restore accuracy.",
      whyUseful: "Explains context isolation patterns used in LangGraph multi-agent orchestration and Claude Atlas.",
      prerequisites: ["Experience with LLM tool-calling loops"],
      topics: ["langgraph", "context-engineering", "multi-agent-workflows"],
      tutorialSlug: "hybrid-rag-with-pgvector-and-langgraph",
      toolSlug: "langgraph-rag-verifier-agent",
    },
    {
      youtubeVideoId: "_ruf0tHfOMo",
      slug: "context-retrieval-memory-for-agents-langchain-academy",
      title: "Context Retrieval: Memory for Agents | LangChain Academy",
      channelHandle: "@LangChain",
      catSlug: "ai-development",
      difficulty: "intermediate" as const,
      publishedAt: new Date("2026-12-03T00:00:00Z"),
      isFeatured: true,
      isOfficial: true,
      popularityScore: 89,
      description: "Structured lesson from LangChain Academy on indexing, semantic/hybrid retrieval, and scoped memory for stateful AI agents.",
      whyUseful: "Connects RAG retrieval architecture directly to stateful agent memory without overflowing context windows.",
      prerequisites: ["Python basics", "Introductory RAG concepts"],
      topics: ["rag-and-memory", "context-engineering", "langgraph"],
      tutorialSlug: "hybrid-rag-with-pgvector-and-langgraph",
      toolSlug: "langgraph-rag-verifier-agent",
    },
    {
      youtubeVideoId: "ft1asCiFVGM",
      slug: "can-you-really-trust-an-llm-judge-agent-evals",
      title: "Can You Really Trust an LLM Judge? Agent Eval Questions, Answered",
      channelHandle: "@LangChain",
      catSlug: "ai-development",
      difficulty: "advanced" as const,
      publishedAt: new Date("2026-12-08T00:00:00Z"),
      isFeatured: false,
      isOfficial: true,
      popularityScore: 85,
      description: "Covers pitfalls of LLM-as-a-judge evaluations, calibration against deterministic metrics, and reliable agent eval datasets.",
      whyUseful: "Directly informs how to design non-fabricated, reproducible retrieval and guardrail evaluation pipelines.",
      prerequisites: ["Familiarity with LangSmith or eval metrics"],
      topics: ["agent-evaluation", "langgraph"],
      tutorialSlug: "hybrid-rag-with-pgvector-and-langgraph",
      toolSlug: "langgraph-rag-verifier-agent",
    },
    {
      youtubeVideoId: "vajWLt7JWyc",
      slug: "langchain-academy-improving-agents-with-evals",
      title: "LangChain Academy New Course: Improving Agents with Evals",
      channelHandle: "@LangChain",
      catSlug: "ai-development",
      difficulty: "intermediate" as const,
      publishedAt: new Date("2026-12-03T00:00:00Z"),
      isFeatured: false,
      isOfficial: true,
      popularityScore: 82,
      description: "Course overview introducing iterative dataset curation, trace-driven failure analysis, and regression evals.",
      whyUseful: "Provides a repeatable workflow for turning production LangSmith traces into evaluation benchmarks.",
      prerequisites: ["Basic agent development"],
      topics: ["agent-evaluation", "langgraph"],
      tutorialSlug: "hybrid-rag-with-pgvector-and-langgraph",
      toolSlug: "langgraph-rag-verifier-agent",
    },
    {
      youtubeVideoId: "EoBi4486d24",
      slug: "update-agent-harness-from-traces-human-in-the-loop",
      title: "How to update an agent harness from traces, with a human in the loop",
      channelHandle: "@LangChain",
      catSlug: "software-engineering",
      difficulty: "advanced" as const,
      publishedAt: new Date("2026-12-01T00:00:00Z"),
      isFeatured: false,
      isOfficial: true,
      popularityScore: 84,
      description: "Walks through inspecting agent traces, adding deterministic guardrails, and gating side-effectful steps behind human approval.",
      whyUseful: "Demonstrates real-world HITL checkpointing patterns matching Claude Atlas's Discovery ReviewCoordinator.",
      prerequisites: ["LangGraph or stateful workflow experience"],
      topics: ["langgraph", "system-design", "agent-evaluation"],
      tutorialSlug: "hybrid-rag-with-pgvector-and-langgraph",
      toolSlug: "langgraph-rag-verifier-agent",
    },
    {
      youtubeVideoId: "QE9i-wcDRQc",
      slug: "one-skill-file-for-every-ai-agent-via-mcp",
      title: "One skill file for every AI agent, via MCP",
      channelHandle: "@n8n-io",
      catSlug: "automation-workflows",
      difficulty: "intermediate" as const,
      publishedAt: new Date("2026-12-07T00:00:00Z"),
      isFeatured: true,
      isOfficial: true,
      popularityScore: 91,
      description: "Shows how reusable SKILL.md instruction bundles combine with MCP servers across Claude, n8n, and agentic workflows.",
      whyUseful: "Connects Claude Skills portability with MCP tool discovery inside practical automation pipelines.",
      prerequisites: ["Basic understanding of MCP or n8n"],
      topics: ["claude-skills", "mcp-development", "n8n"],
      tutorialSlug: "n8n-multi-agent-business-automation",
      toolSlug: "n8n-claude-triage-connector",
    },
    {
      youtubeVideoId: "dHIc9HNqwzQ",
      slug: "teach-your-agent-skills-n8n-course-6",
      title: "Teach Your Agent Skills (n8n Agents Course 6/7)",
      channelHandle: "@n8n-io",
      catSlug: "automation-workflows",
      difficulty: "beginner" as const,
      publishedAt: new Date("2026-12-07T00:00:00Z"),
      isFeatured: false,
      isOfficial: true,
      popularityScore: 83,
      description: "Lesson 6 of the official n8n Agents Course covering modular agent skills, structured prompts, and reusable task playbooks.",
      whyUseful: "Beginner-friendly walkthrough of separating core orchestration from modular domain skills.",
      prerequisites: ["Basic n8n canvas familiarity"],
      topics: ["n8n", "claude-skills"],
      tutorialSlug: "n8n-multi-agent-business-automation",
      toolSlug: "n8n-claude-triage-connector",
    },
    {
      youtubeVideoId: "1OkRZXH7ZAs",
      slug: "give-your-agent-tools-n8n-course-5",
      title: "Give Your Agent Tools (n8n Agents Course 5/7)",
      channelHandle: "@n8n-io",
      catSlug: "automation-workflows",
      difficulty: "beginner" as const,
      publishedAt: new Date("2026-12-04T00:00:00Z"),
      isFeatured: false,
      isOfficial: true,
      popularityScore: 81,
      description: "Lesson 5 of the n8n Agents Course demonstrating safe tool wiring, API schemas, and deterministic parameter validation.",
      whyUseful: "Teaches safe tool binding and input validation before exposing APIs or webhooks to LLM agents.",
      prerequisites: ["None"],
      topics: ["n8n", "multi-agent-workflows"],
      tutorialSlug: "n8n-multi-agent-business-automation",
      toolSlug: "n8n-claude-triage-connector",
    },
    {
      youtubeVideoId: "JudTCGEvY8g",
      slug: "debug-your-agent-n8n-course-7",
      title: "Debug Your Agent (n8n Agents Course 7/7)",
      channelHandle: "@n8n-io",
      catSlug: "automation-workflows",
      difficulty: "intermediate" as const,
      publishedAt: new Date("2026-12-09T00:00:00Z"),
      isFeatured: false,
      isOfficial: true,
      popularityScore: 80,
      description: "Final lesson of the n8n Agents Course focused on execution logs, failure recovery, webhook retries, and troubleshooting.",
      whyUseful: "Provides practical debugging workflows for diagnosing broken tool calls and webhook payloads.",
      prerequisites: ["Basic n8n workflow experience"],
      topics: ["n8n", "system-design"],
      tutorialSlug: "n8n-multi-agent-business-automation",
      toolSlug: "n8n-claude-triage-connector",
    },
  ];

  const allTutorials = await db.select().from(tutorialsMetadata);
  const tutBySlug = new Map(allTutorials.map((t) => [t.slug, t.id]));
  const allTools = await db.select().from(tools);
  const toolBySlug = new Map(allTools.map((t) => [t.slug, t.id]));

  // Ensure all channels from verified_videos_catalog.json exist in DB
  for (const ch of verifiedVideosRaw.channels) {
    await db
      .insert(videoChannels)
      .values({
        youtubeChannelId: ch.youtubeChannelId,
        handle: ch.handle,
        name: ch.name,
        channelUrl: ch.channelUrl,
        description: ch.description,
        officialClassification: ch.officialClassification as "official" | "community",
        topicsCovered: ch.topicsCovered,
        lastVerifiedAt: new Date(ch.lastVerifiedAt),
      })
      .onConflictDoNothing({ target: videoChannels.youtubeChannelId });
  }
  const latestChannels = await db.select().from(videoChannels);
  const chByUrl = new Map(latestChannels.map((c) => [c.channelUrl, c.id]));
  const chByName = new Map(latestChannels.map((c) => [c.name, c.id]));

  for (const v of verifiedVideosRaw.videos) {
    const channelId = chByUrl.get(v.channelUrl) ?? chByName.get(v.channelName);
    const categoryId = vCatBySlug.get(v.categorySlug) ?? null;
    if (!channelId) continue;

    await db
      .insert(videos)
      .values({
        youtubeVideoId: v.youtubeVideoId,
        slug: v.slug,
        canonicalUrl: v.canonicalUrl,
        title: v.title,
        description: v.description,
        whyUseful: v.whyUseful,
        prerequisites: v.prerequisites,
        thumbnailUrl: v.thumbnailUrl,
        channelId,
        categoryId,
        durationSeconds: v.durationSeconds ?? null,
        durationLabel: v.durationLabel ?? null,
        publishedAt: v.publishedAt ? new Date(v.publishedAt) : null,
        difficulty: v.difficulty as "beginner" | "intermediate" | "advanced",
        isFeatured: v.isFeatured,
        isOfficial: v.isOfficial,
        popularityScore: v.popularityScore,
        availabilityStatus: "available",
        embeddingAllowed: v.embeddingAllowed,
        transcriptAvailable: v.transcriptAvailable,
        provenanceSource: v.provenanceSource,
        reviewStatus: "approved",
        publicationStatus: "published",
        lastCheckedAt: new Date(v.verifiedAt),
      })
      .onConflictDoNothing({ target: videos.youtubeVideoId });

    const [dbVid] = await db
      .select()
      .from(videos)
      .where(eq(videos.youtubeVideoId, v.youtubeVideoId));
    if (!dbVid) continue;

    for (const t of v.topics) {
      const topicId = topicBySlug.get(t.slug);
      if (topicId) {
        await db.insert(videoTopicLinks).values({ videoId: dbVid.id, topicId }).onConflictDoNothing();
      }
    }
    if (v.youtubeVideoId === "6eBSHbLKuN0") {
      const tutId = tutBySlug.get("claude-code-production-workflows");
      if (tutId) await db.insert(videoTutorialLinks).values({ videoId: dbVid.id, tutorialMetadataId: tutId }).onConflictDoNothing();
      const toolId = toolBySlug.get("gh-anthropics-claude-code-security-review");
      if (toolId) await db.insert(videoToolLinks).values({ videoId: dbVid.id, toolId }).onConflictDoNothing();
    } else if (v.youtubeVideoId === "kQmXtrmQ5Zg") {
      const tutId = tutBySlug.get("mcp-from-first-principles");
      if (tutId) await db.insert(videoTutorialLinks).values({ videoId: dbVid.id, tutorialMetadataId: tutId }).onConflictDoNothing();
      const toolId = toolBySlug.get("mcp-official-filesystem");
      if (toolId) await db.insert(videoToolLinks).values({ videoId: dbVid.id, toolId }).onConflictDoNothing();
    }
    await db.insert(videoVerificationHistory).values({
      videoId: dbVid.id,
      availabilityStatus: "available",
      embeddingAllowed: true,
      httpStatus: 200,
      notes: "Verified via official YouTube oEmbed endpoint.",
      checkedById: adminUser?.id ?? null,
    });
  }
  void videoSeeds;

  const allVideos = await db.select().from(videos);
  const vidBySlug = new Map(allVideos.map((v) => [v.slug, v.id]));

  // Playlists
  const playlistSeeds = [
    {
      slug: "claude-code-and-mcp-essentials",
      title: "Claude Code & MCP Foundations",
      description: "Core Anthropic & AI Engineer talks to get productive with Claude Code, CLAUDE.md, and Model Context Protocol.",
      difficulty: "beginner" as const,
      isFeatured: true,
      videoSlugs: [
        "mastering-claude-code-in-30-minutes",
        "building-agents-with-model-context-protocol-full-workshop-with-mahes",
        "the-different-levels-of-how-claude-thinks",
      ],
    },
    {
      slug: "langgraph-rag-and-evals-series",
      title: "LangGraph Agents, Memory & Evaluations",
      description: "Official LangChain deep dives into subagent context isolation, memory retrieval, HITL traces, and reliable evals.",
      difficulty: "advanced" as const,
      isFeatured: true,
      videoSlugs: [
        "why-agents-get-worse-over-time-and-how-subagents-fix-it",
        "context-retrieval-memory-for-agents-langchain-academy",
        "can-you-really-trust-an-llm-judge-agent-evals-questions-answered",
        "how-to-update-an-agent-harness-from-traces-with-a-human-in-the-loop",
      ],
    },
    {
      slug: "n8n-skills-and-agent-automation",
      title: "n8n Agents, Tools & MCP Skills",
      description: "Step-by-step n8n agent curriculum from tool binding and skill files to production debugging.",
      difficulty: "beginner" as const,
      isFeatured: true,
      videoSlugs: [
        "give-your-agent-tools-n8n-agents-course-5-7",
        "teach-your-agent-skills-n8n-agents-course-6-7",
        "one-skill-file-for-every-ai-agent-via-mcp",
        "debug-your-agent-n8n-agents-course-7-7",
      ],
    },
  ];

  for (const pl of playlistSeeds) {
    await db
      .insert(videoPlaylists)
      .values({
        slug: pl.slug,
        title: pl.title,
        description: pl.description,
        difficulty: pl.difficulty,
        isFeatured: pl.isFeatured,
      })
      .onConflictDoNothing({ target: videoPlaylists.slug });

    const [dbPl] = await db.select().from(videoPlaylists).where(eq(videoPlaylists.slug, pl.slug));
    if (!dbPl) continue;
    for (let i = 0; i < pl.videoSlugs.length; i++) {
      const vidId = vidBySlug.get(pl.videoSlugs[i]);
      if (vidId) {
        await db
          .insert(videoPlaylistItems)
          .values({ playlistId: dbPl.id, videoId: vidId, sortOrder: i + 1 })
          .onConflictDoNothing();
      }
    }
  }

  // Video-Based Multi-Format Learning Paths
  const lpSeeds = [
    {
      slug: "master-claude-code",
      title: "Master Claude Code: From Terminal Setup to MCP Workflows",
      summary: "Combine Anthropic's official masterclass, documentation, verified Skills/MCP tools, and a real repository refactoring project.",
      difficulty: "beginner" as const,
      estimatedMinutes: 120,
      prerequisites: ["Git fundamentals", "Node.js or Python workspace"],
      projectRecommendation: "Configure CLAUDE.md with official Claude Code security & MCP servers on a local repo and pass automated tests.",
      isFeatured: true,
      steps: [
        {
          stepKey: "cc-1-fundamentals",
          stepOrder: 1,
          stepFormat: "video" as const,
          title: "Watch: Mastering Claude Code in 30 Minutes",
          instructions: "Watch Boris Cherny's official Anthropic walkthrough covering explore-plan-code loops and CLAUDE.md.",
          videoSlug: "mastering-claude-code-in-30-minutes",
        },
        {
          stepKey: "cc-2-docs",
          stepOrder: 2,
          stepFormat: "documentation" as const,
          title: "Read: Official Claude Code Documentation",
          instructions: "Review CLI installation, permission scopes, and safety boundaries in Anthropic docs.",
          externalDocUrl: "https://code.claude.com/docs/en/",
        },
        {
          stepKey: "cc-3-skill",
          stepOrder: 3,
          stepFormat: "tool_setup" as const,
          title: "Explore: Anthropic Official Security Review Action",
          instructions: "Inspect Anthropic's official Claude Code GitHub security review workflow and repository.",
          toolSlug: "gh-anthropics-claude-code-security-review",
        },
        {
          stepKey: "cc-4-mcp-video",
          stepOrder: 4,
          stepFormat: "video" as const,
          title: "Watch: Building Agents with Model Context Protocol",
          instructions: "Understand how MCP servers extend Claude Code with read-only database and filesystem tools.",
          videoSlug: "building-agents-with-model-context-protocol-full-workshop-with-mahes",
        },
        {
          stepKey: "cc-5-tutorial",
          stepOrder: 5,
          stepFormat: "tutorial" as const,
          title: "Complete: Zero to Production with Claude Code Guide",
          instructions: "Walk through the written checklist and verify your workflow.",
          tutorialSlug: "claude-code-production-workflows",
        },
        {
          stepKey: "cc-6-project",
          stepOrder: 6,
          stepFormat: "project" as const,
          title: "Build: End-to-End Feature with Test Verification",
          instructions: "Use Claude Code to add a validated API route, write unit tests, and pass lint/build checks.",
        },
      ],
    },
    {
      slug: "production-mcp-and-langgraph-agents",
      title: "Production MCP & Stateful LangGraph Agents",
      summary: "Learn Model Context Protocol, hybrid pgvector RAG, subagent context isolation, and human-in-the-loop evaluations.",
      difficulty: "intermediate" as const,
      estimatedMinutes: 160,
      prerequisites: ["Python 3.12+ or TypeScript", "PostgreSQL basics"],
      projectRecommendation: "Build a read-only MCP server + LangGraph RAG verifier that validates citations before responding.",
      isFeatured: true,
      steps: [
        {
          stepKey: "ml-1-mcp-workshop",
          stepOrder: 1,
          stepFormat: "video" as const,
          title: "Watch: Building Agents with MCP Workshop",
          instructions: "Study tool schemas, resources, and transport boundaries.",
          videoSlug: "building-agents-with-model-context-protocol-full-workshop-with-mahes",
        },
        {
          stepKey: "ml-2-mcp-tutorial",
          stepOrder: 2,
          stepFormat: "tutorial" as const,
          title: "Study: MCP from First Principles",
          instructions: "Complete the MCP server design tutorial.",
          tutorialSlug: "mcp-from-first-principles",
        },
        {
          stepKey: "ml-3-subagents",
          stepOrder: 3,
          stepFormat: "video" as const,
          title: "Watch: Why Agents Get Worse Over Time & Subagents",
          instructions: "Learn why context isolation prevents multi-step reasoning drift.",
          videoSlug: "why-agents-get-worse-over-time-and-how-subagents-fix-it",
        },
        {
          stepKey: "ml-4-evals",
          stepOrder: 4,
          stepFormat: "video" as const,
          title: "Watch: Agent Eval Questions & HITL Traces",
          instructions: "Combine deterministic metrics with trace-based human review.",
          videoSlug: "can-you-really-trust-an-llm-judge-agent-evals-questions-answered",
        },
        {
          stepKey: "ml-5-assessment",
          stepOrder: 5,
          stepFormat: "assessment" as const,
          title: "Explore: Anthropic Agent SDK & MCP Filesystem Server",
          instructions: "Inspect the official TypeScript Claude Agent SDK and MCP reference server architecture.",
          toolSlug: "gh-anthropics-claude-agent-sdk-typescript",
        },
      ],
    },
  ];

  for (const lp of lpSeeds) {
    await db
      .insert(videoLearningPaths)
      .values({
        slug: lp.slug,
        title: lp.title,
        summary: lp.summary,
        difficulty: lp.difficulty,
        estimatedMinutes: lp.estimatedMinutes,
        prerequisites: lp.prerequisites,
        projectRecommendation: lp.projectRecommendation,
        isFeatured: lp.isFeatured,
      })
      .onConflictDoNothing({ target: videoLearningPaths.slug });

    const [dbLp] = await db
      .select()
      .from(videoLearningPaths)
      .where(eq(videoLearningPaths.slug, lp.slug));
    if (!dbLp) continue;

    for (const st of lp.steps) {
      await db
        .insert(videoLearningPathSteps)
        .values({
          learningPathId: dbLp.id,
          stepKey: st.stepKey,
          stepOrder: st.stepOrder,
          stepFormat: st.stepFormat,
          title: st.title,
          instructions: st.instructions,
          videoId: "videoSlug" in st && st.videoSlug ? vidBySlug.get(st.videoSlug) ?? null : null,
          tutorialMetadataId: "tutorialSlug" in st && st.tutorialSlug ? tutBySlug.get(st.tutorialSlug) ?? null : null,
          toolId: "toolSlug" in st && st.toolSlug ? toolBySlug.get(st.toolSlug) ?? null : null,
          externalDocUrl: "externalDocUrl" in st ? st.externalDocUrl ?? null : null,
        })
        .onConflictDoNothing();
    }
  }

  // 8. Automated Studio Blueprints (11 Production Automation Blueprints)
  for (const bp of AUTOMATION_BLUEPRINTS) {
    await db
      .insert(automationBlueprints)
      .values({
        slug: bp.slug,
        sortOrder: bp.sortOrder,
        title: bp.title,
        tagline: bp.tagline,
        shortDescription: bp.shortDescription,
        category: bp.category,
        difficulty: bp.difficulty,
        estimatedSetupMinutes: bp.estimatedSetupMinutes,
        iconKey: bp.iconKey,
        whatItDoes: bp.whatItDoes as unknown as Record<string, unknown>,
        workflowSteps: bp.workflowSteps as unknown as Array<Record<string, unknown>>,
        requiredTools: bp.requiredTools as unknown as Array<Record<string, unknown>>,
        prerequisites: bp.prerequisites as unknown as Record<string, unknown>,
        implementationSteps: bp.implementationSteps as unknown as Array<Record<string, unknown>>,
        claudeBuildConfig: bp.claudeBuildConfig as unknown as Record<string, unknown>,
        expectedResults: bp.expectedResults as unknown as Record<string, unknown>,
        troubleshooting: bp.troubleshooting as unknown as Array<Record<string, unknown>>,
        officialDocs: bp.officialDocs as unknown as Array<Record<string, unknown>>,
        relatedTutorialSlugs: bp.relatedTutorialSlugs,
        videoTopics: bp.videoTopics,
        relatedBlueprintSlugs: bp.relatedBlueprintSlugs,
        isPublished: true,
      })
      .onConflictDoUpdate({
        target: automationBlueprints.slug,
        set: {
          sortOrder: bp.sortOrder,
          title: bp.title,
          tagline: bp.tagline,
          shortDescription: bp.shortDescription,
          category: bp.category,
          difficulty: bp.difficulty,
          estimatedSetupMinutes: bp.estimatedSetupMinutes,
          iconKey: bp.iconKey,
          whatItDoes: bp.whatItDoes as unknown as Record<string, unknown>,
          workflowSteps: bp.workflowSteps as unknown as Array<Record<string, unknown>>,
          requiredTools: bp.requiredTools as unknown as Array<Record<string, unknown>>,
          prerequisites: bp.prerequisites as unknown as Record<string, unknown>,
          implementationSteps: bp.implementationSteps as unknown as Array<Record<string, unknown>>,
          claudeBuildConfig: bp.claudeBuildConfig as unknown as Record<string, unknown>,
          expectedResults: bp.expectedResults as unknown as Record<string, unknown>,
          troubleshooting: bp.troubleshooting as unknown as Array<Record<string, unknown>>,
          officialDocs: bp.officialDocs as unknown as Array<Record<string, unknown>>,
          relatedTutorialSlugs: bp.relatedTutorialSlugs,
          videoTopics: bp.videoTopics,
          relatedBlueprintSlugs: bp.relatedBlueprintSlugs,
          isPublished: true,
          updatedAt: new Date(),
        },
      });
  }

  console.log("[seed] Seed completed.");
}

seed()
  .catch((err) => {
    console.error("[seed] Failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pgClient.end();
  });
