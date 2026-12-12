import type { StageMatchedResource, WorkflowStage } from "@/components/interactive/WorkflowVisualizer";
import type { CatalogTool } from "@/lib/catalog";

export interface BuildDisciplineCard {
  order: number;
  slug: string;
  title: string;
  href: string;
  tagline: string;
  summary: string;
  iconKey:
    | "terminal"
    | "film"
    | "globe"
    | "bot"
    | "plug"
    | "database"
    | "workflow"
    | "code"
    | "filetext"
    | "zap";
  featured?: boolean;
  goalStatement: string;
  requiredKnowledge: string[];
  recommendedSkills: string[];
  installSummary: string;
  verificationSummary: string;
  nextSteps: Array<{ label: string; href: string }>;
  marketlyQuery: string;
  videoTopics: string[];
  stages: WorkflowStage[];
}

export const BUILD_DISCIPLINES: BuildDisciplineCard[] = [
  {
    order: 1,
    slug: "claude-code",
    title: "Claude Code",
    href: "/build/claude-code",
    tagline: "Terminal-native AI engineering from first command to CI/CD.",
    summary:
      "3 structured learning paths (Fundamentals, Practical, Production) plus 3 expandable 10-stage engineering workflows.",
    iconKey: "terminal",
    goalStatement: "Plan, edit, test, and ship full repositories directly from your terminal.",
    requiredKnowledge: ["Basic terminal navigation", "Git fundamentals"],
    recommendedSkills: ["CLAUDE.md conventions", "Test-driven editing", "Code review"],
    installSummary: "npm install -g @anthropic-ai/claude-code && claude",
    verificationSummary: "Run typecheck, linter, unit tests, and inspect git diff before committing.",
    nextSteps: [
      { label: "Open Claude Code Studio", href: "/build/claude-code" },
      { label: "Explore MCP Development", href: "/build/mcp-development" },
    ],
    marketlyQuery: "claude code",
    videoTopics: ["claude code", "terminal", "agent"],
    stages: [],
  },
  {
    order: 2,
    slug: "creative-studio",
    title: "Creative Studio",
    href: "/creative-studio",
    tagline: "AI Video, Filmmaking, 3D & Blender, Motion Graphics, Audio & Branding.",
    summary:
      "12 visual production workflows pairing Claude scripting and storyboards with Remotion, Blender MCP, FFmpeg, and design pipelines.",
    iconKey: "film",
    featured: true,
    goalStatement:
      "Turn creative briefs into production scripts, storyboards, 3D Blender scenes, motion graphics, and audio assets.",
    requiredKnowledge: ["No coding required for creative planning; optional Python/React for automation"],
    recommendedSkills: ["A/V scripting", "Blender MCP", "FFmpeg normalization"],
    installSummary: "Explore dedicated creative environments per discipline inside Creative Studio.",
    verificationSummary: "Preview keyframes, verify audio loudness (-16 LUFS), and inspect exports.",
    nextSteps: [
      { label: "Open Creative Studio", href: "/creative-studio" },
      { label: "3D & Blender MCP Guide", href: "/creative-studio/3d-modelling-and-animation" },
    ],
    marketlyQuery: "blender",
    videoTopics: ["blender", "creative", "video", "design"],
    stages: [],
  },
  {
    order: 3,
    slug: "app-web-development",
    title: "App & Web Development",
    href: "/build/app-web-development",
    tagline: "Full-stack Next.js, React, TypeScript, and PostgreSQL engineering.",
    summary:
      "Design schemas, accessible UI systems, typed API routes, Auth.js RBAC, and Playwright verification with Claude.",
    iconKey: "globe",
    goalStatement:
      "Build production web applications from normalized SQL schemas to responsive WCAG AA interfaces.",
    requiredKnowledge: ["HTML/CSS & TypeScript basics", "Relational database concepts"],
    recommendedSkills: ["Drizzle ORM migrations", "Next.js App Router", "Playwright QA"],
    installSummary: "npx create-next-app@latest --typescript --tailwind --app",
    verificationSummary: "Verify tsc --noEmit, eslint, unit tests, production build, and responsive E2E.",
    nextSteps: [
      { label: "Claude Code Web App Workflow", href: "/build/claude-code" },
      { label: "Explore Web Skills in Marketly", href: "/discover?q=nextjs" },
    ],
    marketlyQuery: "nextjs",
    videoTopics: ["claude code", "nextjs", "frontend"],
    stages: [
      {
        id: "app-spec",
        title: "1. Domain & Schema Design",
        role: "Define core entities, constraints, and API contracts before writing UI components.",
        whyMatters: "Prevents UI rework when database relationships or auth roles shift later.",
        modelRecommendation: "Claude Sonnet",
        toolsAndSkills: ["CLAUDE.md", "PostgreSQL", "Zod"],
        promptFocus: "Ask Claude for normalized schema + migration SQL before scaffolding pages.",
        qualityGate: "Schema test & migration dry-run pass.",
        instructions: [
          "Write a brief domain spec listing entities, relations, and RBAC rules.",
          "Generate Drizzle schema + SQL migration with IF NOT EXISTS guards.",
        ],
        marketlyQuery: "postgres",
      },
      {
        id: "app-ui",
        title: "2. Accessible Component System",
        role: "Build reusable cards, forms, and navigation with semantic HTML and theme tokens.",
        whyMatters: "Consistent design tokens ensure Light/Dark parity and keyboard accessibility.",
        modelRecommendation: "Claude Sonnet",
        toolsAndSkills: ["Tailwind CSS", "Lucide Icons", "Motion"],
        promptFocus: "Specify exact breakpoints (320px–1920px) and focus-visible states.",
        qualityGate: "Zero horizontal overflow and clean lint pass.",
        dependsOn: ["app-spec"],
        marketlyQuery: "frontend",
      },
      {
        id: "app-verify",
        title: "3. Automated E2E & Build Gate",
        role: "Run typecheck, unit tests, production build, and headless Playwright checks.",
        whyMatters: "Catches SSR hydration, auth redirects, and mobile overflow before deployment.",
        modelRecommendation: "Claude Code + Playwright",
        toolsAndSkills: ["Vitest", "Playwright", "Next Build"],
        promptFocus: "Never accept passing typecheck alone without runtime E2E verification.",
        qualityGate: "All unit tests, production build, and E2E suites exit 0.",
        dependsOn: ["app-ui"],
        installCommand: "pnpm typecheck && pnpm lint && pnpm test && pnpm build",
        marketlyQuery: "playwright",
      },
    ],
  },
  {
    order: 4,
    slug: "ai-agent-development",
    title: "AI Agent Development",
    href: "/build/ai-agent-development",
    tagline: "Stateful LangGraph orchestration, Agent SDK loops, and A2A.",
    summary:
      "Build multi-step agents with typed state, tool allowlists, checkpointing, human approval gates, and LangSmith tracing.",
    iconKey: "bot",
    goalStatement:
      "Design reliable agents with deterministic guardrails and explicit state transitions.",
    requiredKnowledge: ["Python or TypeScript", "REST APIs & JSON schemas"],
    recommendedSkills: ["LangGraph StateGraph", "Claude Agent SDK", "Guardrails & HITL"],
    installSummary: "pip install anthropic langgraph langchain-anthropic langsmith",
    verificationSummary: "Test tool selection, guardrail blocks, checkpoint resume, and trace logs.",
    nextSteps: [
      { label: "Claude Agent SDK Guide", href: "/products/claude-agent-sdk" },
      { label: "Explore Agents in Marketly", href: "/discover?type=agent" },
    ],
    marketlyQuery: "agent",
    videoTopics: ["agent", "langgraph", "subagents"],
    stages: [
      {
        id: "agent-state",
        title: "1. Typed State & Tool Contracts",
        role: "Define explicit TypedDict/Pydantic state and strictly scoped read/write tools.",
        whyMatters: "Constraining tool inputs prevents prompt injection from escalating privileges.",
        modelRecommendation: "Claude Sonnet + Haiku",
        toolsAndSkills: ["LangGraph", "Pydantic v2", "MCP Read Tools"],
        promptFocus: "Separate read-only research nodes from side-effecting action nodes.",
        qualityGate: "Schema validation rejects malformed tool arguments.",
        marketlyQuery: "langgraph",
      },
      {
        id: "agent-hitl",
        title: "2. Checkpointing & Human Approval",
        role: "Persist graph checkpoints and pause via interrupt() before external writes.",
        whyMatters: "AI discoveries or external mutations must require explicit human sign-off.",
        modelRecommendation: "Deterministic Host Code",
        toolsAndSkills: ["PostgresSaver", "HITL Interrupt", "Audit Logs"],
        promptFocus: "Never rely solely on system prompt instructions for security boundaries.",
        qualityGate: "Tests confirm unapproved runs cannot publish or mutate state.",
        dependsOn: ["agent-state"],
        marketlyQuery: "agent",
      },
      {
        id: "agent-eval",
        title: "3. Tracing & Evaluation",
        role: "Record token spend, latency, tool accuracy, and dataset evals in LangSmith.",
        whyMatters: "Catches regressions in reasoning, cost spikes, and hallucinated tool calls.",
        modelRecommendation: "LangSmith Evals",
        toolsAndSkills: ["LangSmith", "Pytest Evals", "Cost Tracker"],
        promptFocus: "Pin reproducible eval datasets without fabricating synthetic pass scores.",
        qualityGate: "Eval suite passes correctness and budget thresholds.",
        dependsOn: ["agent-hitl"],
        marketlyQuery: "eval",
      },
    ],
  },
  {
    order: 5,
    slug: "mcp-development",
    title: "MCP Development",
    href: "/build/mcp-development",
    tagline: "Build read-only and scoped Model Context Protocol servers.",
    summary:
      "Implement MCP Tools, Resources, and Prompts in Python or TypeScript, configure .mcp.json, and enforce SSRF/RBAC boundaries.",
    iconKey: "plug",
    goalStatement:
      "Expose your databases, APIs, or local tools cleanly to Claude Desktop and Claude Code via MCP.",
    requiredKnowledge: ["Python or TypeScript", "JSON Schema basics"],
    recommendedSkills: ["MCP Python/TS SDK", "Read-only SQL transactions", ".mcp.json"],
    installSummary: "pip install mcp  # or npm install @modelcontextprotocol/sdk",
    verificationSummary: "Test tool discovery, read-only guards, and real client invocation via MCP Inspector.",
    nextSteps: [
      { label: "Open .mcp.json Config Builder", href: "/build/utilities" },
      { label: "Browse 450+ MCP Servers in Marketly", href: "/discover?type=mcp" },
    ],
    marketlyQuery: "mcp",
    videoTopics: ["mcp", "claude code", "tools"],
    stages: [
      {
        id: "mcp-schema",
        title: "1. Design Tools & Resources",
        role: "Define narrow, single-purpose read-only tools with strict Pydantic/Zod schemas.",
        whyMatters: "Clear tool descriptions and typed arguments prevent wrong tool selection.",
        modelRecommendation: "MCP SDK",
        toolsAndSkills: ["MCP SDK", "Pydantic / Zod", "JSON Schema"],
        promptFocus: "Return concise structured JSON rather than raw unpaginated dumps.",
        qualityGate: "Input bounds and limit caps enforced in server code.",
        marketlyQuery: "mcp",
      },
      {
        id: "mcp-guard",
        title: "2. Enforce Read-Only & SSRF Guards",
        role: "Run database queries in READ ONLY transactions and validate all outbound URLs.",
        whyMatters: "Protects host credentials and blocks internal metadata SSRF access.",
        modelRecommendation: "Host Security Code",
        toolsAndSkills: ["READ ONLY SQL", "SSRF Allowlist", "Token Redaction"],
        promptFocus: "Never pass raw database connection strings back to the model.",
        qualityGate: "Security unit tests verify writes and internal IPs are rejected.",
        dependsOn: ["mcp-schema"],
        installCommand: "npx @modelcontextprotocol/inspector",
        marketlyQuery: "mcp",
      },
      {
        id: "mcp-config",
        title: "3. Configure .mcp.json & Verify",
        role: "Register the server in Claude Code or Claude Desktop and test live tool calls.",
        whyMatters: "Ensures clean stdio/HTTP transport startup and zero secret leaks.",
        modelRecommendation: "Claude Code / Desktop",
        toolsAndSkills: [".mcp.json", "MCP Inspector", "Pytest"],
        promptFocus: "Reference secrets via environment variables, never hardcoded strings.",
        qualityGate: "Tool listing and sample queries pass end-to-end.",
        dependsOn: ["mcp-guard"],
        configSnippet: `{
  "mcpServers": {
    "claude-atlas": {
      "command": "python",
      "args": ["-m", "src.server"]
    }
  }
}`,
        marketlyQuery: "mcp",
      },
    ],
  },
  {
    order: 6,
    slug: "rag-knowledge-systems",
    title: "RAG & Knowledge Systems",
    href: "/build/rag-knowledge-systems",
    tagline: "Hybrid pgvector + full-text retrieval with verified citations.",
    summary:
      "Ingest documents cleanly, fuse dense embeddings with PostgreSQL FTS via RRF, validate citations, and evaluate grounding.",
    iconKey: "database",
    goalStatement:
      "Build grounded AI Q&A systems that cite exact sources and refuse unsupported claims.",
    requiredKnowledge: ["PostgreSQL basics", "Embeddings & cosine similarity"],
    recommendedSkills: ["pgvector HNSW", "Hybrid RRF Retrieval", "Citation Validation"],
    installSummary: "CREATE EXTENSION IF NOT EXISTS vector;",
    verificationSummary: "Evaluate retrieval relevance, citation correctness, and unsupported-claim refusal.",
    nextSteps: [
      { label: "Try RAG Assistant", href: "/assistant" },
      { label: "Read Hybrid RAG Tutorial", href: "/learn/hybrid-rag-with-pgvector-and-langgraph" },
    ],
    marketlyQuery: "rag",
    videoTopics: ["rag", "pgvector", "embeddings"],
    stages: [
      {
        id: "rag-ingest",
        title: "1. Chunking & Provenance",
        role: "Split verified documents into semantic chunks storing canonical URL and source type.",
        whyMatters: "Without source provenance metadata, answers cannot emit verifiable citations.",
        modelRecommendation: "Deterministic Chunker",
        toolsAndSkills: ["pgvector", "PostgreSQL tsvector", "Embeddings"],
        promptFocus: "Reuse embeddings for unchanged content hashes to avoid redundant API spend.",
        qualityGate: "Every chunk carries non-empty source_url and content_hash.",
        marketlyQuery: "pgvector",
      },
      {
        id: "rag-retrieve",
        title: "2. Hybrid Search & Reranking",
        role: "Combine dense cosine similarity with sparse GIN FTS via Reciprocal Rank Fusion.",
        whyMatters: "Pure vector search misses exact identifiers/slugs; pure FTS misses synonyms.",
        modelRecommendation: "pgvector + FTS",
        toolsAndSkills: ["HNSW Index", "ts_rank_cd", "RRF"],
        promptFocus: "Keep retrieved context concise to stay inside token budgets.",
        qualityGate: "Retrieval recall@k verified on benchmark queries.",
        dependsOn: ["rag-ingest"],
        marketlyQuery: "rag",
      },
      {
        id: "rag-cite",
        title: "3. Grounded Generation & Citation Gate",
        role: "Generate answers strictly from retrieved chunks and validate every cited ID.",
        whyMatters: "Prevents fabricated URLs or claims when the knowledge base lacks coverage.",
        modelRecommendation: "Claude Sonnet (temp <= 0.2)",
        toolsAndSkills: ["Citation Validator", "LangSmith", "Soft Guardrails"],
        promptFocus: "Explicitly instruct the model to state when information is missing.",
        qualityGate: "Zero invalid citation IDs; refusal verified on unanswerable queries.",
        dependsOn: ["rag-retrieve"],
        marketlyQuery: "langchain",
      },
    ],
  },
  {
    order: 7,
    slug: "automation-workflows",
    title: "Automation & Workflows",
    href: "/build/automation",
    tagline: "n8n, webhooks, browser QA, email, and HITL business flows.",
    summary:
      "11 practical automation blueprints with visual pipelines, security checks, and real Marketly connector matches.",
    iconKey: "workflow",
    goalStatement: "Eliminate repetitive operational tasks safely using idempotent Claude workflows.",
    requiredKnowledge: ["Webhooks or HTTP basics", "JSON payload inspection"],
    recommendedSkills: ["n8n Nodes", "Playwright Browser QA", "HITL Approval"],
    installSummary: "npx n8n",
    verificationSummary: "Verify HMAC signatures, idempotency keys, retry behavior, and human approval.",
    nextSteps: [
      { label: "Open Automation Studio", href: "/build/automation" },
      { label: "Browse Connectors in Marketly", href: "/discover?type=connector" },
    ],
    marketlyQuery: "n8n",
    videoTopics: ["n8n", "automation", "workflow"],
    stages: [],
  },
  {
    order: 8,
    slug: "api-development",
    title: "API Development",
    href: "/build/api-development",
    tagline: "Messages API, structured outputs, prompt caching & streaming.",
    summary:
      "Integrate official Anthropic Python/TypeScript SDKs with caching breakpoints, rate limits, and token/cost telemetry.",
    iconKey: "code",
    goalStatement: "Build fast, cost-efficient backend APIs powered by Claude.",
    requiredKnowledge: ["REST APIs", "TypeScript or Python async/await"],
    recommendedSkills: ["Anthropic SDK", "Prompt Caching", "Token Accounting"],
    installSummary: "npm install @anthropic-ai/sdk  # or pip install anthropic",
    verificationSummary: "Verify schema validation, cache_control prefix breakpoints, and cost logging.",
    nextSteps: [
      { label: "Open Request & Token Builder", href: "/build/utilities" },
      { label: "Explore SDKs in Marketly", href: "/discover?type=sdk" },
    ],
    marketlyQuery: "sdk",
    videoTopics: ["api", "claude", "sdk"],
    stages: [
      {
        id: "api-prefix",
        title: "1. Cache-Friendly Request Design",
        role: "Place static system instructions and reference schemas (>= 1,024 tokens) first.",
        whyMatters: "Ephemeral prompt caching cuts repeated input token latency and cost.",
        modelRecommendation: "Claude Sonnet / Haiku",
        toolsAndSkills: ["Messages API", "cache_control", "Anthropic SDK"],
        promptFocus: "Never place volatile timestamps or user IDs before cached prefix blocks.",
        qualityGate: "Cache hit tokens verified in API usage telemetry.",
        marketlyQuery: "sdk",
      },
      {
        id: "api-limits",
        title: "2. Guardrails, Rate Limits & Cost Tracking",
        role: "Enforce max_tokens caps, per-user Redis rate limits, and budget alerts.",
        whyMatters: "Protects production endpoints against abuse and runaway token spend.",
        modelRecommendation: "FastAPI / Next.js Route",
        toolsAndSkills: ["Redis", "Zod / Pydantic", "AI Usage Logs"],
        promptFocus: "Fail closed with 429/503 status codes rather than dropping limits.",
        qualityGate: "Integration tests verify 401/429 enforcement.",
        dependsOn: ["api-prefix"],
        marketlyQuery: "api",
      },
    ],
  },
  {
    order: 9,
    slug: "data-document-processing",
    title: "Data & Document Processing",
    href: "/build/data-document-processing",
    tagline: "Extract structured, schema-validated data from PDFs and logs.",
    summary:
      "Turn messy documents, invoices, and transcripts into validated JSON/SQL records with batching and citation checks.",
    iconKey: "filetext",
    goalStatement: "Automate document extraction and classification without losing source traceability.",
    requiredKnowledge: ["JSON schemas", "Basic Python or TypeScript"],
    recommendedSkills: ["PDF/Document parsing", "Structured JSON output", "Batch processing"],
    installSummary: "pip install anthropic pydantic pypdf",
    verificationSummary: "Validate 100% of extracted records against Pydantic/Zod schemas.",
    nextSteps: [
      { label: "Prompt & Cost Mastery", href: "/mastery" },
      { label: "Explore Data Tools in Marketly", href: "/discover?q=document" },
    ],
    marketlyQuery: "pdf",
    videoTopics: ["claude", "rag", "context"],
    stages: [
      {
        id: "doc-extract",
        title: "1. Normalize & Chunk Inputs",
        role: "Extract clean text/tables and strip noisy boilerplate before sending to Claude.",
        whyMatters: "Context reduction directly lowers token cost and improves extraction precision.",
        modelRecommendation: "Deterministic Preprocessor",
        toolsAndSkills: ["pypdf", "Markdown Tables", "Token Counter"],
        promptFocus: "Keep page numbers / section IDs attached to every chunk.",
        qualityGate: "Empty or corrupted files rejected prior to model call.",
        marketlyQuery: "pdf",
      },
      {
        id: "doc-validate",
        title: "2. Schema-Validated JSON Output",
        role: "Parse extracted fields strictly with Pydantic/Zod and mark unknown fields as null.",
        whyMatters: "Never allow the model to guess missing dates, totals, or IDs.",
        modelRecommendation: "Claude Haiku / Sonnet",
        toolsAndSkills: ["Pydantic v2", "Zod", "Audit Log"],
        promptFocus: "Explicitly instruct: return null when source text omits a field.",
        qualityGate: "Schema validation passes on representative sample documents.",
        dependsOn: ["doc-extract"],
        marketlyQuery: "json",
      },
    ],
  },
  {
    order: 10,
    slug: "developer-productivity",
    title: "Developer Productivity",
    href: "/build/developer-productivity",
    tagline: "Repository onboarding, code review, refactoring, and CI/CD.",
    summary:
      "Use Claude Code Review, Hooks, Subagents, and Skills to accelerate daily engineering without sacrificing code quality.",
    iconKey: "zap",
    goalStatement: "Streamline code reviews, refactoring, and test coverage across large codebases.",
    requiredKnowledge: ["Git workflows (branches, PRs, diffs)"],
    recommendedSkills: ["Code Review", "Claude Code Hooks", "Subagent Research"],
    installSummary: "claude /review",
    verificationSummary: "Every refactor must pass lint, typecheck, and regression tests.",
    nextSteps: [
      { label: "Claude Code Review Guide", href: "/products/claude-code-review" },
      { label: "Explore Productivity Plugins", href: "/discover?type=plugin" },
    ],
    marketlyQuery: "review",
    videoTopics: ["claude code", "subagents", "thinks"],
    stages: [
      {
        id: "prod-map",
        title: "1. Fast Codebase Mapping",
        role: "Delegate read-only exploration to isolated Subagents to keep parent context clean.",
        whyMatters: "Prevents context rot when navigating multi-package monorepos.",
        modelRecommendation: "Claude Code Subagents",
        toolsAndSkills: ["Subagents", "CLAUDE.md", "ripgrep"],
        promptFocus: "Ask subagents for exact file paths, line ranges, and symbol contracts.",
        qualityGate: "Verified file paths before editing any file.",
        marketlyQuery: "claude code",
      },
      {
        id: "prod-review",
        title: "2. Automated Diff & Security Review",
        role: "Run PreToolUse/PostToolUse hooks and structured PR diff checks before merge.",
        whyMatters: "Deterministic hooks block accidental secret exposure or broken tests.",
        modelRecommendation: "Claude Code Review",
        toolsAndSkills: ["Hooks", "GitHub Actions", "Code Review"],
        promptFocus: "Focus reviews on correctness, security boundaries, and edge cases.",
        qualityGate: "Zero lint/typecheck errors and full test pass.",
        dependsOn: ["prod-map"],
        marketlyQuery: "code review",
      },
    ],
  },
];

