/**
 * Marketly information architecture: four primary sections, each with its own
 * hierarchical category taxonomy (group -> category).
 *
 * Category names follow the public taxonomy used by claudemarketplaces.com
 * (inspected 2026-12-13) so users can find resources by familiar names; the grouping
 * and keyword rules are Claude Atlas's own. Skills, MCP servers and plugins are
 * classified by deterministic keyword rules (see classify.ts); "Others" is
 * classified by resource type only.
 */
import type { ToolType } from "@/lib/catalog";

export type MarketlySectionId = "skills" | "mcp" | "plugins" | "others";

export interface CategoryDefinition {
  slug: string;
  label: string;
  /** Short phrase completing "Discover {noun} related to ..." */
  topic: string;
  /**
   * Match terms (lower-case). Matched on word-ish boundaries; a trailing "*"
   * allows any alphabetic suffix (e.g. "scrap*" matches scraper, scraping).
   */
  terms: string[];
  /** Terms that only count when they appear in the name or tags (too generic in descriptions). */
  strongOnly?: string[];
}

export interface CategoryGroup {
  slug: string;
  label: string;
  categories: string[];
}

export interface MarketlySection {
  id: MarketlySectionId;
  label: string;
  /** Plural noun used in headings, e.g. "Frontend & UI Code Plugins". */
  noun: string;
  description: string;
  toolTypes: ToolType[];
  groups: CategoryGroup[];
  /** "keywords" = rule-based topic classification; "type" = by resource type. */
  classification: "keywords" | "type";
}

