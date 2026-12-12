export interface OfficialExternalResource {
  name: string;
  url: string;
  category: string;
  contains: string;
  whoShouldUse: string;
}

export interface ClaudeProductEntry {
  slug: string;
  name: string;
  group: "Core Products" | "Agent & Extension Primitives" | "Platform & Learning Resources";
  availabilityNote: string;
  tagline: string;
  whatItIs: string;
  problemSolved: string;
  whoShouldUse: string;
  importantFeatures: string[];
  practicalUseCases: string[];
  howItWorks: string[];
  gettingStartedSteps: string[];
  officialUrl: string;
  docsUrl: string;
  academyCourseSlug?: string;
  toolKeywords: string[];
  videoKeywords: string[];
}

export const OFFICIAL_EXTERNAL_RESOURCES: OfficialExternalResource[] = [
  {
    name: "Claude Platform Documentation",
    url: "https://platform.claude.com/docs/en/home",
    category: "API & Platform Reference",
    contains:
      "Messages API reference, prompt caching, structured outputs, extended thinking, citations, batch processing, and Bedrock/Vertex deployment guides.",
    whoShouldUse: "Backend engineers, GenAI architects, and teams building production LLM services.",
  },
  {
    name: "Claude Code Documentation",
    url: "https://code.claude.com/docs/en/",
    category: "Agentic Coding CLI",
    contains:
      "Installation guides, CLAUDE.md conventions, Agent Skills, Hooks, Subagents, Code Review, MCP wiring, and Agent SDK guides.",
    whoShouldUse: "Software engineers using Claude Code in terminals, VS Code, JetBrains, or CI.",
  },
  {
    name: "Claude Academy",
    url: "https://academy.claude.com/",
    category: "Official Curriculum",
    contains:
      "Structured courses covering Claude 101, AI Fluency, Claude Code in Action, Claude Cowork, Agent Skills, Subagents, and MCP.",
    whoShouldUse: "Beginners, educators, knowledge workers, and developers seeking structured coursework.",
  },
  {
    name: "Claude Cookbook",
    url: "https://github.com/anthropics/claude-cookbooks",
    category: "Executable Recipes",
    contains:
      "Open-source Jupyter notebooks and code samples showing tool use, RAG pipelines, classification, multimodal analysis, and citations.",
    whoShouldUse: "Builders who prefer copy-ready Python examples tested against Anthropic APIs.",
  },
  {
    name: "Claude Marketplace",
    url: "https://claude.com/marketplace",
    category: "Connectors & Plugins",
    contains:
      "Verified first-party and partner integrations connecting Figma, Canva, GitHub, Asana, Google Workspace, and development tools.",
    whoShouldUse: "Claude Web, Desktop, and enterprise workspace teams adding safe app integrations.",
  },
  {
    name: "Anthropic Engineering Blog",
    url: "https://www.anthropic.com/engineering",
    category: "Engineering Articles",
    contains:
      "Research-backed engineering posts on building effective agents, multi-agent research systems, contextual retrieval, and harness design.",
    whoShouldUse: "Systems engineers designing evals, context architectures, and agent harnesses.",
  },
  {
    name: "Anthropic GitHub Organization",
    url: "https://github.com/anthropics",
    category: "Open-Source SDKs & Specs",
    contains:
      "Official Python/TypeScript/Go/C#/Ruby/Java SDKs, Agent SDK, official plugins repository, and open Skills specifications.",
    whoShouldUse: "Developers auditing source code, installing SDKs, or contributing community tools.",
  },
  {
    name: "Claude Help Center",
    url: "https://support.claude.com/",
    category: "Product Help & Billing",
    contains:
      "Account security, Workspace Projects, Connectors setup, Claude Desktop instructions, Teams/Enterprise administration, and troubleshooting.",
    whoShouldUse: "Individual subscribers, workspace admins, and non-technical teams using Claude.",
  },
];