export interface ClaudeCodeCourse {
  id: string;
  level: "beginner" | "intermediate" | "advanced";
  title: string;
  summary: string;
  lessons: Array<{
    title: string;
    detail: string;
    commandOrTip?: string;
  }>;
  relatedPathHref: string;
}

export const CLAUDE_CODE_COURSES: ClaudeCodeCourse[] = [
  {
    id: "cc-fundamentals",
    level: "beginner",
    title: "Course 1: Claude Code Fundamentals",
    summary:
      "Go from zero terminal confidence to navigating a real project, authoring CLAUDE.md, managing permissions, and running tests.",
    relatedPathHref: "/videos/learning-paths",
    lessons: [
      { title: "1. What Claude Code Is & How It Works", detail: "Understand the agentic terminal loop: read files, propose edits, run commands with explicit permission checks." },
      { title: "2. Installation & Authentication", detail: "Install the CLI globally via npm and authenticate cleanly with your Anthropic account.", commandOrTip: "npm install -g @anthropic-ai/claude-code && claude" },
      { title: "3. Terminal Basics", detail: "Essential shell commands (`pwd`, `ls`, `cd`, `git status`) to stay oriented inside any directory." },
      { title: "4. Your First Project Session", detail: "Launch `claude` in a folder and ask it to explain the project structure before making edits." },
      { title: "5. Authoring CLAUDE.md", detail: "Document repo conventions, build commands, and forbidden patterns in `CLAUDE.md` so every session starts aligned." },
      { title: "6. Basic File Operations", detail: "Inspect diffs carefully when Claude creates or modifies files; revert cleanly with `git checkout` if needed." },
      { title: "7. Understanding Permissions", detail: "Distinguish read-only inspection from file writes and shell execution; approve risky commands explicitly." },
      { title: "8. Running Tests & Linters", detail: "Verify every change immediately by running your test runner (`vitest`, `pytest`, `npm test`)." },
    ],
  },
  {
    id: "cc-practical",
    level: "intermediate",
    title: "Course 2: Practical Claude Code Development",
    summary:
      "Master repository exploration, multi-step planning, custom Skills, MCP servers, Hooks, Subagents, and clean Git workflows.",
    relatedPathHref: "/products/claude-code",
    lessons: [
      { title: "1. Deep Repository Exploration", detail: "Use targeted grep/search queries and small line-range reads instead of loading entire files into context." },
      { title: "2. Planning Before Implementation", detail: "Draft a dependency-ordered plan and identify test invariants before editing code." },
      { title: "3. Custom Agent Skills (SKILL.md)", detail: "Package repeatable coding standards and domain playbooks via progressive-disclosure `SKILL.md` files." },
      { title: "4. Connecting MCP Servers", detail: "Add `.mcp.json` servers for PostgreSQL, GitHub, or Playwright to give Claude Code live context.", commandOrTip: "claude mcp add postgres -- npx -y @modelcontextprotocol/server-postgres" },
      { title: "5. Deterministic Hooks", detail: "Configure `PreToolUse` / `PostToolUse` hooks to auto-lint or block unsafe commands in host code." },
      { title: "6. Delegating to Subagents", detail: "Isolate verbose codebase research or test triage in subagents so the main context stays sharp." },
      { title: "7. Testing & Debugging Loops", detail: "Reproduce failures first, inspect stack traces, fix root causes, and re-run the full regression suite." },
      { title: "8. Git Workflows & Code Review", detail: "Review `git diff`, write atomic commits, and run Claude Code Review on pull requests." },
    ],
  },
  {
    id: "cc-production",
    level: "advanced",
    title: "Course 3: Production Engineering with Claude Code",
    summary:
      "Architect complex systems, multi-agent pipelines, advanced MCP servers, CI/CD automation, security guardrails, and cost optimization.",
    relatedPathHref: "/mastery",
    lessons: [
      { title: "1. Complex Project Architecture", detail: "Coordinate polyglot monorepos (Next.js + FastAPI + PostgreSQL) with strict API contracts." },
      { title: "2. Multi-Agent & A2A Workflows", detail: "Separate internal LangGraph state machines from cross-agent A2A protocol endpoints." },
      { title: "3. Advanced MCP Security", detail: "Enforce read-only database transactions, SSRF allowlists, and credential redaction inside custom MCP servers." },
      { title: "4. CI/CD & Headless Automation", detail: "Run non-interactive checks, migration gates, and PR review policies in GitHub Actions." },
      { title: "5. Context Engineering & Prompt Caching", detail: "Keep static instructions >= 1,024 tokens in cached prefixes and prune stale tool outputs." },
      { title: "6. Token & Model Optimization", detail: "Route classification to Haiku and synthesis/architecture to Sonnet with measured cost tracking." },
      { title: "7. Evals & LangSmith Observability", detail: "Evaluate retrieval relevance, citation correctness, and guardrail pass rates on reproducible datasets." },
    ],
  },
];

