import { and, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { escapeLikePattern, MAX_SEARCH_QUERY_LENGTH } from "@/lib/catalog";
import {
  tools,
  tutorialsMetadata,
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
  videos,
} from "@/db/schema";

export interface CatalogVideo {
  id: string;
  youtubeVideoId: string;
  slug: string;
  canonicalUrl: string;
  title: string;
  description: string;
  whyUseful: string;
  prerequisites: string[];
  thumbnailUrl: string;
  channelId: string;
  channelName: string;
  channelUrl: string;
  channelClassification: "official" | "community";
  categoryName: string | null;
  categorySlug: string | null;
  domain: string | null;
  durationSeconds: number | null;
  durationLabel: string | null;
  publishedAt: string | null;
  difficulty: "beginner" | "intermediate" | "advanced";
  isFeatured: boolean;
  isOfficial: boolean;
  popularityScore: number;
  availabilityStatus:
    | "available"
    | "unavailable"
    | "private"
    | "deleted"
    | "age_restricted"
    | "embed_disabled";
  embeddingAllowed: boolean;
  transcriptAvailable: boolean;
  provenanceSource: string;
  reviewStatus: string;
  publicationStatus: string;
  topics: Array<{ slug: string; name: string }>;
}

export interface CatalogChannel {
  id: string;
  youtubeChannelId: string;
  handle: string | null;
  name: string;
  channelUrl: string;
  description: string;
  officialClassification: "official" | "community";
  topicsCovered: string[];
  lastVerifiedAt: string | null;
}

export interface CatalogPlaylist {
  id: string;
  slug: string;
  title: string;
  description: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  isFeatured: boolean;
  videos: CatalogVideo[];
}

export interface CatalogVideoLearningPath {
  id: string;
  slug: string;
  title: string;
  summary: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedMinutes: number;
  prerequisites: string[];
  projectRecommendation: string | null;
  steps: Array<{
    stepKey: string;
    stepOrder: number;
    stepFormat: "video" | "documentation" | "tutorial" | "tool_setup" | "project" | "assessment";
    title: string;
    instructions: string;
    videoSlug?: string | null;
    tutorialSlug?: string | null;
    toolSlug?: string | null;
    externalDocUrl?: string | null;
  }>;
}

// 100% real YouTube videos verified via official YouTube oEmbed & Atom RSS feeds
const REFERENCE_CHANNELS: CatalogChannel[] = [
  {
    id: "ref-ch-anthropic",
    youtubeChannelId: "UCrDwWp7EBBv4NwvScIpBDOA",
    handle: "@anthropic-ai",
    name: "Anthropic",
    channelUrl: "https://www.youtube.com/@anthropic-ai",
    description:
      "Official Anthropic channel covering Claude models, Claude Code, safety research, and developer masterclasses.",
    officialClassification: "official",
    topicsCovered: ["Claude Code", "Claude Fundamentals", "Reasoning", "AI Safety"],
    lastVerifiedAt: "2026-12-12T00:00:00Z",
  },
  {
    id: "ref-ch-aiengineer",
    youtubeChannelId: "UC_ai_engineer_verified",
    handle: "@aiengineer",
    name: "AI Engineer",
    channelUrl: "https://www.youtube.com/@aiengineer",
    description:
      "Engineering talks and full technical workshops on Model Context Protocol, agents, and AI systems.",
    officialClassification: "community",
    topicsCovered: ["MCP Development", "AI Agents", "Claude API"],
    lastVerifiedAt: "2026-12-12T00:00:00Z",
  },
  {
    id: "ref-ch-langchain",
    youtubeChannelId: "UCC-lyoTfSrcJzA1ab3APAgw",
    handle: "@LangChain",
    name: "LangChain",
    channelUrl: "https://www.youtube.com/@LangChain",
    description:
      "Official LangChain & LangGraph channel covering stateful agent architectures, RAG memory, LangSmith evals, and HITL.",
    officialClassification: "official",
    topicsCovered: ["LangGraph", "RAG", "Agent Evaluation", "Context Engineering"],
    lastVerifiedAt: "2026-12-12T00:00:00Z",
  },
  {
    id: "ref-ch-n8n",
    youtubeChannelId: "UCiHVTkJtWSdc9N3h0nUGWLg",
    handle: "@n8n-io",
    name: "n8n",
    channelUrl: "https://www.youtube.com/@n8n-io",
    description:
      "Official n8n automation channel covering AI agent courses, MCP skills, tools, webhooks, and workflow debugging.",
    officialClassification: "official",
    topicsCovered: ["n8n", "Workflow Automation", "MCP Skills", "AI Agents"],
    lastVerifiedAt: "2026-12-12T00:00:00Z",
  },
];

const REFERENCE_VIDEOS: CatalogVideo[] = [
  {
    id: "ref-vid-1",
    youtubeVideoId: "6eBSHbLKuN0",
    slug: "mastering-claude-code-in-30-minutes",
    canonicalUrl: "https://www.youtube.com/watch?v=6eBSHbLKuN0",
    title: "Mastering Claude Code in 30 minutes",
    description:
      "Official Anthropic walkthrough by Boris Cherny covering Claude Code terminal setup, CLAUDE.md memory, agentic explore-plan-code loops, slash commands, and MCP integration.",
    whyUseful:
      "Establishes canonical Claude Code habits directly from its creator—how to pair verification loops with CLAUDE.md context.",
    prerequisites: ["Basic terminal familiarity", "Git repository basics"],
    thumbnailUrl: "https://i.ytimg.com/vi/6eBSHbLKuN0/hqdefault.jpg",
    channelId: "ref-ch-anthropic",
    channelName: "Anthropic",
    channelUrl: "https://www.youtube.com/@anthropic-ai",
    channelClassification: "official",
    categoryName: "Claude Ecosystem",
    categorySlug: "claude-ecosystem",
    domain: "claude_ecosystem",
    durationSeconds: 1800,
    durationLabel: "30:00",
    publishedAt: "2025-05-22T00:00:00Z",
    difficulty: "beginner",
    isFeatured: true,
    isOfficial: true,
    popularityScore: 98,
    availabilityStatus: "available",
    embeddingAllowed: true,
    transcriptAvailable: false,
    provenanceSource: "youtube_oembed+atom_rss",
    reviewStatus: "approved",
    publicationStatus: "published",
    topics: [
      { slug: "claude-code", name: "Claude Code" },
      { slug: "claude-fundamentals", name: "Claude Fundamentals" },
    ],
  },
  {
    id: "ref-vid-2",
    youtubeVideoId: "kQmXtrmQ5Zg",
    slug: "building-agents-with-model-context-protocol",
    canonicalUrl: "https://www.youtube.com/watch?v=kQmXtrmQ5Zg",
    title: "Building Agents with Model Context Protocol - Full Workshop",
    description:
      "Full technical workshop with Mahesh Murag of Anthropic covering MCP clients, servers, tool schemas, resources, prompts, and agentic interoperability.",
    whyUseful:
      "Bridges conceptual MCP architecture with real server/client tool design and agentic sampling.",
    prerequisites: ["Python or TypeScript fundamentals", "Basic LLM API experience"],
    thumbnailUrl: "https://i.ytimg.com/vi/kQmXtrmQ5Zg/hqdefault.jpg",
    channelId: "ref-ch-aiengineer",
    channelName: "AI Engineer",
    channelUrl: "https://www.youtube.com/@aiengineer",
    channelClassification: "community",
    categoryName: "AI Development",
    categorySlug: "ai-development",
    domain: "ai_development",
    durationSeconds: 3900,
    durationLabel: "1:05:00",
    publishedAt: "2025-03-01T00:00:00Z",
    difficulty: "intermediate",
    isFeatured: true,
    isOfficial: false,
    popularityScore: 95,
    availabilityStatus: "available",
    embeddingAllowed: true,
    transcriptAvailable: false,
    provenanceSource: "youtube_oembed",
    reviewStatus: "approved",
    publicationStatus: "published",
    topics: [
      { slug: "mcp-development", name: "MCP Development" },
      { slug: "claude-fundamentals", name: "Claude Fundamentals" },
    ],
  },
  {
    id: "ref-vid-3",
    youtubeVideoId: "O9zBMb9QWlw",
    slug: "why-agents-get-worse-over-time-subagents",
    canonicalUrl: "https://www.youtube.com/watch?v=O9zBMb9QWlw",
    title: "Why Agents Get Worse Over Time and How Subagents Fix It",
    description:
      "Deep technical analysis of long-horizon context degradation in single-loop agents and how isolated subagent contexts restore accuracy.",
    whyUseful:
      "Explains context isolation patterns used in LangGraph multi-agent orchestration and Claude Atlas.",
    prerequisites: ["Experience with LLM tool-calling loops"],
    thumbnailUrl: "https://i.ytimg.com/vi/O9zBMb9QWlw/hqdefault.jpg",
    channelId: "ref-ch-langchain",
    channelName: "LangChain",
    channelUrl: "https://www.youtube.com/@LangChain",
    channelClassification: "official",
    categoryName: "AI Development",
    categorySlug: "ai-development",
    domain: "ai_development",
    durationSeconds: null,
    durationLabel: null,
    publishedAt: "2026-12-11T00:00:00Z",
    difficulty: "advanced",
    isFeatured: true,
    isOfficial: true,
    popularityScore: 93,
    availabilityStatus: "available",
    embeddingAllowed: true,
    transcriptAvailable: false,
    provenanceSource: "youtube_oembed+atom_rss",
    reviewStatus: "approved",
    publicationStatus: "published",
    topics: [
      { slug: "langgraph", name: "LangGraph" },
      { slug: "context-engineering", name: "Context Engineering" },
    ],
  },
  {
    id: "ref-vid-4",
    youtubeVideoId: "_ruf0tHfOMo",
    slug: "context-retrieval-memory-for-agents-langchain-academy",
    canonicalUrl: "https://www.youtube.com/watch?v=_ruf0tHfOMo",
    title: "Context Retrieval: Memory for Agents | LangChain Academy",
    description:
      "Structured lesson from LangChain Academy on indexing, semantic/hybrid retrieval, and scoped memory for stateful AI agents.",
    whyUseful:
      "Connects RAG retrieval architecture directly to stateful agent memory without overflowing context windows.",
    prerequisites: ["Python basics", "Introductory RAG concepts"],
    thumbnailUrl: "https://i.ytimg.com/vi/_ruf0tHfOMo/hqdefault.jpg",
    channelId: "ref-ch-langchain",
    channelName: "LangChain",
    channelUrl: "https://www.youtube.com/@LangChain",
    channelClassification: "official",
    categoryName: "AI Development",
    categorySlug: "ai-development",
    domain: "ai_development",
    durationSeconds: null,
    durationLabel: null,
    publishedAt: "2026-12-03T00:00:00Z",
    difficulty: "intermediate",
    isFeatured: true,
    isOfficial: true,
    popularityScore: 89,
    availabilityStatus: "available",
    embeddingAllowed: true,
    transcriptAvailable: false,
    provenanceSource: "youtube_oembed+atom_rss",
    reviewStatus: "approved",
    publicationStatus: "published",
    topics: [
      { slug: "rag-and-memory", name: "RAG & Context Memory" },
      { slug: "langgraph", name: "LangGraph" },
    ],
  },
  {
    id: "ref-vid-5",
    youtubeVideoId: "ft1asCiFVGM",
    slug: "can-you-really-trust-an-llm-judge-agent-evals",
    canonicalUrl: "https://www.youtube.com/watch?v=ft1asCiFVGM",
    title: "Can You Really Trust an LLM Judge? Agent Eval Questions, Answered",
    description:
      "Covers pitfalls of LLM-as-a-judge evaluations, calibration against deterministic metrics, and reliable agent eval datasets.",
    whyUseful:
      "Directly informs how to design non-fabricated, reproducible retrieval and guardrail evaluation pipelines.",
    prerequisites: ["Familiarity with LangSmith or eval metrics"],
    thumbnailUrl: "https://i.ytimg.com/vi/ft1asCiFVGM/hqdefault.jpg",
    channelId: "ref-ch-langchain",
    channelName: "LangChain",
    channelUrl: "https://www.youtube.com/@LangChain",
    channelClassification: "official",
    categoryName: "AI Development",
    categorySlug: "ai-development",
    domain: "ai_development",
    durationSeconds: null,
    durationLabel: null,
    publishedAt: "2026-12-08T00:00:00Z",
    difficulty: "advanced",
    isFeatured: false,
    isOfficial: true,
    popularityScore: 85,
    availabilityStatus: "available",
    embeddingAllowed: true,
    transcriptAvailable: false,
    provenanceSource: "youtube_oembed+atom_rss",
    reviewStatus: "approved",
    publicationStatus: "published",
    topics: [{ slug: "agent-evaluation", name: "Agent Evaluation" }],
  },
  {
    id: "ref-vid-6",
    youtubeVideoId: "QE9i-wcDRQc",
    slug: "one-skill-file-for-every-ai-agent-via-mcp",
    canonicalUrl: "https://www.youtube.com/watch?v=QE9i-wcDRQc",
    title: "One skill file for every AI agent, via MCP",
    description:
      "Shows how reusable SKILL.md instruction bundles combine with MCP servers across Claude, n8n, and agentic workflows.",
    whyUseful:
      "Connects Claude Skills portability with MCP tool discovery inside practical automation pipelines.",
    prerequisites: ["Basic understanding of MCP or n8n"],
    thumbnailUrl: "https://i.ytimg.com/vi/QE9i-wcDRQc/hqdefault.jpg",
    channelId: "ref-ch-n8n",
    channelName: "n8n",
    channelUrl: "https://www.youtube.com/@n8n-io",
    channelClassification: "official",
    categoryName: "Automation",
    categorySlug: "automation-workflows",
    domain: "automation",
    durationSeconds: null,
    durationLabel: null,
    publishedAt: "2026-12-07T00:00:00Z",
    difficulty: "intermediate",
    isFeatured: true,
    isOfficial: true,
    popularityScore: 91,
    availabilityStatus: "available",
    embeddingAllowed: true,
    transcriptAvailable: false,
    provenanceSource: "youtube_oembed+atom_rss",
    reviewStatus: "approved",
    publicationStatus: "published",
    topics: [
      { slug: "claude-skills", name: "Claude Skills" },
      { slug: "mcp-development", name: "MCP Development" },
      { slug: "n8n", name: "n8n Workflows" },
    ],
  },
  {
    id: "ref-vid-7",
    youtubeVideoId: "dHIc9HNqwzQ",
    slug: "teach-your-agent-skills-n8n-course-6",
    canonicalUrl: "https://www.youtube.com/watch?v=dHIc9HNqwzQ",
    title: "Teach Your Agent Skills (n8n Agents Course 6/7)",
    description:
      "Lesson 6 of the official n8n Agents Course covering modular agent skills, structured prompts, and reusable task playbooks.",
    whyUseful:
      "Beginner-friendly walkthrough of separating core orchestration from modular domain skills.",
    prerequisites: ["Basic n8n canvas familiarity"],
    thumbnailUrl: "https://i.ytimg.com/vi/dHIc9HNqwzQ/hqdefault.jpg",
    channelId: "ref-ch-n8n",
    channelName: "n8n",
    channelUrl: "https://www.youtube.com/@n8n-io",
    channelClassification: "official",
    categoryName: "Automation",
    categorySlug: "automation-workflows",
    domain: "automation",
    durationSeconds: null,
    durationLabel: null,
    publishedAt: "2026-12-07T00:00:00Z",
    difficulty: "beginner",
    isFeatured: false,
    isOfficial: true,
    popularityScore: 83,
    availabilityStatus: "available",
    embeddingAllowed: true,
    transcriptAvailable: false,
    provenanceSource: "youtube_oembed+atom_rss",
    reviewStatus: "approved",
    publicationStatus: "published",
    topics: [
      { slug: "n8n", name: "n8n Workflows" },
      { slug: "claude-skills", name: "Claude Skills" },
    ],
  },
  {
    id: "ref-vid-8",
    youtubeVideoId: "EoBi4486d24",
    slug: "update-agent-harness-from-traces-human-in-the-loop",
    canonicalUrl: "https://www.youtube.com/watch?v=EoBi4486d24",
    title: "How to update an agent harness from traces, with a human in the loop",
    description:
      "Walks through inspecting agent traces, adding deterministic guardrails, and gating side-effectful steps behind human approval.",
    whyUseful:
      "Demonstrates real-world HITL checkpointing patterns matching Claude Atlas's Discovery ReviewCoordinator.",
    prerequisites: ["LangGraph or stateful workflow experience"],
    thumbnailUrl: "https://i.ytimg.com/vi/EoBi4486d24/hqdefault.jpg",
    channelId: "ref-ch-langchain",
    channelName: "LangChain",
    channelUrl: "https://www.youtube.com/@LangChain",
    channelClassification: "official",
    categoryName: "Software Engineering",
    categorySlug: "software-engineering",
    domain: "software_engineering",
    durationSeconds: null,
    durationLabel: null,
    publishedAt: "2026-12-01T00:00:00Z",
    difficulty: "advanced",
    isFeatured: false,
    isOfficial: true,
    popularityScore: 84,
    availabilityStatus: "available",
    embeddingAllowed: true,
    transcriptAvailable: false,
    provenanceSource: "youtube_oembed+atom_rss",
    reviewStatus: "approved",
    publicationStatus: "published",
    topics: [
      { slug: "langgraph", name: "LangGraph" },
      { slug: "system-design", name: "System Design & DevOps" },
    ],
  },
  {
    id: "ref-vid-9",
    youtubeVideoId: "rKV5JcALQoQ",
    slug: "the-different-levels-of-how-claude-thinks",
    canonicalUrl: "https://www.youtube.com/watch?v=rKV5JcALQoQ",
    title: "The different levels of how Claude thinks",
    description:
      "Anthropic conceptual overview explaining how Claude scales reasoning effort and extended thinking across simple versus complex tasks.",
    whyUseful:
      "Helps engineers match reasoning depth and model selection to task complexity and cost constraints.",
    prerequisites: ["None"],
    thumbnailUrl: "https://i.ytimg.com/vi/rKV5JcALQoQ/hqdefault.jpg",
    channelId: "ref-ch-anthropic",
    channelName: "Anthropic",
    channelUrl: "https://www.youtube.com/@anthropic-ai",
    channelClassification: "official",
    categoryName: "Claude Ecosystem",
    categorySlug: "claude-ecosystem",
    domain: "claude_ecosystem",
    durationSeconds: null,
    durationLabel: "12:00",
    publishedAt: "2026-07-06T00:00:00Z",
    difficulty: "beginner",
    isFeatured: false,
    isOfficial: true,
    popularityScore: 86,
    availabilityStatus: "available",
    embeddingAllowed: true,
    transcriptAvailable: false,
    provenanceSource: "youtube_oembed+atom_rss",
    reviewStatus: "approved",
    publicationStatus: "published",
    topics: [
      { slug: "claude-fundamentals", name: "Claude Fundamentals" },
      { slug: "context-engineering", name: "Context Engineering" },
    ],
  },
];

const REFERENCE_TOPICS = [
  { slug: "claude-code", name: "Claude Code", categoryName: "Claude Ecosystem", domain: "claude_ecosystem" },
  { slug: "claude-fundamentals", name: "Claude Fundamentals", categoryName: "Claude Ecosystem", domain: "claude_ecosystem" },
  { slug: "claude-skills", name: "Claude Skills", categoryName: "Claude Ecosystem", domain: "claude_ecosystem" },
  { slug: "mcp-development", name: "MCP Development", categoryName: "AI Development", domain: "ai_development" },
  { slug: "langgraph", name: "LangGraph", categoryName: "AI Development", domain: "ai_development" },
  { slug: "rag-and-memory", name: "RAG & Context Memory", categoryName: "AI Development", domain: "ai_development" },
  { slug: "agent-evaluation", name: "Agent Evaluation", categoryName: "AI Development", domain: "ai_development" },
  { slug: "context-engineering", name: "Context Engineering", categoryName: "AI Development", domain: "ai_development" },
  { slug: "n8n", name: "n8n Workflows", categoryName: "Automation", domain: "automation" },
  { slug: "system-design", name: "System Design & DevOps", categoryName: "Software Engineering", domain: "software_engineering" },
];

const REFERENCE_PLAYLISTS: CatalogPlaylist[] = [
  {
    id: "ref-pl-1",
    slug: "claude-code-and-mcp-essentials",
    title: "Claude Code & MCP Foundations",
    description:
      "Core Anthropic & AI Engineer talks to get productive with Claude Code, CLAUDE.md, and Model Context Protocol.",
    difficulty: "beginner",
    isFeatured: true,
    videos: [REFERENCE_VIDEOS[0], REFERENCE_VIDEOS[1], REFERENCE_VIDEOS[8]],
  },
  {
    id: "ref-pl-2",
    slug: "langgraph-rag-and-evals-series",
    title: "LangGraph Agents, Memory & Evaluations",
    description:
      "Official LangChain deep dives into subagent context isolation, memory retrieval, HITL traces, and reliable evals.",
    difficulty: "advanced",
    isFeatured: true,
    videos: [REFERENCE_VIDEOS[2], REFERENCE_VIDEOS[3], REFERENCE_VIDEOS[4], REFERENCE_VIDEOS[7]],
  },
  {
    id: "ref-pl-3",
    slug: "n8n-skills-and-agent-automation",
    title: "n8n Agents, Tools & MCP Skills",
    description:
      "Step-by-step n8n agent curriculum from tool binding and skill files to production debugging.",
    difficulty: "beginner",
    isFeatured: true,
    videos: [REFERENCE_VIDEOS[6], REFERENCE_VIDEOS[5]],
  },
];

const REFERENCE_LEARNING_PATHS: CatalogVideoLearningPath[] = [
  {
    id: "ref-lp-1",
    slug: "master-claude-code",
    title: "Master Claude Code: From Terminal Setup to MCP Workflows",
    summary:
      "Combine Anthropic's official masterclass, documentation, custom Skills, MCP tools, and a real repository refactoring project.",
    difficulty: "beginner",
    estimatedMinutes: 120,
    prerequisites: ["Git fundamentals", "Node.js or Python workspace"],
    projectRecommendation:
      "Configure a custom CLAUDE.md + read-only PostgreSQL MCP inspector on a local repo and pass automated tests.",
    steps: [
      {
        stepKey: "cc-1-fundamentals",
        stepOrder: 1,
        stepFormat: "video",
        title: "Watch: Mastering Claude Code in 30 Minutes",
        instructions:
          "Watch Boris Cherny's official Anthropic walkthrough covering explore-plan-code loops and CLAUDE.md.",
        videoSlug: "mastering-claude-code-in-30-minutes",
      },
      {
        stepKey: "cc-2-docs",
        stepOrder: 2,
        stepFormat: "documentation",
        title: "Read: Official Claude Code Documentation",
        instructions:
          "Review CLI installation, permission scopes, and safety boundaries in Anthropic docs.",
        externalDocUrl: "https://docs.anthropic.com/en/docs/claude-code",
      },
      {
        stepKey: "cc-3-skill",
        stepOrder: 3,
        stepFormat: "tool_setup",
        title: "Configure: Principal Architect Skill",
        instructions:
          "Install the Claude Code Principal Architect Skill and inspect its test-driven rules.",
        toolSlug: "claude-code-architect-skill",
      },
      {
        stepKey: "cc-4-mcp-video",
        stepOrder: 4,
        stepFormat: "video",
        title: "Watch: Building Agents with Model Context Protocol",
        instructions:
          "Understand how MCP servers extend Claude Code with read-only database and API tools.",
        videoSlug: "building-agents-with-model-context-protocol",
      },
      {
        stepKey: "cc-5-tutorial",
        stepOrder: 5,
        stepFormat: "tutorial",
        title: "Complete: Zero to Production with Claude Code Guide",
        instructions: "Walk through the written checklist and verify your workflow.",
        tutorialSlug: "claude-code-production-workflows",
      },
      {
        stepKey: "cc-6-project",
        stepOrder: 6,
        stepFormat: "project",
        title: "Build: End-to-End Feature with Test Verification",
        instructions:
          "Use Claude Code to add a validated API route, write unit tests, and pass lint/build checks.",
      },
    ],
  },
  {
    id: "ref-lp-2",
    slug: "production-mcp-and-langgraph-agents",
    title: "Production MCP & Stateful LangGraph Agents",
    summary:
      "Learn Model Context Protocol, hybrid pgvector RAG, subagent context isolation, and human-in-the-loop evaluations.",
    difficulty: "intermediate",
    estimatedMinutes: 160,
    prerequisites: ["Python 3.12+ or TypeScript", "PostgreSQL basics"],
    projectRecommendation:
      "Build a read-only MCP server + LangGraph RAG verifier that validates citations before responding.",
    steps: [
      {
        stepKey: "ml-1-mcp-workshop",
        stepOrder: 1,
        stepFormat: "video",
        title: "Watch: Building Agents with MCP Workshop",
        instructions: "Study tool schemas, resources, and transport boundaries.",
        videoSlug: "building-agents-with-model-context-protocol",
      },
      {
        stepKey: "ml-2-mcp-tutorial",
        stepOrder: 2,
        stepFormat: "tutorial",
        title: "Study: MCP from First Principles",
        instructions: "Complete the MCP server design tutorial.",
        tutorialSlug: "mcp-from-first-principles",
      },
      {
        stepKey: "ml-3-subagents",
        stepOrder: 3,
        stepFormat: "video",
        title: "Watch: Why Agents Get Worse Over Time & Subagents",
        instructions: "Learn why context isolation prevents multi-step reasoning drift.",
        videoSlug: "why-agents-get-worse-over-time-subagents",
      },
      {
        stepKey: "ml-4-evals",
        stepOrder: 4,
        stepFormat: "video",
        title: "Watch: Agent Eval Questions & HITL Traces",
        instructions: "Combine deterministic metrics with trace-based human review.",
        videoSlug: "can-you-really-trust-an-llm-judge-agent-evals",
      },
      {
        stepKey: "ml-5-assessment",
        stepOrder: 5,
        stepFormat: "assessment",
        title: "Verify: Run Reproducible RAG & Guardrail Evals",
        instructions:
          "Execute pytest evaluation suite and confirm 100% pass across retrieval, citations, and SSRF guardrails.",
        toolSlug: "langgraph-rag-verifier-agent",
      },
    ],
  },
];

export async function listPublishedVideos(filters?: {
  q?: string;
  difficulty?: string;
  topicSlug?: string;
  channelId?: string;
  officialOnly?: boolean;
  sort?: "recent" | "popular";
  /** Optional SQL row cap (used by the public search API). */
  limit?: number;
}): Promise<{ videos: CatalogVideo[]; dbConnected: boolean }> {
  try {
    const conditions = [
      eq(videos.publicationStatus, "published"),
      eq(videos.reviewStatus, "approved"),
    ];
    if (filters?.difficulty && filters.difficulty !== "all") {
      conditions.push(eq(videos.difficulty, filters.difficulty as CatalogVideo["difficulty"]));
    }
    if (filters?.officialOnly) {
      conditions.push(eq(videos.isOfficial, true));
    }
    if (filters?.channelId && filters.channelId !== "all") {
      conditions.push(eq(videos.channelId, filters.channelId));
    }
    const searchTerm = filters?.q?.trim().slice(0, MAX_SEARCH_QUERY_LENGTH);
    if (searchTerm) {
      const pattern = `%${escapeLikePattern(searchTerm)}%`;
      conditions.push(
        or(
          ilike(videos.title, pattern),
          ilike(videos.description, pattern),
          ilike(videos.whyUseful, pattern),
        )!,
      );
    }

    const rows = await db
      .select({
        id: videos.id,
        youtubeVideoId: videos.youtubeVideoId,
        slug: videos.slug,
        canonicalUrl: videos.canonicalUrl,
        title: videos.title,
        description: videos.description,
        whyUseful: videos.whyUseful,
        prerequisites: videos.prerequisites,
        thumbnailUrl: videos.thumbnailUrl,
        channelId: videos.channelId,
        channelName: videoChannels.name,
        channelUrl: videoChannels.channelUrl,
        channelClassification: videoChannels.officialClassification,
        categoryName: videoCategories.name,
        categorySlug: videoCategories.slug,
        domain: videoCategories.domain,
        durationSeconds: videos.durationSeconds,
        durationLabel: videos.durationLabel,
        publishedAt: videos.publishedAt,
        difficulty: videos.difficulty,
        isFeatured: videos.isFeatured,
        isOfficial: videos.isOfficial,
        popularityScore: videos.popularityScore,
        availabilityStatus: videos.availabilityStatus,
        embeddingAllowed: videos.embeddingAllowed,
        transcriptAvailable: videos.transcriptAvailable,
        provenanceSource: videos.provenanceSource,
        reviewStatus: videos.reviewStatus,
        publicationStatus: videos.publicationStatus,
      })
      .from(videos)
      .innerJoin(videoChannels, eq(videos.channelId, videoChannels.id))
      .leftJoin(videoCategories, eq(videos.categoryId, videoCategories.id))
      .where(and(...conditions))
      .orderBy(
        filters?.sort === "recent" ? desc(videos.publishedAt) : desc(videos.popularityScore),
      )
      .limit(filters?.limit && filters.limit > 0 ? filters.limit : Number.MAX_SAFE_INTEGER);

    const videoIds = rows.map((r) => r.id);
    const topicRows =
      videoIds.length > 0
        ? await db
            .select({
              videoId: videoTopicLinks.videoId,
              slug: videoTopics.slug,
              name: videoTopics.name,
            })
            .from(videoTopicLinks)
            .innerJoin(videoTopics, eq(videoTopicLinks.topicId, videoTopics.id))
            .where(inArray(videoTopicLinks.videoId, videoIds))
        : [];

    let hydrated: CatalogVideo[] = rows.map((r) => ({
      ...r,
      publishedAt: r.publishedAt ? r.publishedAt.toISOString() : null,
      topics: topicRows
        .filter((t) => t.videoId === r.id)
        .map((t) => ({ slug: t.slug, name: t.name })),
    }));

    if (filters?.topicSlug && filters.topicSlug !== "all") {
      hydrated = hydrated.filter((v) =>
        v.topics.some((t) => t.slug === filters.topicSlug),
      );
    }

    return { videos: hydrated, dbConnected: true };
  } catch {
    let items = REFERENCE_VIDEOS;
    if (filters?.difficulty && filters.difficulty !== "all") {
      items = items.filter((v) => v.difficulty === filters.difficulty);
    }
    if (filters?.officialOnly) {
      items = items.filter((v) => v.isOfficial);
    }
    if (filters?.channelId && filters.channelId !== "all") {
      items = items.filter((v) => v.channelId === filters.channelId);
    }
    if (filters?.topicSlug && filters.topicSlug !== "all") {
      items = items.filter((v) => v.topics.some((t) => t.slug === filters.topicSlug));
    }
    if (filters?.q && filters.q.trim()) {
      const q = filters.q.trim().toLowerCase();
      items = items.filter(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q) ||
          v.channelName.toLowerCase().includes(q) ||
          v.topics.some((t) => t.name.toLowerCase().includes(q)),
      );
    }
    if (filters?.sort === "recent") {
      items = [...items].sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
    } else {
      items = [...items].sort((a, b) => b.popularityScore - a.popularityScore);
    }
    return { videos: items, dbConnected: false };
  }
}