export const CLAUDE_PRODUCTS: ClaudeProductEntry[] = [
  {
    slug: "claude",
    name: "Claude",
    group: "Core Products",
    availabilityNote: "Generally available (Web, Desktop, iOS/Android)",
    tagline: "Anthropic's flagship AI workspace for reasoning, writing, coding, and visual collaboration.",
    whatItIs:
      "The primary conversational workspace spanning Claude.ai on web, native desktop apps, and mobile clients with Projects, Artifacts, and Connectors.",
    problemSolved:
      "Replaces scattered single-turn chat prompts with persistent project context, interactive UI/document previews (Artifacts), and scoped tool access.",
    whoShouldUse:
      "Engineers, researchers, writers, designers, and teams needing long-context synthesis and interactive outputs.",
    importantFeatures: [
      "Projects with shared knowledge files and custom instructions",
      "Artifacts for live React, SVG, HTML, and Mermaid rendering",
      "Connectors for Google Workspace, GitHub, Figma, and Canva",
    ],
    practicalUseCases: [
      "Drafting architecture proposals with grounded internal specs",
      "Prototyping visual UI mockups or diagrams inside Artifacts",
      "Synthesizing multi-document research cleanly",
    ],
    howItWorks: [
      "Loads custom project instructions and uploaded reference files into structured context.",
      "Invokes connected MCP or web Connectors only when explicitly permitted by the user.",
      "Streams structured markdown or interactive Artifact previews safely in sandboxed frames.",
    ],
    gettingStartedSteps: [
      "Create a Project with clear scope instructions instead of repeating background context.",
      "Attach only relevant files to keep context windows sharp and affordable.",
      "Review generated Artifacts and external tool actions carefully before exporting.",
    ],
    officialUrl: "https://claude.ai/",
    docsUrl: "https://support.claude.com/",
    academyCourseSlug: "academy-claude-101",
    toolKeywords: ["claude", "connector", "project"],
    videoKeywords: ["claude", "fundamentals", "thinking"],
  },
  {
    slug: "claude-cowork",
    name: "Claude Cowork",
    group: "Core Products",
    availabilityNote: "Productized in Claude Desktop (availability varies by plan/OS)",
    tagline: "Agentic desktop workflow automation tailored for knowledge workers across local folders and apps.",
    whatItIs:
      "A desktop task-execution capability bringing multi-step file organization, spreadsheet synthesis, and sandboxed workflow automation to non-developers inside Claude Desktop.",
    problemSolved:
      "Eliminates manual copy-paste orchestration across local documents, spreadsheets, and multi-app research tasks without requiring terminal comfort.",
    whoShouldUse:
      "Operations leads, analysts, researchers, writers, and product teams delegating multi-file desktop workflows.",
    importantFeatures: [
      "Goal-oriented multi-step task decomposition inside Claude Desktop",
      "Scoped folder access with explicit permission boundaries",
      "Combines local file transforms with connected apps (Google Drive, Slack, docs)",
    ],
    practicalUseCases: [
      "Organizing uncategorized research folders and summarizing findings into spreadsheets",
      "Preparing recurring operational reports from local CSV/PDF exports",
      "Drafting structured deliverables with repeatable desktop Skills",
    ],
    howItWorks: [
      "User grants scoped access to a target directory or connected workspace.",
      "Cowork plans the sequence of file reads, transformations, and checks inside a sandbox.",
      "Produces deliverables locally while honoring explicit user confirmation for impactful edits.",
    ],
    gettingStartedSteps: [
      "Start with a clearly bounded single folder rather than your whole home directory.",
      "Complete the official 'Introduction to Claude Cowork' course on Claude Academy.",
      "Review generated spreadsheets/summaries before sharing externally.",
    ],
    officialUrl: "https://academy.claude.com/courses/introduction-to-claude-cowork",
    docsUrl: "https://academy.claude.com/courses/introduction-to-claude-cowork",
    academyCourseSlug: "academy-introduction-to-claude-cowork",
    toolKeywords: ["cowork", "skill", "desktop"],
    videoKeywords: ["claude", "agent", "workflow"],
  },
  {
    slug: "claude-code",
    name: "Claude Code",
    group: "Core Products",
    availabilityNote: "Generally available CLI, IDE extensions, and web workflows",
    tagline: "Agentic command-line and IDE engineering assistant that edits repositories, runs tests, and integrates MCP.",
    whatItIs:
      "Anthropic's agentic coding tool running natively in your terminal, IDE, and CI/CD pipelines to inspect codebases, propose plans, apply multi-file edits, and verify builds.",
    problemSolved:
      "Bridges the gap between chat snippets and real repository work where dependencies span database schemas, backend handlers, frontend UI, and automated tests.",
    whoShouldUse: "Software engineers, DevOps engineers, and technical leads working in real Git repositories.",
    importantFeatures: [
      "CLAUDE.md persistent repository architecture memory",
      "Native support for Skills, Plugins, Hooks, Subagents, and MCP servers",
      "Permission modes distinguishing read-only exploration from file writes and shell commands",
    ],
    practicalUseCases: [
      "Test-driven feature implementation and cross-stack debugging",
      "Database migration authoring and CI failure diagnosis",
      "Automating repeatable pull-request checks and refactors",
    ],
    howItWorks: [
      "Reads CLAUDE.md and directory structure without requiring full manual context uploads.",
      "Executes bounded Read, Grep, Glob, Edit, and Bash tools through an interactive permission model.",
      "Supports deterministic lifecycle Hooks (`PreToolUse`, `PostToolUse`) and Subagents.",
    ],
    gettingStartedSteps: [
      "Install Claude Code following the official Quickstart at code.claude.com.",
      "Create a concise root CLAUDE.md listing build, lint, test commands, and safety invariants.",
      "Keep edits verifiable by pairing every change with unit or E2E test execution.",
    ],
    officialUrl: "https://code.claude.com/docs/en/",
    docsUrl: "https://code.claude.com/docs/en/overview",
    academyCourseSlug: "academy-claude-code-in-action",
    toolKeywords: ["claude code", "claude-code", "plugin"],
    videoKeywords: ["claude code", "mastering claude code"],
  },
  {
    slug: "claude-code-review",
    name: "Claude Code Review",
    group: "Core Products",
    availabilityNote: "Official Claude Code & GitHub Action capability",
    tagline: "Automated pull request and security diff auditing inside GitHub and local workflows.",
    whatItIs:
      "Dedicated automated review workflows (both GitHub Actions and local `/code-review` workflows) built on Claude Code to catch security bugs, logic regressions, and constraint mismatches in PR diffs.",
    problemSolved:
      "Catches subtle authorization flaws, injection risks, and uncovered edge cases before human reviewers spend time on mechanical diff triage.",
    whoShouldUse: "Engineering teams managing high-velocity pull requests on GitHub or CI.",
    importantFeatures: [
      "Diff-aware security and correctness inspection",
      "Configurable review rules and cost controls",
      "Pairs with `anthropics/claude-code-security-review` and official PR plugins",
    ],
    practicalUseCases: [
      "Flagging SQL/SSRF/auth regressions automatically on every pull request",
      "Validating schema migrations match ORM definitions before merge",
    ],
    howItWorks: [
      "Triggers on pull request events via GitHub Actions or local git diff commands.",
      "Reads modified files and adjacent tests within configured token/cost budgets.",
      "Posts inline review annotations scoped strictly to high-confidence findings.",
    ],
    gettingStartedSteps: [
      "Inspect the official Code Review Setup and Costs guides at code.claude.com.",
      "Configure clear scope exclusions (`lockfiles`, generated assets) to avoid wasted tokens.",
    ],
    officialUrl: "https://code.claude.com/docs/en/code-review",
    docsUrl: "https://code.claude.com/docs/en/code-review-setup",
    academyCourseSlug: "academy-claude-code-in-action",
    toolKeywords: ["code review", "pr review", "security-review"],
    videoKeywords: ["claude code", "eval", "agent"],
  },
  {
    slug: "claude-platform",
    name: "Claude Platform & API",
    group: "Platform & Learning Resources",
    availabilityNote: "Generally available (`platform.claude.com` + AWS Bedrock + GCP Vertex AI)",
    tagline: "Developer API, Workbench Console, prompt caching, citations, and cloud deployments.",
    whatItIs:
      "Anthropic's commercial developer platform combining the Messages API, Claude Console workbench, Batch API, Token Counting, Prompt Caching, Extended Thinking, and Managed Cloud integrations.",
    problemSolved:
      "Gives application developers deterministic JSON schemas, lower-cost prompt caching, citation grounding, and enterprise compliance across cloud providers.",
    whoShouldUse: "Full-stack engineers, GenAI product teams, and platform architects.",
    importantFeatures: [
      "Prompt Caching (`cache_control: { type: 'ephemeral' }`) to cut latency and repeat prefix costs",
      "Structured Outputs & Strict Tool Use schemas",
      "Multi-cloud portability across direct API, AWS Bedrock, and Google Cloud Vertex AI",
    ],
    practicalUseCases: [
      "Grounded RAG assistants emitting verifiable citations",
      "Asynchronous Batch classification & extraction pipelines",
      "Enterprise internal copilots with IAM/WIF auth",
    ],
    howItWorks: [
      "Applications invoke `/v1/messages` via official SDKs or cloud provider endpoints.",
      "Static system prompts and tool schemas sit behind cache breakpoints for reuse.",
      "Responses return structured stop reasons and granular token usage accounting.",
    ],
    gettingStartedSteps: [
      "Complete 'Claude Platform 101' on Claude Academy.",
      "Use the Claude Atlas /build utility to test cache-friendly request payloads.",
    ],
    officialUrl: "https://platform.claude.com/docs/en/home",
    docsUrl: "https://platform.claude.com/docs/en/build-with-claude/overview",
    academyCourseSlug: "academy-claude-platform-101",
    toolKeywords: ["anthropic-doc", "api", "prompt-caching"],
    videoKeywords: ["claude", "context", "rag"],
  },
  {
    slug: "claude-console",
    name: "Claude Console",
    group: "Platform & Learning Resources",
    availabilityNote: "Web workbench at platform.claude.com (requires developer account)",
    tagline: "Interactive prompt workbench, test dataset evaluator, and API key/cost governance console.",
    whatItIs:
      "Anthropic's browser workbench for testing system prompts, generating evaluation test cases, inspecting token usage, and managing organization workspaces.",
    problemSolved:
      "Prevents blind prompt tweaking in application code by letting builders compare prompt iterations against structured test suites before shipping.",
    whoShouldUse: "Prompt engineers, GenAI developers, and engineering managers tracking spend.",
    importantFeatures: [
      "Prompt generator and multi-variable prompt templates",
      "Side-by-side prompt evaluation matrix",
      "Workspace API keys, spending caps, and usage telemetry",
    ],
    practicalUseCases: [
      "Iterating system prompts before exporting code snippets to Python/TypeScript",
      "Running regression comparisons across Haiku vs. Sonnet models",
    ],
    howItWorks: [
      "Constructs versioned prompt templates inside workspaces with API key scoping.",
      "Evaluates candidate prompts across tabular variable inputs before production rollout.",
    ],
    gettingStartedSteps: [
      "Review 'Prompt Engineering' and 'Introduction to Evals' guides in official docs.",
      "Export finalized message structures directly into official Python or TypeScript SDKs.",
    ],
    officialUrl: "https://platform.claude.com/",
    docsUrl: "https://platform.claude.com/docs/en/home",
    academyCourseSlug: "academy-introduction-to-evals",
    toolKeywords: ["evals", "prompt", "anthropic-doc"],
    videoKeywords: ["eval", "judge", "traces"],
  },
  {
    slug: "claude-managed-agents",
    name: "Claude Managed Agents",
    group: "Agent & Extension Primitives",
    availabilityNote: "Hosted Claude Platform infrastructure (check official docs for workspace availability)",
    tagline: "Server-side managed sessions, execution harnesses, and sandboxed containers for long-horizon agents.",
    whatItIs:
      "Hosted agent runtime primitives on the Claude Platform separating durable session logs, model execution harnesses, and secure isolated sandboxes.",
    problemSolved:
      "Removes the undifferentiated heavy lifting of building custom container sandboxes, checkpoint recovery, and session state stores for multi-hour agent tasks.",
    whoShouldUse: "Backend teams shipping autonomous multi-step agents without managing bespoke container fleets.",
    importantFeatures: [
      "Durable append-only Session logs decoupling state from harness execution",
      "Managed sandbox environment for safe file manipulation and code execution",
      "Built-in checkpoint recovery and multi-turn orchestration hooks",
    ],
    practicalUseCases: [
      "Long-horizon research and synthesis agents",
      "Hosted code-analysis and automated triage agents",
    ],
    howItWorks: [
      "Separates Session (append-only log), Harness (model loop & tool dispatch), and Sandbox (isolated compute).",
      "Clients resume or inspect durable sessions via API without losing state if containers restart.",
    ],
    gettingStartedSteps: [
      "Read Anthropic's engineering guidance on long-running agent harnesses before adopting.",
      "Define strict tool boundaries and human approval hooks on irreversible actions.",
    ],
    officialUrl: "https://platform.claude.com/docs/en/home",
    docsUrl: "https://www.anthropic.com/engineering",
    academyCourseSlug: "academy-building-effective-human-agent-teams",
    toolKeywords: ["managed", "agent", "langgraph"],
    videoKeywords: ["agent", "harness", "subagents"],
  },
  {
    slug: "claude-agent-sdk",
    name: "Claude Agent SDK",
    group: "Agent & Extension Primitives",
    availabilityNote: "Open source (Python `claude-agent-sdk` & TypeScript `@anthropic-ai/claude-agent-sdk`)",
    tagline: "Programmatic Python & TypeScript SDKs exposing Claude Code's agent loop, MCP wiring, subagents, and hooks.",
    whatItIs:
      "Official Anthropic SDK libraries enabling applications to run Claude Code's production agent loop, tool execution, session storage, file checkpointing, and MCP integrations via code.",
    problemSolved:
      "Eliminates re-implementing custom bash/edit/retry/compaction tool loops when embedding agentic coding or research inside products.",
    whoShouldUse: "Backend & platform developers embedding custom Claude agents in Python or TypeScript services.",
    importantFeatures: [
      "Streaming & single-mode execution with structured JSON outputs",
      "Programmatic Hooks, Subagents, Custom Tools, Permissions & Cost Tracking",
      "Native MCP server mounting across stdio and remote transports",
    ],
    practicalUseCases: [
      "CI bots, internal repository auditors, and domain-specific dev assistants",
      "Multi-agent backend workers with strict tool allowlists",
    ],
    howItWorks: [
      "Wraps Claude Code's core loop in typed Python and TypeScript APIs.",
      "Emits structured tool events, usage counts, and session checkpoints to your host app.",
    ],
    gettingStartedSteps: [
      "Inspect both official SDK repositories (`anthropics/claude-agent-sdk-python` and `claude-agent-sdk-typescript`).",
      "Read the official Quickstart and Permissions guides in Claude Code Docs.",
    ],
    officialUrl: "https://code.claude.com/docs/en/agent-sdk/overview",
    docsUrl: "https://code.claude.com/docs/en/agent-sdk/quickstart",
    academyCourseSlug: "academy-building-with-the-claude-api",
    toolKeywords: ["agent-sdk", "sdk"],
    videoKeywords: ["agent", "subagents", "mcp"],
  },
  {
    slug: "claude-plugins",
    name: "Claude Plugins",
    group: "Agent & Extension Primitives",
    availabilityNote: "Generally available in Claude Code (`anthropics/claude-plugins-official`)",
    tagline: "Shareable extension packages bundling slash commands, Skills, Hooks, Agents, and `.mcp.json` configs.",
    whatItIs:
      "Modular extension bundles (installed via `/plugin install`) packaging team conventions, custom Skills, lifecycle Hooks, and pre-configured MCP servers.",
    problemSolved:
      "Prevents every engineer on a team from manually wiring the same MCP configs, scripts, and skills per project.",
    whoShouldUse: "Engineering teams standardizing workflows across repositories.",
    importantFeatures: [
      "Declarative manifest (`.claude-plugin/plugin.json`) + bundled skills, commands & MCPs",
      "Supports official Anthropic directory and audited community plugin registries",
    ],
    practicalUseCases: [
      "Standardizing security code review (`code-review`, `hookify`) across orgs",
      "One-command onboarding for internal dev tools and MCP integrations",
    ],
    howItWorks: [
      "Claude Code reads plugin manifests and selectively mounts declared skills, commands, hooks, and MCP servers.",
    ],
    gettingStartedSteps: [
      "Browse audited official plugins in `/discover?type=plugin`.",
      "Always audit a plugin's `.mcp.json` and hook scripts before enabling in sensitive repos.",
    ],
    officialUrl: "https://github.com/anthropics/claude-plugins-official",
    docsUrl: "https://code.claude.com/docs/en/agent-sdk/plugins",
    toolKeywords: ["plugin", "code-review", "hookify"],
    videoKeywords: ["skill", "plugin", "claude code"],
  },
  {
    slug: "agent-skills",
    name: "Agent Skills",
    group: "Agent & Extension Primitives",
    availabilityNote: "Open standard across Claude Code, Claude Desktop & portable agents",
    tagline: "Portable `SKILL.md` instruction packages using progressive disclosure to keep context lean.",
    whatItIs:
      "A lightweight open specification (`SKILL.md` + optional scripts/assets) where agents inspect tiny YAML metadata summaries first and load full workflow instructions only on demand.",
    problemSolved:
      "Prevents bloating every prompt with 10,000 tokens of domain playbooks that are only needed for occasional specialized tasks.",
    whoShouldUse: "Engineers, designers, writers, and automation architects packaging repeatable procedures.",
    importantFeatures: [
      "Progressive 3-level disclosure (metadata -> instructions -> bundled resources)",
      "Cross-tool portability across Claude Code, Claude Desktop, n8n, and agent harnesses",
    ],
    practicalUseCases: [
      "Encoding repo test/migration playbooks or creative storyboard style guides",
      "Sharing domain workflows safely across engineering and n8n agents",
    ],
    howItWorks: [
      "Host loads ~100-token `name` + `description` frontmatter for routing.",
      "When triggered, injects full Markdown steps and scoped `allowed-tools`.",
    ],
    gettingStartedSteps: [
      "Try our interactive SKILL.md Structure Explorer in `/build`.",
      "Take 'Introduction to Agent Skills' on Claude Academy.",
    ],
    officialUrl: "https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview",
    docsUrl: "https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices",
    academyCourseSlug: "academy-introduction-to-agent-skills",
    toolKeywords: ["skill", "skills"],
    videoKeywords: ["skill", "teach your agent", "claude skills"],
  },
  {
    slug: "mcp",
    name: "Model Context Protocol (MCP)",
    group: "Agent & Extension Primitives",
    availabilityNote: "Open standard (`modelcontextprotocol.io`)",
    tagline: "Standardized protocol connecting Claude to databases, repositories, browsers, and SaaS APIs cleanly.",
    whatItIs:
      "An open JSON-RPC protocol defining Tools, Resources, and Prompts so any MCP-compatible host (Claude Desktop, Claude Code, custom agents) can talk safely to any MCP server.",
    problemSolved:
      "Replaces brittle one-off glue code between N AI models and M data tools with a single composable interface and explicit security boundaries.",
    whoShouldUse: "Software engineers, platform teams, and automation builders.",
    importantFeatures: [
      "Supports local stdio subprocesses and Streamable HTTP remote servers",
      "Separates Tools (model actions), Resources (read-only context), and Prompts",
    ],
    practicalUseCases: [
      "Read-only PostgreSQL introspection, Playwright QA, GitHub PR automation, and Docs search",
    ],
    howItWorks: [
      "Host discovers declared schemas from an MCP server, forwards model tool calls under user permissions, and returns structured results.",
    ],
    gettingStartedSteps: [
      "Generate a valid `.mcp.json` using the `/build` MCP Config Generator.",
      "Browse official servers in `/discover?type=mcp` and watch the full MCP workshop video.",
    ],
    officialUrl: "https://modelcontextprotocol.io/",
    docsUrl: "https://platform.claude.com/docs/en/agents-and-tools/remote-mcp-servers",
    academyCourseSlug: "academy-introduction-to-model-context-protocol",
    toolKeywords: ["mcp", "modelcontextprotocol"],
    videoKeywords: ["mcp", "model context protocol"],
  },
  {
    slug: "subagents",
    name: "Subagents",
    group: "Agent & Extension Primitives",
    availabilityNote: "Supported in Claude Code, Agent SDK, and multi-agent architectures",
    tagline: "Task-scoped subagents with isolated context windows preventing reasoning drift over long workflows.",
    whatItIs:
      "Delegated child agents configured with dedicated system prompts, scoped tool sets, and clean context windows reporting distilled results back to the parent coordinator.",
    problemSolved:
      "Prevents long-horizon context pollution where 50 raw file reads or failed tool outputs degrade a coordinator agent's reasoning.",
    whoShouldUse: "Engineers building multi-step codebase research, verification, or parallel review pipelines.",
    importantFeatures: [
      "Fresh isolated context per subtask",
      "Restrictable read-only tool permissions (e.g. Read/Grep without Edit/Write)",
    ],
    practicalUseCases: [
      "Parallel security/architecture review across microservices",
      "Deep codebase exploration without filling the parent session window",
    ],
    howItWorks: [
      "Coordinator delegates a focused brief to a subagent, which executes independently and returns a concise structured summary.",
    ],
    gettingStartedSteps: [
      "Complete 'Introduction to Subagents' on Claude Academy.",
      "Watch LangChain's technical talk on why subagents prevent context degradation.",
    ],
    officialUrl: "https://code.claude.com/docs/en/agent-sdk/subagents",
    docsUrl: "https://code.claude.com/docs/en/agent-sdk/subagents",
    academyCourseSlug: "academy-introduction-to-subagents",
    toolKeywords: ["subagent", "agent"],
    videoKeywords: ["subagents", "worse over time"],
  },
  {
    slug: "hooks",
    name: "Claude Code Hooks",
    group: "Agent & Extension Primitives",
    availabilityNote: "Generally available in Claude Code & Agent SDK",
    tagline: "Deterministic lifecycle scripts (`PreToolUse`, `PostToolUse`) enforcing formatting, policy, and safety.",
    whatItIs:
      "User-configured shell, HTTP, or handler hooks executed deterministically by Claude Code at lifecycle boundaries—independent of probabilistic LLM compliance.",
    problemSolved:
      "Guarantees security policies (blocking protected files, running ESLint/Prettier after edits, logging actions) execute every time rather than relying on prompt reminders.",
    whoShouldUse: "Developers and security leads enforcing guardrails in Claude Code.",
    importantFeatures: [
      "Deterministic exit-code blocking on `PreToolUse`",
      "Post-edit formatting, typecheck triggers, and audit logging",
    ],
    practicalUseCases: [
      "Blocking edits to `.env` or production secrets",
      "Auto-running `ruff` / `eslint` right after code edits",
    ],
    howItWorks: [
      "Host intercepts tool lifecycle events, invokes the hook handler with structured JSON, and blocks or annotates execution cleanly.",
    ],
    gettingStartedSteps: [
      "Explore `plugin-hookify` and the official Agent SDK Hooks reference.",
    ],
    officialUrl: "https://code.claude.com/docs/en/agent-sdk/hooks",
    docsUrl: "https://code.claude.com/docs/en/agent-sdk/hooks",
    toolKeywords: ["hook", "hookify"],
    videoKeywords: ["claude code", "guardrail", "harness"],
  },
  {
    slug: "connectors",
    name: "Connectors",
    group: "Agent & Extension Primitives",
    availabilityNote: "Available in Claude Web & Desktop (`claude.com/marketplace`)",
    tagline: "Turnkey integrations linking Claude to Figma, Canva, Asana, Atlassian, Gmail, and enterprise tools.",
    whatItIs:
      "Pre-built remote integrations hosted in the Claude Marketplace allowing non-developers and teams to connect SaaS tools into Claude conversations securely.",
    problemSolved:
      "Lets product, design, and operations teams pull live issues, design specs, or workspace documents into Claude without deploying custom servers.",
    whoShouldUse: "Designers, PMs, operations teams, and Claude workspace users.",
    importantFeatures: [
      "OAuth-scoped third-party integrations via Claude Marketplace",
      "Covers Figma, Canva, Asana, Atlassian, Gmail, and more",
    ],
    practicalUseCases: [
      "Turning Figma frames into component specifications",
      "Syncing design briefs and project trackers cleanly",
    ],
    howItWorks: [
      "Authorized OAuth/remote MCP bridge surfaces SaaS read/write actions to Claude with explicit user approval.",
    ],
    gettingStartedSteps: [
      "Browse official connectors indexed in `/discover?type=connector`.",
    ],
    officialUrl: "https://claude.com/marketplace",
    docsUrl: "https://support.claude.com/",
    toolKeywords: ["connector", "figma", "canva", "asana"],
    videoKeywords: ["mcp", "tools", "n8n"],
  },
  {
    slug: "claude-academy",
    name: "Claude Academy",
    group: "Platform & Learning Resources",
    availabilityNote: "Public curriculum portal (`academy.claude.com`)",
    tagline: "Anthropic's structured online curriculum for AI Fluency, Claude Code, MCP, Cowork, and APIs.",
    whatItIs:
      "Official course platform hosting 30+ free educational modules ranging from non-technical AI Fluency to advanced MCP and Claude API engineering.",
    problemSolved:
      "Gives learners an authoritative starting point vetted by Anthropic instead of sorting through outdated blog posts.",
    whoShouldUse: "Students, educators, builders, and teams adopting Claude.",
    importantFeatures: [
      "Role-specific Fluency tracks (Builders, Educators, Scientists, Creative Work)",
      "Hands-on technical tracks (`Claude Code in Action`, `Introduction to MCP`, `Tool Use`)",
    ],
    practicalUseCases: [
      "Team onboarding and structured AI Engineering upskilling",
    ],
    howItWorks: [
      "Claude Atlas indexes public Academy course metadata and deep-links straight to the official lessons.",
    ],
    gettingStartedSteps: [
      "Explore all indexed courses on `/learn` and `/discover?type=course`.",
    ],
    officialUrl: "https://academy.claude.com/",
    docsUrl: "https://academy.claude.com/",
    academyCourseSlug: "academy-ai-fluency-for-builders",
    toolKeywords: ["academy", "course"],
    videoKeywords: ["academy", "claude", "claude code"],
  },
  {
    slug: "claude-cookbook",
    name: "Claude Cookbook & Developer Blog",
    group: "Platform & Learning Resources",
    availabilityNote: "Open source (`anthropics/claude-cookbooks` & `anthropic.com/engineering`)",
    tagline: "Official Python/Jupyter implementation recipes alongside deep engineering articles on agents and RAG.",
    whatItIs:
      "Anthropic's repository of end-to-end executable notebooks (`claude-cookbooks`) paired with long-form architectural guides on the Engineering Blog.",
    problemSolved:
      "Turns high-level API features (citations, contextual retrieval, evals, tool use) into inspected, reproducible code recipes.",
    whoShouldUse: "Applied AI engineers building RAG, evaluation suites, or agent workflows.",
    importantFeatures: [
      "MIT-licensed Jupyter recipes across tool use, multimodal, RAG, and prompt caching",
      "Engineering deep dives on harness design, context retrieval, and subagents",
    ],
    practicalUseCases: [
      "Adopting proven contextual retrieval and citation patterns",
    ],
    howItWorks: [
      "Browse 30 official indexed Cookbook notebooks inside Claude Atlas and launch directly on GitHub.",
    ],
    gettingStartedSteps: [
      "Search `Cookbook:` inside `/discover` or inspect official docs links.",
    ],
    officialUrl: "https://github.com/anthropics/claude-cookbooks",
    docsUrl: "https://www.anthropic.com/engineering",
    toolKeywords: ["cookbook", "template"],
    videoKeywords: ["rag", "eval", "agent"],
  },
];

export function getClaudeProductBySlug(slug: string): ClaudeProductEntry | null {
  return CLAUDE_PRODUCTS.find((p) => p.slug === slug) ?? null;
}