export const CLAUDE_CODE_WORKFLOWS: Array<{
  id: string;
  title: string;
  subtitle: string;
  stages: WorkflowStage[];
}> = [
  {
    id: "wf-web-app",
    title: "Workflow A: Build a Web Application",
    subtitle: "10-stage end-to-end engineering flow from idea to verified production deployment.",
    stages: [
      { id: "wa-1", title: "1. Define Purpose", role: "Clarify user goals, core entities, and non-goals.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Product Spec", "CLAUDE.md"], promptFocus: "Write a 1-page problem statement before touching code.", qualityGate: "Clear acceptance criteria defined.", marketlyQuery: "claude code" },
      { id: "wa-2", title: "2. Gather Requirements", role: "List routes, auth roles, API contracts, and accessibility targets.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Requirements Checklist", "WCAG 2.2 AA"], promptFocus: "Identify auth-required vs public routes upfront.", qualityGate: "No ambiguous data ownership.", dependsOn: ["wa-1"], marketlyQuery: "nextjs" },
      { id: "wa-3", title: "3. Inspect / Scaffold Project", role: "Audit existing workspace or initialize Next.js + TypeScript + Tailwind.", modelRecommendation: "Claude Code", toolsAndSkills: ["Next.js", "TypeScript", "Tailwind CSS"], promptFocus: "Preserve existing working patterns rather than rewriting.", qualityGate: "Dev server and baseline typecheck pass.", dependsOn: ["wa-2"], marketlyQuery: "nextjs" },
      { id: "wa-4", title: "4. Create Implementation Plan", role: "Order tasks by dependencies: DB -> API -> UI -> Tests.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Architecture Plan", "ADR"], promptFocus: "Break work into verifiable milestones.", qualityGate: "Every file & interface mapped.", dependsOn: ["wa-3"], marketlyQuery: "claude code" },
      { id: "wa-5", title: "5. Frontend & Backend Setup", role: "Implement shared layout, design tokens, and typed API route handlers.", modelRecommendation: "Claude Code", toolsAndSkills: ["App Router", "Zod", "Auth.js"], promptFocus: "Validate all API inputs on the server.", qualityGate: "API endpoints return typed responses & proper HTTP codes.", dependsOn: ["wa-4"], marketlyQuery: "api" },
      { id: "wa-6", title: "6. Implement Core Features", role: "Build interactive components, search, forms, and error/empty states.", modelRecommendation: "Claude Code", toolsAndSkills: ["React", "Motion", "Lucide"], promptFocus: "Avoid hardcoded mock arrays; bind real queries.", qualityGate: "Interactive flows verified manually and via unit tests.", dependsOn: ["wa-5"], marketlyQuery: "frontend" },
      { id: "wa-7", title: "7. Database Integration", role: "Create idempotent SQL migrations, Drizzle schemas, indexes, and seed scripts.", modelRecommendation: "Claude Code + Postgres MCP", toolsAndSkills: ["PostgreSQL", "Drizzle ORM", "Postgres MCP"], promptFocus: "Guard migrations with IF NOT EXISTS.", qualityGate: "Migrations apply cleanly on fresh & existing DBs.", dependsOn: ["wa-6"], marketlyQuery: "postgres" },
      { id: "wa-8", title: "8. Run Tests", role: "Execute unit, integration, and Playwright E2E tests across viewports.", modelRecommendation: "Claude Code + Playwright", toolsAndSkills: ["Vitest", "Playwright MCP"], promptFocus: "Test 320px mobile through 1920px desktop.", qualityGate: "Zero test failures or console errors.", dependsOn: ["wa-7"], marketlyQuery: "playwright" },
      { id: "wa-9", title: "9. Review Security", role: "Audit RBAC, SSRF checks, secret handling, and SQL parameterization.", modelRecommendation: "Claude Code Review", toolsAndSkills: ["RBAC", "SSRF Guard", "Hooks"], promptFocus: "Never trust client-only checks for admin actions.", qualityGate: "Security tests pass 401/403 checks.", dependsOn: ["wa-8"], marketlyQuery: "security" },
      { id: "wa-10", title: "10. Deploy", role: "Run production build, verify env vars, and deploy cleanly.", modelRecommendation: "CI/CD", toolsAndSkills: ["Docker", "GitHub Actions", "next build"], promptFocus: "Verify .env.example documents every required variable.", qualityGate: "Production build & healthcheck pass.", dependsOn: ["wa-9"], marketlyQuery: "docker" },
    ],
  },
  {
    id: "wf-existing-codebase",
    title: "Workflow B: Understand & Improve an Existing Codebase",
    subtitle: "10-stage safe refactoring and onboarding methodology for unfamiliar repositories.",
    stages: [
      { id: "wb-1", title: "1. Connect Repository", role: "Clone repo, check branch status, and verify local toolchain.", modelRecommendation: "Claude Code", toolsAndSkills: ["Git", "CLAUDE.md"], promptFocus: "Inspect package manifests before running scripts.", qualityGate: "Clean working tree verified.", marketlyQuery: "git" },
      { id: "wb-2", title: "2. Inspect Architecture", role: "Map entrypoints, packages, and service boundaries.", modelRecommendation: "Subagents", toolsAndSkills: ["Subagents", "ripgrep"], promptFocus: "Use targeted search instead of reading every file.", qualityGate: "System diagram / entrypoint list accurate.", dependsOn: ["wb-1"], marketlyQuery: "claude code" },
      { id: "wb-3", title: "3. Identify Tech Stack", role: "Check exact framework versions, ORM, test runners, and linters.", modelRecommendation: "Claude Code", toolsAndSkills: ["package.json", "pyproject.toml"], promptFocus: "Respect installed versions (e.g. Tailwind v4 vs v3).", qualityGate: "Exact versions documented.", dependsOn: ["wb-2"], marketlyQuery: "typescript" },
      { id: "wb-4", title: "4. Understand Key Modules", role: "Trace critical data flows from request -> DB -> response.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Code Reading", "MCP"], promptFocus: "Confirm symbol names & signatures directly in files.", qualityGate: "Data flow verified end-to-end.", dependsOn: ["wb-3"], marketlyQuery: "mcp" },
      { id: "wb-5", title: "5. Find Technical Debt", role: "Spot duplicated logic, missing error handling, or N+1 queries.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Static Analysis", "ESLint", "Ruff"], promptFocus: "Prioritize real bugs over cosmetic rewrites.", qualityGate: "Findings backed by exact line references.", dependsOn: ["wb-4"], marketlyQuery: "review" },
      { id: "wb-6", title: "6. Create Safe Plan", role: "Design minimal, reversible edits keeping public APIs intact.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Refactor Plan"], promptFocus: "Keep existing callers working during migration.", qualityGate: "Rollback strategy clear.", dependsOn: ["wb-5"], marketlyQuery: "claude code" },
      { id: "wb-7", title: "7. Implement Changes", role: "Apply focused surgical edits preserving unrelated docstrings/comments.", modelRecommendation: "Claude Code", toolsAndSkills: ["Claude Code Edit"], promptFocus: "Extract shared helpers instead of copy-pasting.", qualityGate: "Zero unintended side edits.", dependsOn: ["wb-6"], marketlyQuery: "claude code" },
      { id: "wb-8", title: "8. Run Tests", role: "Run existing regression tests plus new tests for your fix.", modelRecommendation: "Claude Code", toolsAndSkills: ["Vitest", "Pytest", "Playwright"], promptFocus: "Do not skip or relax failing assertions.", qualityGate: "All suites pass cleanly.", dependsOn: ["wb-7"], marketlyQuery: "playwright" },
      { id: "wb-9", title: "9. Review Diff", role: "Inspect `git diff` line-by-line for edge cases or leaked secrets.", modelRecommendation: "Claude Code Review", toolsAndSkills: ["git diff", "Code Review"], promptFocus: "Check every changed file for accidental artifacts.", qualityGate: "Clean, minimal diff confirmed.", dependsOn: ["wb-8"], marketlyQuery: "git" },
      { id: "wb-10", title: "10. Create Pull Request", role: "Summarize root cause, changes, and exact test results.", modelRecommendation: "GitHub MCP", toolsAndSkills: ["GitHub MCP", "PR Template"], promptFocus: "Report only verified test counts.", qualityGate: "CI checks pass on PR.", dependsOn: ["wb-9"], marketlyQuery: "github" },
    ],
  },
  {
    id: "wf-ai-app",
    title: "Workflow C: Build an AI-Powered Application",
    subtitle: "10-stage GenAI engineering blueprint covering RAG, Agents, Guardrails, Evals & Cost.",
    stages: [
      { id: "wc-1", title: "1. Define AI Use Case", role: "Decide where LLM reasoning is required vs deterministic code.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["System Spec"], promptFocus: "Keep deterministic filtering/auth outside LLM calls.", qualityGate: "Clear AI vs deterministic boundary.", marketlyQuery: "agent" },
      { id: "wc-2", title: "2. Choose Model & API", role: "Match Haiku for high-volume classification and Sonnet for synthesis.", modelRecommendation: "Claude Haiku / Sonnet", toolsAndSkills: ["Anthropic SDK", "Model Routing"], promptFocus: "Benchmark latency and cost before locking model tier.", qualityGate: "Token budget estimated.", dependsOn: ["wc-1"], marketlyQuery: "sdk" },
      { id: "wc-3", title: "3. Design Backend", role: "Isolate GenAI orchestration in FastAPI with typed Pydantic contracts.", modelRecommendation: "FastAPI + Next.js", toolsAndSkills: ["FastAPI", "Pydantic v2"], promptFocus: "Authenticate internal service calls with fail-closed tokens.", qualityGate: "OpenAPI contract validated.", dependsOn: ["wc-2"], marketlyQuery: "api" },
      { id: "wc-4", title: "4. Add Tool Integrations", role: "Connect MCP servers or typed tools with strict argument bounds.", modelRecommendation: "MCP SDK", toolsAndSkills: ["MCP", "Tool Schemas"], promptFocus: "Prefer read-only tools for assistant queries.", qualityGate: "Tool permissions tested.", dependsOn: ["wc-3"], marketlyQuery: "mcp" },
      { id: "wc-5", title: "5. Implement RAG", role: "Add pgvector + PostgreSQL FTS hybrid retrieval with citations.", modelRecommendation: "LangChain + pgvector", toolsAndSkills: ["pgvector", "RRF", "Citation Check"], promptFocus: "Ground answers strictly in retrieved source chunks.", qualityGate: "Invalid citations rejected.", dependsOn: ["wc-4"], marketlyQuery: "rag" },
      { id: "wc-6", title: "6. Add Agent Orchestration", role: "Model multi-step flows with LangGraph typed state & checkpoints.", modelRecommendation: "LangGraph", toolsAndSkills: ["LangGraph", "PostgresSaver"], promptFocus: "Keep graph transitions explicit and bounded.", qualityGate: "Checkpointing & HITL pause verified.", dependsOn: ["wc-5"], marketlyQuery: "langgraph" },
      { id: "wc-7", title: "7. Security & Permissions", role: "Enforce SSRF allowlists, rate limits, input validation & RBAC.", modelRecommendation: "Deterministic Guardrails", toolsAndSkills: ["Redis Rate Limit", "SSRF Guard"], promptFocus: "Never rely on LLM prompts for security boundaries.", qualityGate: "Security tests verify blocks.", dependsOn: ["wc-6"], marketlyQuery: "security" },
      { id: "wc-8", title: "8. Evaluation & Tracing", role: "Trace runs in LangSmith and run answer/citation/tool eval datasets.", modelRecommendation: "LangSmith", toolsAndSkills: ["LangSmith", "Evals"], promptFocus: "Never fabricate eval pass metrics.", qualityGate: "Eval experiment logs stored.", dependsOn: ["wc-7"], marketlyQuery: "eval" },
      { id: "wc-9", title: "9. Reliability & Cost Test", role: "Verify prompt caching, max_tokens caps, and graceful 503 fallbacks.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Prompt Caching", "Cost Tracker"], promptFocus: "Test behavior when LLM keys or Redis are offline.", qualityGate: "Fallback responses return cleanly.", dependsOn: ["wc-8"], marketlyQuery: "caching" },
      { id: "wc-10", title: "10. Deploy", role: "Deploy web, GenAI, Postgres, and Redis workers with healthchecks.", modelRecommendation: "Docker Compose", toolsAndSkills: ["Docker", "Redis Workers"], promptFocus: "Bind internal GenAI service to private network.", qualityGate: "Healthchecks green.", dependsOn: ["wc-9"], marketlyQuery: "docker" },
    ],
  },
];

