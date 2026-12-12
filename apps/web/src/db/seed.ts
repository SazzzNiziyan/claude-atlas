import { eq } from "drizzle-orm";
import { db, pgClient } from "./index";
import {
  categories,
  permissions,
  promptVersions,
  rolePermissions,
  roles,
  sources,
  systemSettings,
  tags,
  toolCompatibility,
  toolTags,
  toolVersions,
  tools,
  tutorialsMetadata,
  userRoles,
  users,
} from "./schema";
import { hashPassword } from "../lib/password";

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

  // 2. Demo Users (development credentials documented in docs/DEPLOYMENT.md)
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

  // 4. Approved Sources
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
  const allSources = await db.select().from(sources);
  const mcpSourceId = allSources.find((s) => s.baseUrl.includes("modelcontextprotocol"))?.id ?? null;
  const ghSourceId = allSources.find((s) => s.baseUrl.includes("github.com"))?.id ?? null;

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