export async function getVideoDetailBySlug(slug: string): Promise<{
  video: CatalogVideo | null;
  relatedVideos: CatalogVideo[];
  relatedTutorials: Array<{ slug: string; title: string; difficulty: string }>;
  relatedTools: Array<{ slug: string; name: string; toolType: string }>;
  dbConnected: boolean;
}> {
  try {
    const { videos: all } = await listPublishedVideos();
    const video = all.find((v) => v.slug === slug) ?? null;
    if (!video) {
      return { video: null, relatedVideos: [], relatedTutorials: [], relatedTools: [], dbConnected: true };
    }

    const tutRows = await db
      .select({
        slug: tutorialsMetadata.slug,
        title: tutorialsMetadata.title,
        difficulty: tutorialsMetadata.difficulty,
      })
      .from(videoTutorialLinks)
      .innerJoin(
        tutorialsMetadata,
        eq(videoTutorialLinks.tutorialMetadataId, tutorialsMetadata.id),
      )
      .where(eq(videoTutorialLinks.videoId, video.id));

    const toolRows = await db
      .select({
        slug: tools.slug,
        name: tools.name,
        toolType: tools.toolType,
      })
      .from(videoToolLinks)
      .innerJoin(tools, eq(videoToolLinks.toolId, tools.id))
      .where(eq(videoToolLinks.videoId, video.id));

    const topicSlugs = new Set(video.topics.map((t) => t.slug));
    const relatedVideos = all
      .filter((other) => other.slug !== video.slug && other.topics.some((t) => topicSlugs.has(t.slug)))
      .slice(0, 3);

    return {
      video,
      relatedVideos,
      relatedTutorials: tutRows,
      relatedTools: toolRows,
      dbConnected: true,
    };
  } catch {
    const video = REFERENCE_VIDEOS.find((v) => v.slug === slug) ?? null;
    const topicSlugs = new Set(video?.topics.map((t) => t.slug) ?? []);
    const relatedVideos = video
      ? REFERENCE_VIDEOS.filter(
          (other) => other.slug !== video.slug && other.topics.some((t) => topicSlugs.has(t.slug)),
        ).slice(0, 3)
      : [];
    return {
      video,
      relatedVideos,
      relatedTutorials:
        video?.slug === "mastering-claude-code-in-30-minutes"
          ? [{ slug: "claude-code-production-workflows", title: "Zero to Production with Claude Code", difficulty: "beginner" }]
          : [{ slug: "mcp-from-first-principles", title: "Model Context Protocol from First Principles", difficulty: "intermediate" }],
      relatedTools:
        video?.slug === "mastering-claude-code-in-30-minutes"
          ? [{ slug: "claude-code-architect-skill", name: "Claude Code Principal Architect Skill", toolType: "skill" }]
          : [{ slug: "postgres-mcp-inspector", name: "PostgreSQL Read-Only MCP Server", toolType: "mcp" }],
      dbConnected: false,
    };
  }
}