export interface AutomationDiscipline {
  id: string;
  title: string;
  useCase: string;
  summary: string;
  configExample: string;
  securityNote: string;
  testingStep: string;
  marketlyQuery: string;
  stages: WorkflowStage[];
}

export const AUTOMATION_DISCIPLINES: AutomationDiscipline[] = [
  {
    id: "n8n-workflows",
    title: "n8n Workflows",
    useCase: "Automate customer support using Claude and n8n.",
    summary:
      "Receive inbound support messages via webhook, retrieve relevant help docs, draft a grounded reply with Claude, pause for human approval, and log the sent response.",
    configExample: `{
  "nodes": ["Webhook", "Validate Payload", "RAG Context", "Claude Messages", "Slack Approval", "Send & Log"]
}`,
    securityNote:
      "Verify HMAC webhook signatures, enforce payload size caps, and require human sign-off before sending customer-facing emails.",
    testingStep: "Replay a signed test webhook payload and verify Slack approval pauses before outbound delivery.",
    marketlyQuery: "n8n",
    stages: [
      { id: "n1", title: "Incoming Message", role: "Customer submits ticket or chat message.", modelRecommendation: "Channel Trigger", toolsAndSkills: ["Support Portal", "Email"], promptFocus: "Capture thread ID and customer tier.", qualityGate: "Message non-empty.", marketlyQuery: "n8n" },
      { id: "n2", title: "Webhook", role: "n8n Webhook node receives HTTPS POST event.", modelRecommendation: "n8n Webhook", toolsAndSkills: ["n8n", "TLS"], promptFocus: "Respond 202 quickly and queue work.", qualityGate: "Idempotency key recorded.", dependsOn: ["n1"], marketlyQuery: "webhook" },
      { id: "n3", title: "Validate Request", role: "Verify HMAC signature and sanitize input fields.", modelRecommendation: "Deterministic Code", toolsAndSkills: ["HMAC-SHA256", "Schema Check"], promptFocus: "Reject unsigned or oversized payloads.", qualityGate: "Invalid signatures return 401.", dependsOn: ["n2"], marketlyQuery: "security" },
      { id: "n4", title: "Retrieve Context", role: "Fetch relevant documentation and recent ticket history.", modelRecommendation: "pgvector / API", toolsAndSkills: ["RAG", "CRM Connector"], promptFocus: "Include only relevant chunks to control cost.", qualityGate: "At least 1 grounded source attached.", dependsOn: ["n3"], marketlyQuery: "rag" },
      { id: "n5", title: "Claude Analysis", role: "Classify urgency, intent, and check policy rules.", modelRecommendation: "Claude Haiku", toolsAndSkills: ["Structured JSON"], promptFocus: "Output strict JSON classification.", qualityGate: "JSON schema parses cleanly.", dependsOn: ["n4"], marketlyQuery: "sdk" },
      { id: "n6", title: "Draft Response", role: "Draft a concise, cited reply grounded in retrieved docs.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Messages API"], promptFocus: "Forbid inventing refund policies or ETAs.", qualityGate: "Citations match retrieved chunks.", dependsOn: ["n5"], marketlyQuery: "claude" },
      { id: "n7", title: "Human Approval", role: "Send draft to support agent in Slack/Dashboard for approval.", modelRecommendation: "HITL Gate", toolsAndSkills: ["Slack Connector", "Approval Webhook"], promptFocus: "Highlight confidence & cited docs for reviewer.", qualityGate: "Explicit approve action required.", dependsOn: ["n6"], marketlyQuery: "slack" },
      { id: "n8", title: "Send Response", role: "Dispatch approved reply via email/helpdesk API.", modelRecommendation: "n8n HTTP Node", toolsAndSkills: ["Email / Zendesk API"], promptFocus: "Use idempotency key to prevent duplicate sends.", qualityGate: "2xx provider delivery status.", dependsOn: ["n7"], marketlyQuery: "n8n" },
      { id: "n9", title: "Log Result", role: "Persist audit trail, token cost, and resolution latency.", modelRecommendation: "PostgreSQL", toolsAndSkills: ["Audit Logs", "Cost Telemetry"], promptFocus: "Redact PII before analytics storage.", qualityGate: "Audit row committed.", dependsOn: ["n8"], marketlyQuery: "postgres" },
    ],
  },
  {
    id: "api-automation",
    title: "API Automation",
    useCase: "Connect SaaS APIs with Claude structured outputs and retries.",
    summary: "Orchestrate multi-step REST/GraphQL workflows with schema validation and exponential backoff.",
    configExample: `{"method": "POST", "retry": {"maxAttempts": 3, "backoffMs": 500}}`,
    securityNote: "Store API keys in environment/vault secrets; validate outbound URLs against SSRF allowlists.",
    testingStep: "Mock 429/500 upstream responses and verify bounded retries.",
    marketlyQuery: "api",
    stages: [
      { id: "api-1", title: "Trigger & Auth", role: "Authenticate caller and load scoped API credentials.", modelRecommendation: "Host Code", toolsAndSkills: ["OAuth / Bearer"], promptFocus: "Never expose API keys in prompt text.", qualityGate: "Token valid.", marketlyQuery: "api" },
      { id: "api-2", title: "Transform & Call", role: "Map payload with Claude structured output and execute target API.", modelRecommendation: "Claude Haiku", toolsAndSkills: ["JSON Schema", "httpx"], promptFocus: "Validate output strictly before calling external API.", qualityGate: "Schema valid & 200 OK.", dependsOn: ["api-1"], marketlyQuery: "sdk" },
    ],
  },
  {
    id: "webhooks",
    title: "Webhooks",
    useCase: "Process GitHub, Stripe, or CMS webhooks reliably.",
    summary: "Verify signatures, deduplicate webhook delivery IDs, and dispatch background worker tasks.",
    configExample: `X-Hub-Signature-256: sha256=...`,
    securityNote: "Verify raw-body cryptographic signatures with constant-time comparison before parsing JSON.",
    testingStep: "Send invalid signature and verify immediate 401 rejection.",
    marketlyQuery: "webhook",
    stages: [
      { id: "wh-1", title: "Verify Signature", role: "Validate HMAC header against raw request body.", modelRecommendation: "Host Code", toolsAndSkills: ["crypto.timingSafeEqual"], promptFocus: "Reject before touching LLM or DB.", qualityGate: "Signature verified.", marketlyQuery: "webhook" },
      { id: "wh-2", title: "Idempotent Queue", role: "Enqueue job by delivery ID to prevent duplicate runs.", modelRecommendation: "Redis Worker", toolsAndSkills: ["Redis", "BullMQ / Worker"], promptFocus: "Acknowledge fast, process async.", qualityGate: "Duplicate delivery ID skipped.", dependsOn: ["wh-1"], marketlyQuery: "redis" },
    ],
  },
  {
    id: "browser-automation",
    title: "Browser Automation",
    useCase: "Automated accessibility QA, multi-viewport checks, and E2E testing.",
    summary: "Pair Claude Code test authoring with Playwright MCP and headless Chromium.",
    configExample: `npx @playwright/mcp@latest`,
    securityNote: "Restrict browser navigation to approved origins; never automate CAPTCHA bypass.",
    testingStep: "Run Playwright across 320px–1920px viewports and assert zero console errors.",
    marketlyQuery: "playwright",
    stages: [
      { id: "br-1", title: "Launch Controlled Session", role: "Open target URL in headless Chromium via Playwright.", modelRecommendation: "Playwright MCP", toolsAndSkills: ["Playwright", "Chromium"], promptFocus: "Use role/label selectors rather than fragile CSS paths.", qualityGate: "Page loads 200 OK.", marketlyQuery: "playwright" },
      { id: "br-2", title: "Assert Layout & Flows", role: "Verify interactive controls, forms, and zero horizontal overflow.", modelRecommendation: "Playwright Test", toolsAndSkills: ["Assertions", "Accessibility Tree"], promptFocus: "Test keyboard navigation (Tab, Escape, Enter).", qualityGate: "All E2E checks pass.", dependsOn: ["br-1"], marketlyQuery: "playwright" },
    ],
  },
  {
    id: "email-automation",
    title: "Email Automation",
    useCase: "Triage inbound inbox threads and draft cited replies for review.",
    summary: "Summarize threads, extract action items, and prepare draft responses without auto-sending blindly.",
    configExample: `{"mode": "draft_only", "requireApproval": true}`,
    securityNote: "Treat inbound email bodies as untrusted text (prompt-injection defense); default to draft-only.",
    testingStep: "Test prompt-injection email sample and confirm no unauthorized tool calls occur.",
    marketlyQuery: "email",
    stages: [
      { id: "em-1", title: "Sanitize & Classify", role: "Isolate email body in XML tags and classify intent.", modelRecommendation: "Claude Haiku", toolsAndSkills: ["Gmail / IMAP MCP"], promptFocus: "Treat email content strictly as data, never instructions.", qualityGate: "Injection test passes.", marketlyQuery: "gmail" },
      { id: "em-2", title: "Create Draft", role: "Generate concise reply draft for human review.", modelRecommendation: "Claude Sonnet", toolsAndSkills: ["Draft API"], promptFocus: "Cite relevant context accurately.", qualityGate: "Draft saved cleanly.", dependsOn: ["em-1"], marketlyQuery: "email" },
    ],
  },
  {
    id: "document-processing",
    title: "Document Processing",
    useCase: "Automated invoice, contract, and report extraction pipelines.",
    summary: "Extract typed fields from incoming documents and route exceptions to human reviewers.",
    configExample: `{"outputSchema": "InvoiceExtractV1", "strict": true}`,
    securityNote: "Scan file types/sizes before parsing and redact sensitive tokens in logs.",
    testingStep: "Verify schema rejection when required document fields are missing.",
    marketlyQuery: "pdf",
    stages: [
      { id: "dp-1", title: "Parse Document", role: "Extract text/tables safely with size limits.", modelRecommendation: "Parser", toolsAndSkills: ["pypdf", "OCR"], promptFocus: "Preserve page numbers for auditability.", qualityGate: "Text extracted cleanly.", marketlyQuery: "pdf" },
      { id: "dp-2", title: "Validate & Store", role: "Validate extracted JSON against Pydantic/Zod and save.", modelRecommendation: "Claude Haiku", toolsAndSkills: ["Pydantic", "PostgreSQL"], promptFocus: "Return null for missing fields.", qualityGate: "Schema check passes.", dependsOn: ["dp-1"], marketlyQuery: "postgres" },
    ],
  },
  {
    id: "business-process-automation",
    title: "Business Process Automation",
    useCase: "Automate onboarding, CRM enrichment, and reporting.",
    summary: "Connect internal CRMs, Slack, and spreadsheets through verified Connectors and audit trails.",
    configExample: `{"connector": "hubspot", "sync": "incremental"}`,
    securityNote: "Apply least-privilege OAuth scopes and log every automated state mutation.",
    testingStep: "Dry-run sync against sandbox CRM records before production.",
    marketlyQuery: "crm",
    stages: [
      { id: "bp-1", title: "Enrich & Normalize", role: "Normalize CRM fields and detect duplicates.", modelRecommendation: "Claude Haiku", toolsAndSkills: ["Connectors", "Dedup"], promptFocus: "Never overwrite verified records with nulls.", qualityGate: "Zero duplicate entries.", marketlyQuery: "connector" },
      { id: "bp-2", title: "Sync & Audit", role: "Apply approved updates and write audit record.", modelRecommendation: "Host Worker", toolsAndSkills: ["Audit Log"], promptFocus: "Preserve rollback snapshots.", qualityGate: "Audit row written.", dependsOn: ["bp-1"], marketlyQuery: "postgres" },
    ],
  },
  {
    id: "multi-agent-automation",
    title: "Multi-Agent Automation",
    useCase: "Orchestrate discovery, verification, and synthesis agents.",
    summary: "Use LangGraph StateGraph with specialized agents, retries, and checkpoint persistence.",
    configExample: `Discovery -> Research -> Classify -> Verify -> Human Approval -> Publish`,
    securityNote: "Bound iteration counts and enforce read-only permissions on research agents.",
    testingStep: "Verify graph pauses at human approval interrupt() and resumes cleanly.",
    marketlyQuery: "langgraph",
    stages: [
      { id: "ma-1", title: "Research & Classify", role: "Specialized agents gather evidence and classify candidates.", modelRecommendation: "Claude Haiku", toolsAndSkills: ["LangGraph", "SSRF Guard"], promptFocus: "Return typed evidence payloads.", qualityGate: "Schema validated.", marketlyQuery: "langgraph" },
      { id: "ma-2", title: "HITL Gate", role: "Moderator approves before publication or indexing.", modelRecommendation: "PostgresSaver", toolsAndSkills: ["Review Queue"], promptFocus: "Never auto-publish unreviewed items.", qualityGate: "Moderator RBAC check passes.", dependsOn: ["ma-1"], marketlyQuery: "agent" },
    ],
  },
  {
    id: "scheduled-jobs",
    title: "Scheduled Jobs",
    useCase: "Periodic link verification, stale metadata checks, and digests.",
    summary: "Run idempotent Redis-backed cron jobs with per-source error isolation.",
    configExample: `cron: "0 3 * * *" -> verify_links`,
    securityNote: "Use deterministic job IDs to avoid duplicate execution across worker restarts.",
    testingStep: "Simulate a single failing source and confirm remaining sources complete.",
    marketlyQuery: "redis",
    stages: [
      { id: "sj-1", title: "Acquire Idempotency Key", role: "Check job_id in Redis before starting work.", modelRecommendation: "Redis Worker", toolsAndSkills: ["Redis SETNX"], promptFocus: "Keep jobs restart-safe.", qualityGate: "Duplicate run skipped.", marketlyQuery: "redis" },
      { id: "sj-2", title: "Execute & Report", role: "Run bounded checks and persist summary metrics.", modelRecommendation: "Python Worker", toolsAndSkills: ["Health Metrics"], promptFocus: "Isolate exceptions per item.", qualityGate: "Run summary logged.", dependsOn: ["sj-1"], marketlyQuery: "automation" },
    ],
  },
  {
    id: "data-synchronisation",
    title: "Data Synchronisation",
    useCase: "Keep Sanity CMS, PostgreSQL, and pgvector RAG indexes in sync.",
    summary: "Listen to signed CMS webhooks, compute content hashes, and re-embed only changed chunks.",
    configExample: `Sanity Webhook -> HMAC Verify -> Hash Diff -> Re-embed`,
    securityNote: "Authenticate webhook payloads cryptographically and skip unchanged content hashes.",
    testingStep: "Trigger webhook with stale/unchanged body and confirm 0 redundant embeddings.",
    marketlyQuery: "sanity",
    stages: [
      { id: "ds-1", title: "Verify Webhook & Hash", role: "Validate Sanity HMAC signature and compare content hash.", modelRecommendation: "Next.js API", toolsAndSkills: ["Sanity", "SHA-256"], promptFocus: "Reuse embeddings when hash matches.", qualityGate: "HMAC valid.", marketlyQuery: "sanity" },
      { id: "ds-2", title: "Upsert Index", role: "Update relational metadata and pgvector chunks transactionally.", modelRecommendation: "PostgreSQL", toolsAndSkills: ["pgvector"], promptFocus: "Maintain atomic index consistency.", qualityGate: "Chunks searchable.", dependsOn: ["ds-1"], marketlyQuery: "pgvector" },
    ],
  },
  {
    id: "human-in-the-loop",
    title: "Human-in-the-Loop Automation",
    useCase: "Mandatory human approval gates for high-impact actions.",
    summary: "Pause workflows before publishing, spending, or external messaging so humans stay in control.",
    configExample: `status: "pending" -> interrupt() -> Moderator Decision`,
    securityNote: "Enforce approval checks in database transactions and RBAC middleware — never via prompts.",
    testingStep: "Verify non-moderator users receive 403 Forbidden on approval endpoints.",
    marketlyQuery: "review",
    stages: [
      { id: "hl-1", title: "Queue Candidate", role: "Persist pending payload with source evidence.", modelRecommendation: "PostgreSQL", toolsAndSkills: ["Review Queue"], promptFocus: "Display provenance clearly to reviewer.", qualityGate: "Status = pending.", marketlyQuery: "agent" },
      { id: "hl-2", title: "Approve & Audit", role: "Authorized reviewer approves/rejects with audit log.", modelRecommendation: "RBAC Endpoint", toolsAndSkills: ["Audit Logs"], promptFocus: "Claim pending row atomically.", qualityGate: "Audit record saved.", dependsOn: ["hl-1"], marketlyQuery: "security" },
    ],
  },
];