// ---------------------------------------------------------------------------
// Topic categories shared by the keyword-classified sections.
// ---------------------------------------------------------------------------
export const TOPIC_CATEGORIES: Record<string, CategoryDefinition> = {
  "frontend-ui": {
    slug: "frontend-ui",
    label: "Frontend & UI Code",
    topic: "frontend engineering, React, Next.js, UI development and associated tools",
    terms: ["frontend", "front-end", "react", "next.js", "nextjs", "vue", "svelte", "angular", "tailwind", "css", "html", "shadcn", "ui component*", "web app*", "swiftui"],
  },
  "backend-apis": {
    slug: "backend-apis",
    label: "Backend & APIs",
    topic: "backend services, REST and GraphQL APIs, and server-side frameworks",
    terms: ["backend", "back-end", "rest api", "graphql", "fastapi", "express", "django", "flask", "rails", "nestjs", "openapi", "grpc", "microservice*", "server-side", "api design", "api endpoint*"],
  },
  databases: {
    slug: "databases",
    label: "Databases",
    topic: "SQL and NoSQL databases, data stores and query tooling",
    terms: ["database*", "postgres", "postgresql", "mysql", "sqlite", "mongodb", "redis", "supabase", "sql", "prisma", "drizzle", "dynamodb", "neo4j", "clickhouse", "snowflake", "bigquery", "firestore", "pinecone", "qdrant", "cloud-sql", "cloud sql", "alloydb", "spanner", "neon", "vector database"],
  },
  "mobile-apps": {
    slug: "mobile-apps",
    label: "Mobile Apps",
    topic: "iOS, Android and cross-platform mobile development",
    terms: ["ios", "android", "swiftui", "react native", "flutter", "xcode", "mobile app*", "mobile development", "expo"],
  },
  "game-development": {
    slug: "game-development",
    label: "Game Development",
    topic: "game engines and game development workflows",
    terms: ["unity", "unreal", "godot", "game dev*", "game development", "game engine", "roblox", "minecraft"],
  },
  "cli-terminal": {
    slug: "cli-terminal",
    label: "CLI & Terminal",
    topic: "command-line tools, shells and terminal workflows",
    terms: ["cli", "terminal", "shell", "bash", "zsh", "command line", "command-line", "tmux", "powershell"],
  },
  "developer-tools": {
    slug: "developer-tools",
    label: "Developer Tools",
    topic: "IDEs, language servers, code generation and everyday developer tooling",
    terms: ["developer tool*", "dev tool*", "devtools", "ide", "vscode", "vs code", "jetbrains", "language server", "lsp", "code generation", "codebase", "refactor*", "sdk", "npm", "package manager"],
  },
  filesystem: {
    slug: "filesystem",
    label: "Filesystem",
    topic: "local file access, directories and file management",
    terms: ["filesystem", "file system", "file management", "local files", "file operations", "read files", "google drive", "dropbox", "onedrive", "box.com"],
  },
  python: { slug: "python", label: "Python", topic: "Python development", terms: ["python", "django", "fastapi", "flask", "pandas", "pytest", "pydantic", "jupyter"] },
  rust: { slug: "rust", label: "Rust", topic: "Rust development", terms: ["rust", "cargo", "crates.io"] },
  go: { slug: "go", label: "Go", topic: "Go development", terms: ["golang", "go module*", "written in go"] },
  "java-jvm": { slug: "java-jvm", label: "Java & JVM", topic: "Java, Kotlin, Scala and the JVM ecosystem", terms: ["java", "kotlin", "scala", "jvm", "spring boot", "maven", "gradle"] },
  "php-laravel": { slug: "php-laravel", label: "PHP & Laravel", topic: "PHP, Laravel, Symfony and WordPress", terms: ["php", "laravel", "symfony", "wordpress", "drupal"] },
  "dotnet-csharp": { slug: "dotnet-csharp", label: ".NET & C#", topic: ".NET and C# development", terms: [".net", "dotnet", "c#", "csharp", "asp.net", "blazor"] },
  "typescript-javascript": { slug: "typescript-javascript", label: "TypeScript & JavaScript", topic: "TypeScript, JavaScript and Node.js", terms: ["typescript", "javascript", "node.js", "nodejs", "deno", "bun"] },
  "testing-qa": {
    slug: "testing-qa",
    label: "Testing & QA",
    topic: "automated testing, QA and test-driven development",
    terms: ["testing", "test suite*", "unit test*", "e2e", "end-to-end", "qa", "playwright", "cypress", "jest", "vitest", "pytest", "tdd", "test-driven", "test coverage"],
  },
  "code-review-quality": {
    slug: "code-review-quality",
    label: "Code Review & Quality",
    topic: "code review, linting, static analysis and code quality",
    terms: ["code review*", "review code", "pr review*", "pull request review*", "lint", "linting", "linter", "code quality", "static analysis", "clean code", "best practices", "simplif*"],
  },
  debugging: {
    slug: "debugging",
    label: "Debugging",
    topic: "debugging, troubleshooting and root-cause analysis",
    terms: ["debug", "debugging", "debugger", "troubleshoot*", "stack trace*", "root cause", "bug fix*", "error tracking"],
  },
  security: {
    slug: "security",
    label: "Security",
    topic: "application security, vulnerability scanning and secure development",
    terms: ["security", "secure", "vulnerabilit*", "cve", "pentest*", "penetration", "owasp", "threat*", "secrets", "sast", "malware", "encryption", "firewall", "semgrep", "snyk"],
  },
  "git-releases": {
    slug: "git-releases",
    label: "Git & Releases",
    topic: "Git, pull requests, commits and release management",
    terms: ["git", "github", "gitlab", "bitbucket", "pull request*", "commit*", "changelog", "release*", "version control", "branch*"],
  },
  "devops-cloud": {
    slug: "devops-cloud",
    label: "DevOps & Cloud",
    topic: "cloud platforms, infrastructure as code, containers and deployment",
    terms: ["devops", "docker", "kubernetes", "k8s", "terraform", "aws", "gcp", "google cloud", "azure", "cloudflare", "vercel", "netlify", "ci/cd", "deploy*", "helm", "ansible", "serverless", "infrastructure", "firebase", "heroku"],
  },
  "monitoring-observability": {
    slug: "monitoring-observability",
    label: "Monitoring & Observability",
    topic: "logging, metrics, tracing, alerting and incident response",
    terms: ["monitoring", "observability", "logging", "logs", "metrics", "tracing", "sentry", "datadog", "grafana", "prometheus", "alerting", "incident*", "pagerduty", "new relic", "opentelemetry"],
  },
  "ai-agents-llm-apps": {
    slug: "ai-agents-llm-apps",
    label: "AI Agents & LLM Apps",
    topic: "building AI agents and LLM-powered applications",
    terms: ["openai", "anthropic api", "claude api", "agent sdk", "gpt", "langchain", "langgraph", "rag", "embedding*", "prompt engineering", "gemini", "hugging face", "huggingface", "ollama", "machine learning"],
    // Most MCP/plugin descriptions say "for AI agents" or "for LLMs"; only count these in names/tags.
    strongOnly: ["llm*", "ai agent*", "agentic", "agents"],
  },
  "agent-workflow-planning": {
    slug: "agent-workflow-planning",
    label: "Agent Workflow & Planning",
    topic: "planning, task orchestration and multi-step agent workflows",
    terms: ["planning", "plan mode", "orchestrat*", "multi-agent", "subagent*", "sub-agent*", "task management", "task list*", "brainstorm*", "spec-driven", "specification*", "agent workflow*", "workflow orchestration"],
  },
  "memory-context": {
    slug: "memory-context",
    label: "Memory & Context",
    topic: "persistent memory, knowledge graphs and context management",
    terms: ["memory", "context window", "context management", "context engineering", "knowledge graph*", "long-term", "remember*", "recall"],
  },
  "skill-plugin-building": {
    slug: "skill-plugin-building",
    label: "Skill & Plugin Building",
    topic: "authoring Claude skills, plugins and MCP servers",
    terms: ["skill creator", "skill-creator", "create skills", "creating skills", "skill development", "plugin development", "plugin-dev", "mcp builder", "mcp-builder", "build mcp", "creating mcp", "hook development", "authoring"],
  },
  "mcp-servers": {
    slug: "mcp-servers",
    label: "MCP Servers",
    topic: "bundled Model Context Protocol servers",
    terms: ["mcp server*", "model context protocol", "mcp integration*", "mcp tools"],
  },
  "productivity-notes": {
    slug: "productivity-notes",
    label: "Productivity & Notes",
    topic: "notes, tasks, calendars and personal productivity",
    terms: ["productivity", "notion", "obsidian", "notes", "note-taking", "todo*", "calendar", "jira", "linear", "asana", "trello", "confluence", "clickup", "monday.com", "airtable", "reminders"],
  },
  "email-messaging": {
    slug: "email-messaging",
    label: "Email & Messaging",
    topic: "email, chat and team communication",
    terms: ["email", "gmail", "outlook", "slack", "discord", "telegram", "whatsapp", "microsoft teams", "sms", "messaging", "twilio", "intercom"],
  },
  "workflow-automation": {
    slug: "workflow-automation",
    label: "Workflow Automation",
    topic: "no-code automation, webhooks and scheduled workflows",
    terms: ["automation", "automate*", "n8n", "zapier", "make.com", "ifttt", "webhook*", "cron", "scheduled task*", "rpa"],
  },
  "office-files-slides": {
    slug: "office-files-slides",
    label: "Office Files & Slides",
    topic: "PDFs, documents, spreadsheets and presentations",
    terms: ["pdf", "docx", "word document*", "excel", "xlsx", "spreadsheet*", "powerpoint", "pptx", "slides", "google sheets", "google docs", "presentation*"],
  },
  "technical-documentation": {
    slug: "technical-documentation",
    label: "Technical Documentation",
    topic: "technical writing, READMEs and documentation generation",
    terms: ["documentation", "docs", "readme", "api docs", "technical writing", "docstring*", "wiki", "mintlify", "docusaurus"],
  },
  "docs-knowledge-bases": {
    slug: "docs-knowledge-bases",
    label: "Docs & Knowledge Bases",
    topic: "documentation lookup, wikis and knowledge bases",
    terms: ["documentation", "docs", "knowledge base*", "wiki", "confluence", "notion", "library docs", "context7"],
  },
  "browser-automation-scraping": {
    slug: "browser-automation-scraping",
    label: "Browser Automation & Scraping",
    topic: "browser control, web scraping and crawling",
    terms: ["browser*", "puppeteer", "playwright", "selenium", "scrap*", "crawl*", "web automation", "chrome", "headless", "firecrawl", "browserbase"],
  },
  "web-search": {
    slug: "web-search",
    label: "Web Search",
    topic: "web search engines and search APIs",
    terms: ["web search", "search engine*", "google search", "brave search", "bing", "tavily", "exa", "perplexity", "serp*", "duckduckgo", "search api"],
  },
  "data-science-analytics": {
    slug: "data-science-analytics",
    label: "Data Science & Analytics",
    topic: "data analysis, notebooks, visualisation and machine learning",
    terms: ["data analysis", "data analytics", "analytics", "data science", "pandas", "jupyter", "notebook*", "visualization", "visualisation", "chart*", "dashboard*", "statistic*", "dataset*", "business intelligence", "tableau", "looker"],
  },
  "data-analytics": {
    slug: "data-analytics",
    label: "Data & Analytics",
    topic: "data sources, analytics platforms and dashboards",
    terms: ["data analysis", "data analytics", "analytics", "data warehouse", "dataset*", "dashboard*", "chart*", "visualization", "bigquery", "snowflake", "tableau", "looker", "metabase", "posthog", "mixpanel", "google analytics"],
  },
  "research-academic": {
    slug: "research-academic",
    label: "Research & Academic",
    topic: "research, academic papers and scientific literature",
    terms: ["research*", "academic", "paper*", "arxiv", "scholar", "citation*", "literature", "scientific", "pubmed", "zotero"],
  },
  "learning-teaching": {
    slug: "learning-teaching",
    label: "Learning & Teaching",
    topic: "education, tutoring and learning tools",
    terms: ["learning", "teaching", "tutor*", "education*", "course*", "quiz*", "flashcard*", "student*", "lesson*"],
  },
  "design-ui-ux": {
    slug: "design-ui-ux",
    label: "Design & UI/UX",
    topic: "design systems, Figma, UX research and visual design",
    terms: ["design system*", "figma", "ui/ux", "ux", "ui design", "wireframe*", "prototyp*", "canva", "branding", "brand guidelines", "design", "diagram*", "infographic*", "excalidraw", "generative art", "algorithmic art", "ascii art", "p5.js"],
  },
  "animation-motion": {
    slug: "animation-motion",
    label: "Animation & Motion",
    topic: "animation, motion graphics and interactive effects",
    terms: ["animation*", "animate", "motion graphics", "framer motion", "gsap", "lottie", "remotion", "motion design"],
  },
  "3d-cad-modeling": {
    slug: "3d-cad-modeling",
    label: "3D, CAD & Modeling",
    topic: "3D modelling, CAD and rendering",
    terms: ["3d", "blender", "cad", "three.js", "threejs", "autocad", "fusion 360", "openscad", "3d model*", "rendering"],
  },
  "ai-image-video-voice": {
    slug: "ai-image-video-voice",
    label: "AI Image, Video & Voice",
    topic: "generative image, video and voice models",
    terms: ["image generation", "generate images", "text-to-image", "dall-e", "stable diffusion", "midjourney", "flux", "video generation", "text-to-speech", "tts", "voice", "elevenlabs", "speech", "replicate", "fal.ai", "suno", "ai music"],
  },
  "video-audio-editing": {
    slug: "video-audio-editing",
    label: "Video & Audio Editing",
    topic: "video and audio editing, transcription and media processing",
    terms: ["video edit*", "audio edit*", "ffmpeg", "transcri*", "podcast*", "video", "audio", "subtitle*"],
  },
  "music-streaming-news": {
    slug: "music-streaming-news",
    label: "Music, Streaming & News",
    topic: "music services, streaming platforms and news feeds",
    terms: ["music", "spotify", "streaming", "news", "rss", "podcast*", "youtube", "twitch", "soundcloud"],
  },
  "writing-content": {
    slug: "writing-content",
    label: "Writing & Content",
    topic: "writing, editing, copywriting and content creation",
    terms: ["writing", "copywriting", "content creation", "content writing", "blog*", "article*", "essay*", "proofread*", "grammar", "editorial", "storytelling"],
  },
  "marketing-seo-ads": {
    slug: "marketing-seo-ads",
    label: "Marketing, SEO & Ads",
    topic: "marketing, SEO, advertising and campaigns",
    terms: ["marketing", "seo", "advertising", "google ads", "meta ads", "ad campaign*", "campaign*", "growth", "newsletter*", "mailchimp", "semrush", "ahrefs"],
  },
  "social-media": {
    slug: "social-media",
    label: "Social Media",
    topic: "social networks and social media management",
    terms: ["social media", "twitter", "linkedin", "instagram", "facebook", "reddit", "tiktok", "bluesky", "mastodon"],
  },
  "sales-crm": {
    slug: "sales-crm",
    label: "Sales & CRM",
    topic: "sales pipelines and customer relationship management",
    terms: ["crm", "salesforce", "hubspot", "sales", "leads", "lead generation", "pipedrive", "customer success", "zendesk", "attio"],
  },
  "finance-trading": {
    slug: "finance-trading",
    label: "Finance & Trading",
    topic: "finance, accounting, payments and trading",
    terms: ["finance", "financial", "trading", "stock*", "accounting", "invoic*", "payment*", "stripe", "quickbooks", "xero", "banking", "budget*", "tax", "netsuite", "fintech"],
  },
  ecommerce: {
    slug: "ecommerce",
    label: "E-commerce",
    topic: "online stores, product catalogues and commerce platforms",
    terms: ["e-commerce", "ecommerce", "shopify", "woocommerce", "online store", "product catalog*", "amazon seller", "checkout"],
  },
  "web3-crypto": {
    slug: "web3-crypto",
    label: "Web3 & Crypto",
    topic: "blockchain, crypto and web3 development",
    terms: ["crypto*", "blockchain", "web3", "ethereum", "solana", "bitcoin", "nft*", "defi", "smart contract*", "onchain", "on-chain"],
  },
  "business-legal-hr": {
    slug: "business-legal-hr",
    label: "Business, Legal & HR",
    topic: "business operations, legal work, compliance and HR",
    terms: ["legal", "lawyer", "contract*", "hr", "human resources", "recruit*", "hiring", "compliance", "procurement", "business"],
  },
  uncategorized: {
    slug: "uncategorized",
    label: "Not yet categorized",
    topic: "resources whose listing metadata did not match any category rule",
    terms: [],
  },
  "travel-maps": {
    slug: "travel-maps",
    label: "Travel & Maps",
    topic: "maps, geolocation, weather and travel",
    terms: ["travel", "maps", "google maps", "mapbox", "location*", "geocod*", "geolocation", "flight*", "hotel*", "weather", "navigation"],
  },
};