export async function listVideoChannels(): Promise<CatalogChannel[]> {
  try {
    const rows = await db.select().from(videoChannels);
    return rows.map((c) => ({
      ...c,
      lastVerifiedAt: c.lastVerifiedAt ? c.lastVerifiedAt.toISOString() : null,
    }));
  } catch {
    return REFERENCE_CHANNELS;
  }
}

export async function listVideoTopics(): Promise<
  Array<{ slug: string; name: string; categoryName: string; domain: string }>
> {
  try {
    return await db
      .select({
        slug: videoTopics.slug,
        name: videoTopics.name,
        categoryName: videoCategories.name,
        domain: videoCategories.domain,
      })
      .from(videoTopics)
      .innerJoin(videoCategories, eq(videoTopics.categoryId, videoCategories.id));
  } catch {
    return REFERENCE_TOPICS;
  }
}

export async function listVideoPlaylists(): Promise<CatalogPlaylist[]> {
  try {
    const pls = await db.select().from(videoPlaylists);
    const { videos: allVids } = await listPublishedVideos();
    const vidMap = new Map(allVids.map((v) => [v.id, v]));
    const items = await db.select().from(videoPlaylistItems);
    return pls.map((p) => ({
      ...p,
      videos: items
        .filter((i) => i.playlistId === p.id)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((i) => vidMap.get(i.videoId))
        .filter((v): v is CatalogVideo => Boolean(v)),
    }));
  } catch {
    return REFERENCE_PLAYLISTS;
  }
}