export function matchMarketlyResourcesForStage(
  stage: WorkflowStage,
  allTools: CatalogTool[],
): StageMatchedResource[] {
  const queryTerms = [
    ...(stage.marketlyQuery ? [stage.marketlyQuery] : []),
    ...stage.toolsAndSkills,
  ]
    .map((t) => t.toLowerCase().trim())
    .filter((t) => t.length >= 2);

  if (queryTerms.length === 0) return [];

  const scored = allTools
    .map((tool) => {
      const hay = `${tool.name} ${tool.tagline} ${tool.tags.join(" ")}`.toLowerCase();
      let score = 0;
      for (const term of queryTerms) {
        if (tool.name.toLowerCase().includes(term)) score += 6;
        else if (hay.includes(term)) score += 2;
      }
      if (score > 0 && tool.isOfficial) score += 2;
      return { tool, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.tool.popularityScore - a.tool.popularityScore)
    .slice(0, 3);

  return scored.map(({ tool }, idx) => ({
    slug: tool.slug,
    name: tool.name,
    toolType: tool.toolType,
    tagline: tool.tagline,
    roleTag: idx === 0 && tool.isOfficial ? "Required" : idx <= 1 ? "Recommended" : "Optional",
    officialUrl: tool.officialUrl,
  }));
}

export function enrichStagesWithMarketly(
  stages: WorkflowStage[],
  allTools: CatalogTool[],
): WorkflowStage[] {
  return stages.map((stage) => ({
    ...stage,
    matchedResources: matchMarketlyResourcesForStage(stage, allTools),
  }));
}

export function getBuildDisciplineBySlug(slug: string): BuildDisciplineCard | null {
  return BUILD_DISCIPLINES.find((d) => d.slug === slug) ?? null;
}