// ---------------------------------------------------------------------------
// "Others" categories, classified strictly by resource type.
// ---------------------------------------------------------------------------
export const TYPE_CATEGORIES: Record<string, { slug: string; label: string; topic: string; toolTypes: ToolType[] }> = {
  connectors: { slug: "connectors", label: "Connectors", topic: "connectors that bridge Claude to external services", toolTypes: ["connector"] },
  "sdks-apis": { slug: "sdks-apis", label: "SDKs & APIs", topic: "SDKs and client libraries for programmatic integration", toolTypes: ["sdk"] },
  frameworks: { slug: "frameworks", label: "Frameworks", topic: "frameworks for building AI applications", toolTypes: ["framework"] },
  agents: { slug: "agents", label: "Agents", topic: "autonomous and semi-autonomous agents", toolTypes: ["agent"] },
  workflows: { slug: "workflows", label: "Workflows", topic: "reusable multi-step workflows", toolTypes: ["workflow"] },
  templates: { slug: "templates", label: "Templates", topic: "starter templates and project scaffolds", toolTypes: ["template"] },
  repositories: { slug: "repositories", label: "Repositories", topic: "source repositories in the Claude ecosystem", toolTypes: ["repository"] },
  documentation: { slug: "documentation", label: "Documentation", topic: "official documentation pages and references", toolTypes: ["documentation"] },
  courses: { slug: "courses", label: "Courses", topic: "courses and structured learning material", toolTypes: ["course"] },
};