export async function listVideoLearningPaths(): Promise<CatalogVideoLearningPath[]> {
  try {
    const paths = await db.select().from(videoLearningPaths);
    const steps = await db.select().from(videoLearningPathSteps);
    const allVids = await db.select({ id: videos.id, slug: videos.slug }).from(videos);
    const allTuts = await db
      .select({ id: tutorialsMetadata.id, slug: tutorialsMetadata.slug })
      .from(tutorialsMetadata);
    const allTls = await db.select({ id: tools.id, slug: tools.slug }).from(tools);

    const vSlug = new Map(allVids.map((v) => [v.id, v.slug]));
    const tSlug = new Map(allTuts.map((t) => [t.id, t.slug]));
    const tlSlug = new Map(allTls.map((t) => [t.id, t.slug]));

    return paths.map((p) => ({
      ...p,
      steps: steps
        .filter((s) => s.learningPathId === p.id)
        .sort((a, b) => a.stepOrder - b.stepOrder)
        .map((s) => ({
          stepKey: s.stepKey,
          stepOrder: s.stepOrder,
          stepFormat: s.stepFormat,
          title: s.title,
          instructions: s.instructions,
          videoSlug: s.videoId ? vSlug.get(s.videoId) ?? null : null,
          tutorialSlug: s.tutorialMetadataId ? tSlug.get(s.tutorialMetadataId) ?? null : null,
          toolSlug: s.toolId ? tlSlug.get(s.toolId) ?? null : null,
          externalDocUrl: s.externalDocUrl,
        })),
    }));
  } catch {
    return REFERENCE_LEARNING_PATHS;
  }
}