const SHARED_GROUPS = {
  quality: { slug: "quality", label: "Quality" },
  ship: { slug: "ship", label: "Ship" },
  ai: { slug: "ai-agents", label: "AI & Agents" },
  productivity: { slug: "productivity", label: "Productivity & Knowledge" },
  data: { slug: "data-research", label: "Data & Research" },
  creative: { slug: "creative-media", label: "Creative & Media" },
  business: { slug: "business", label: "Business & Growth" },
};

const MORE_GROUP: CategoryGroup = { slug: "more", label: "More", categories: ["uncategorized"] };

/**
 * Upstream registry tags that are themselves categories (e.g. the category field
 * of anthropics/claude-plugins-official). An exact tag match is a strong signal.
 */
export const TAG_CATEGORY_ALIASES: Record<string, string> = {
  development: "developer-tools",
  productivity: "productivity-notes",
  database: "databases",
  monitoring: "monitoring-observability",
  security: "security",
  design: "design-ui-ux",
  deployment: "devops-cloud",
  testing: "testing-qa",
  learning: "learning-teaching",
  automation: "workflow-automation",
};

export const MARKETLY_SECTIONS: Record<MarketlySectionId, MarketlySection> = {
  skills: {
    id: "skills",
    label: "Skills",
    noun: "Skills",
    description:
      "Searchable marketplace of Claude Code Agent Skills (SKILL.md packages) and compatible development skills.",
    toolTypes: ["skill"],
    classification: "keywords",
    groups: [
      { slug: "code", label: "Code", categories: ["frontend-ui", "backend-apis", "databases", "mobile-apps", "game-development", "cli-terminal", "developer-tools"] },
      { slug: "languages", label: "Languages", categories: ["python", "rust", "go", "java-jvm", "php-laravel", "dotnet-csharp", "typescript-javascript"] },
      { ...SHARED_GROUPS.quality, categories: ["testing-qa", "code-review-quality", "debugging", "security"] },
      { ...SHARED_GROUPS.ship, categories: ["git-releases", "devops-cloud", "monitoring-observability"] },
      { ...SHARED_GROUPS.ai, categories: ["ai-agents-llm-apps", "agent-workflow-planning", "memory-context", "skill-plugin-building"] },
      { ...SHARED_GROUPS.productivity, categories: ["productivity-notes", "email-messaging", "workflow-automation", "office-files-slides", "technical-documentation", "browser-automation-scraping"] },
      { ...SHARED_GROUPS.data, categories: ["data-science-analytics", "research-academic", "learning-teaching"] },
      { ...SHARED_GROUPS.creative, categories: ["design-ui-ux", "animation-motion", "3d-cad-modeling", "ai-image-video-voice", "video-audio-editing", "writing-content"] },
      { ...SHARED_GROUPS.business, categories: ["marketing-seo-ads", "social-media", "sales-crm", "finance-trading", "web3-crypto", "business-legal-hr"] },
      MORE_GROUP,
    ],
  },
  mcp: {
    id: "mcp",
    label: "MCP Servers",
    noun: "MCP Servers",
    description:
      "Directory of Model Context Protocol servers that connect Claude and other MCP clients to tools and data.",
    toolTypes: ["mcp"],
    classification: "keywords",
    groups: [
      { slug: "code", label: "Code", categories: ["databases", "developer-tools", "filesystem", "mobile-apps", "game-development"] },
      { ...SHARED_GROUPS.quality, categories: ["testing-qa", "security"] },
      { ...SHARED_GROUPS.ship, categories: ["devops-cloud", "monitoring-observability", "git-releases"] },
      { ...SHARED_GROUPS.ai, categories: ["ai-agents-llm-apps", "memory-context"] },
      { ...SHARED_GROUPS.productivity, categories: ["productivity-notes", "email-messaging", "workflow-automation", "docs-knowledge-bases", "browser-automation-scraping", "web-search"] },
      { ...SHARED_GROUPS.data, categories: ["data-analytics", "research-academic", "learning-teaching"] },
      { ...SHARED_GROUPS.creative, categories: ["design-ui-ux", "3d-cad-modeling", "ai-image-video-voice", "video-audio-editing", "music-streaming-news"] },
      { ...SHARED_GROUPS.business, categories: ["marketing-seo-ads", "social-media", "sales-crm", "finance-trading", "ecommerce", "web3-crypto", "business-legal-hr", "travel-maps"] },
      MORE_GROUP,
    ],
  },
  plugins: {
    id: "plugins",
    label: "Plugins",
    noun: "Plugins",
    description:
      "Directory of Claude Code plugins and developer integrations that bundle commands, skills, hooks and MCP servers.",
    toolTypes: ["plugin"],
    classification: "keywords",
    groups: [
      { slug: "code", label: "Code", categories: ["frontend-ui", "backend-apis", "databases", "mobile-apps", "game-development", "cli-terminal", "developer-tools"] },
      { ...SHARED_GROUPS.quality, categories: ["testing-qa", "code-review-quality", "security"] },
      { ...SHARED_GROUPS.ship, categories: ["git-releases", "devops-cloud", "monitoring-observability"] },
      { ...SHARED_GROUPS.ai, categories: ["ai-agents-llm-apps", "agent-workflow-planning", "memory-context", "skill-plugin-building", "mcp-servers"] },
      { ...SHARED_GROUPS.productivity, categories: ["productivity-notes", "email-messaging", "workflow-automation", "office-files-slides", "technical-documentation", "browser-automation-scraping"] },
      { ...SHARED_GROUPS.data, categories: ["data-science-analytics", "research-academic", "learning-teaching"] },
      { ...SHARED_GROUPS.creative, categories: ["design-ui-ux", "animation-motion", "3d-cad-modeling", "ai-image-video-voice", "video-audio-editing", "writing-content"] },
      { ...SHARED_GROUPS.business, categories: ["marketing-seo-ads", "social-media", "sales-crm", "finance-trading", "ecommerce", "web3-crypto", "business-legal-hr"] },
      MORE_GROUP,
    ],
  },
  others: {
    id: "others",
    label: "Others",
    noun: "Resources",
    description:
      "Connectors, agents, workflows, SDKs, frameworks, templates, repositories, documentation and courses from the wider Claude ecosystem.",
    toolTypes: ["connector", "sdk", "framework", "agent", "workflow", "template", "repository", "documentation", "course"],
    classification: "type",
    groups: [
      { slug: "integrations", label: "Integrations", categories: ["connectors", "sdks-apis", "frameworks"] },
      { slug: "agents-automation", label: "Agents & Automation", categories: ["agents", "workflows", "templates"] },
      { slug: "code", label: "Code", categories: ["repositories"] },
      { slug: "learning", label: "Learning", categories: ["documentation", "courses"] },
    ],
  },
};

export const MARKETLY_SECTION_ORDER: MarketlySectionId[] = ["skills", "mcp", "plugins", "others"];

export function isMarketlySectionId(value: string): value is MarketlySectionId {
  return (MARKETLY_SECTION_ORDER as string[]).includes(value);
}

export function sectionForToolType(toolType: ToolType): MarketlySectionId {
  if (toolType === "skill") return "skills";
  if (toolType === "mcp") return "mcp";
  if (toolType === "plugin") return "plugins";
  return "others";
}

export interface CategoryInfo {
  slug: string;
  label: string;
  topic: string;
}

export function getCategoryInfo(section: MarketlySection, slug: string): CategoryInfo | null {
  const inSection = section.groups.some((g) => g.categories.includes(slug));
  if (!inSection) return null;
  const def = section.classification === "type" ? TYPE_CATEGORIES[slug] : TOPIC_CATEGORIES[slug];
  return def ? { slug: def.slug, label: def.label, topic: def.topic } : null;
}

export function findGroupForCategory(section: MarketlySection, categorySlug: string): CategoryGroup | null {
  return section.groups.find((g) => g.categories.includes(categorySlug)) ?? null;
}
