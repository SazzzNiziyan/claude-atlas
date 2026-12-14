import { listPublishedTools, listTutorialsMetadata } from "@/lib/catalog";
import { listPublishedVideos, listVideoLearningPaths } from "@/lib/videos";

export interface CourseRecommendationItem {
  id: string;
  title: string;
  summary: string;
  href: string;
  externalUrl?: string | null;
  kind: "course" | "tutorial" | "learning_path";
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedMinutes: number | null;
  isOfficial: boolean;
  whyMatched: string;
  score: number;
}

export interface CourseRecommendationResult {
  query: string;
  subject: string;
  learningObjective: string;
  estimatedLevel: "beginner" | "intermediate" | "advanced";
  prerequisites: string[];
  bestMatch: CourseRecommendationItem | null;
  alternativeCourses: CourseRecommendationItem[];
  recommendedLearningPath: {
    title: string;
    href: string;
    summary: string;
    estimatedMinutes: number | null;
    steps: string[];
  } | null;
  relatedVideos: Array<{
    title: string;
    slug: string;
    channelName: string;
    difficulty: string;
  }>;
  relatedDocs: Array<{
    name: string;
    href: string;
    url: string;
  }>;
  groundingMode: "langgraph" | "deterministic_catalog";
}

const SUBJECT_RULES: Array<{
  keywords: string[];
  subject: string;
  prerequisites: string[];
  fallbackPath: {
    title: string;
    href: string;
    summary: string;
    steps: string[];
  };
}> = [
  {
    keywords: ["claude code", "terminal", "cli", "claudemd", "repository"],
    subject: "Claude Code Engineering",
    prerequisites: [
      "Basic terminal comfort (cd, ls, git status)",
      "Node.js 18+ or project runtime installed locally",
    ],
    fallbackPath: {
      title: "Claude Code Studio — Fundamentals to Production",
      href: "/build/claude-code",
      summary:
        "Start with installation, CLAUDE.md conventions, and safe test-driven edits before adding MCP, Hooks, and Subagents.",
      steps: [
        "Install & authenticate Claude Code",
        "Set up CLAUDE.md and repository rules",
        "Run file exploration and test loops",
        "Add Skills, Hooks & scoped MCP servers",
      ],
    },
  },
  {
    keywords: ["mcp", "model context protocol", "server", "connector"],
    subject: "Model Context Protocol (MCP)",
    prerequisites: [
      "TypeScript or Python fundamentals",
      "JSON schema & stdio/HTTP client-server basics",
    ],
    fallbackPath: {
      title: "MCP Development Track",
      href: "/build/mcp-development",
      summary:
        "Design read-only and scoped tools, resources, and prompts tested against Claude Desktop & Claude Code.",
      steps: [
        "Understand MCP architecture (Tools, Resources, Prompts)",
        "Implement a read-only MCP server with typed schemas",
        "Configure .mcp.json and verify permissions",
      ],
    },
  },
  {
    keywords: ["langgraph", "agent", "multi-agent", "subagent", "a2a"],
    subject: "AI Agents & LangGraph Orchestration",
    prerequisites: [
      "Python or TypeScript API basics",
      "Understanding of Claude Messages API & tool calling",
    ],
    fallbackPath: {
      title: "AI Agent Development Track",
      href: "/build/ai-agent-development",
      summary:
        "Move from single-turn tool calls to stateful LangGraph graphs, checkpointing, and human-in-the-loop gates.",
      steps: [
        "Master Claude Code & Messages API tool use",
        "Model explicit typed state in LangGraph",
        "Add deterministic guardrails & human approval",
      ],
    },
  },
  {
    keywords: ["rag", "pgvector", "retrieval", "embeddings", "citation", "knowledge"],
    subject: "RAG & Knowledge Systems",
    prerequisites: [
      "SQL / PostgreSQL fundamentals",
      "Basic understanding of vector embeddings & chunking",
    ],
    fallbackPath: {
      title: "RAG & Knowledge Systems Track",
      href: "/build/rag-knowledge-systems",
      summary:
        "Combine pgvector cosine similarity with PostgreSQL full-text search via Reciprocal Rank Fusion and citation checks.",
      steps: [
        "Ingest and chunk structured/editorial documents",
        "Combine dense pgvector + sparse FTS retrieval",
        "Enforce grounded citations and run retrieval evals",
      ],
    },
  },
  {
    keywords: ["video", "film", "blender", "3d", "image", "audio", "creative", "reel"],
    subject: "Creative Studio & AI Video / 3D Production",
    prerequisites: [
      "No coding required for creative planning; optional Python/Remotion for automation",
    ],
    fallbackPath: {
      title: "Creative Studio Production Workflows",
      href: "/creative-studio",
      summary:
        "Structured creative pipelines pairing Claude scripting and storyboards with video, 3D/Blender, audio, and design tools.",
      steps: [
        "Define brief, audience & aspect ratio",
        "Write timed scripts & visual storyboards with Claude",
        "Connect Blender/Remotion/FFmpeg tools & review output",
      ],
    },
  },
  {
    keywords: ["automate", "automation", "n8n", "webhook", "workflow", "business"],
    subject: "Automation & n8n Workflows",
    prerequisites: [
      "Familiarity with webhooks, HTTP JSON payloads, or n8n nodes",
    ],
    fallbackPath: {
      title: "Automation Studio",
      href: "/build/automation",
      summary:
        "Build reliable n8n, webhook, browser QA, and human-in-the-loop automations powered by Claude.",
      steps: [
        "Choose trigger & validate inbound payloads",
        "Retrieve grounded context for Claude analysis",
        "Add human approval & idempotent delivery",
      ],
    },
  },
];

function inferIntent(query: string, explicitLevel?: string) {
  const q = query.toLowerCase();
  let estimatedLevel: "beginner" | "intermediate" | "advanced" = "intermediate";

  if (
    explicitLevel === "beginner" ||
    explicitLevel === "intermediate" ||
    explicitLevel === "advanced"
  ) {
    estimatedLevel = explicitLevel;
  } else if (
    /\b(zero|beginner|scratch|new to|start|basics|never used|intro)\b/.test(q)
  ) {
    estimatedLevel = "beginner";
  } else if (/\b(production|advanced|scale|ci\/cd|enterprise|evals?)\b/.test(q)) {
    estimatedLevel = "advanced";
  }

  const matchedRule =
    SUBJECT_RULES.find((r) => r.keywords.some((kw) => q.includes(kw))) ??
    SUBJECT_RULES[0];

  const learningObjective = /\b(build|create|develop|automate|generate|make)\b/.test(q)
    ? "Hands-on project implementation"
    : "Conceptual mastery & guided practice";

  return {
    estimatedLevel,
    subject: matchedRule.subject,
    prerequisites: matchedRule.prerequisites,
    fallbackPath: matchedRule.fallbackPath,
    learningObjective,
  };
}

export async function recommendCoursesForQuery(
  query: string,
  options?: { level?: string },
): Promise<CourseRecommendationResult> {
  const cleanQuery = query.trim().slice(0, 300);
  const intent = inferIntent(cleanQuery, options?.level);
  const tokens = cleanQuery
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2 && !["want", "learn", "how", "the", "with", "using", "from", "zero", "teach"].includes(t));

  const [{ tutorials }, { tools: academyCourses }, { tools: docs }, { videos }, learningPaths] =
    await Promise.all([
      listTutorialsMetadata(),
      listPublishedTools({ toolType: "course", withCount: false }),
      listPublishedTools({ toolType: "documentation", limit: 30, withCount: false }),
      listPublishedVideos({ sort: "popular" }),
      listVideoLearningPaths(),
    ]);

  const candidates: CourseRecommendationItem[] = [];

  for (const tut of tutorials) {
    const hay = `${tut.title} ${tut.summary} ${tut.module}`.toLowerCase();
    let score = 0;
    for (const tk of tokens) {
      if (tut.title.toLowerCase().includes(tk)) score += 12;
      else if (hay.includes(tk)) score += 5;
    }
    if (tut.difficulty === intent.estimatedLevel) score += 8;
    else if (intent.estimatedLevel === "beginner" && tut.difficulty === "advanced") score -= 5;

    if (score > 0 || tokens.length === 0) {
      candidates.push({
        id: `tut-${tut.slug}`,
        title: tut.title,
        summary: tut.summary,
        href: `/learn/${tut.slug}`,
        kind: "tutorial",
        difficulty: tut.difficulty,
        estimatedMinutes: tut.estimatedMinutes ?? null,
        isOfficial: false,
        whyMatched: `Covers ${intent.subject} at ${tut.difficulty} depth with step-by-step exercises.`,
        score: score + 4,
      });
    }
  }

  for (const course of academyCourses) {
    const hay = `${course.name} ${course.tagline} ${course.description} ${course.tags.join(" ")}`.toLowerCase();
    let score = 0;
    for (const tk of tokens) {
      if (course.name.toLowerCase().includes(tk)) score += 12;
      else if (hay.includes(tk)) score += 5;
    }
    if (course.difficulty === intent.estimatedLevel) score += 8;
    if (course.isOfficial) score += 4;

    if (score > 0 || tokens.length === 0) {
      candidates.push({
        id: `course-${course.slug}`,
        title: course.name,
        summary: course.tagline,
        href: `/discover/${course.slug}`,
        externalUrl: course.officialUrl,
        kind: "course",
        difficulty: course.difficulty,
        estimatedMinutes: null,
        isOfficial: course.isOfficial,
        whyMatched: `Official Claude Academy resource aligned with ${intent.subject}.`,
        score,
      });
    }
  }

  for (const lp of learningPaths) {
    const hay = `${lp.title} ${lp.summary} ${lp.steps.map((s) => s.title).join(" ")}`.toLowerCase();
    let score = 0;
    for (const tk of tokens) {
      if (lp.title.toLowerCase().includes(tk)) score += 11;
      else if (hay.includes(tk)) score += 4;
    }
    if (lp.difficulty === intent.estimatedLevel) score += 6;
    if (score > 0 || tokens.length === 0) {
      candidates.push({
        id: `lp-${lp.slug}`,
        title: lp.title,
        summary: lp.summary,
        href: "/videos/learning-paths",
        kind: "learning_path",
        difficulty: lp.difficulty,
        estimatedMinutes: lp.estimatedMinutes ?? null,
        isOfficial: true,
        whyMatched: `Structured multi-format curriculum for ${intent.learningObjective.toLowerCase()}.`,
        score: score + 3,
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score || Number(b.isOfficial) - Number(a.isOfficial));

  const matchedVideos = videos
    .map((v) => {
      const hay = `${v.title} ${v.description} ${v.whyUseful} ${v.channelName}`.toLowerCase();
      const s = tokens.reduce((acc, tk) => acc + (hay.includes(tk) ? 3 : 0), 0);
      return { v, s };
    })
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, 3)
    .map(({ v }) => ({
      title: v.title,
      slug: v.slug,
      channelName: v.channelName,
      difficulty: v.difficulty,
    }));

  const matchedDocs = docs
    .map((d) => {
      const hay = `${d.name} ${d.tagline}`.toLowerCase();
      const s = tokens.reduce((acc, tk) => acc + (hay.includes(tk) ? 3 : 0), 0);
      return { d, s };
    })
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, 3)
    .map(({ d }) => ({
      name: d.name,
      href: `/discover/${d.slug}`,
      url: d.officialUrl,
    }));

  // Optional GenAI LangGraph enhancement if configured
  let groundingMode: "langgraph" | "deterministic_catalog" = "deterministic_catalog";
  const genaiUrl = process.env.GENAI_SERVICE_URL;
  const internalToken = process.env.INTERNAL_SERVICE_TOKEN;
  if (genaiUrl && internalToken && cleanQuery) {
    try {
      const resp = await fetch(`${genaiUrl}/v1/learn/recommend`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${internalToken}`,
        },
        body: JSON.stringify({
          query: cleanQuery,
          experience_hint: options?.level ?? null,
          candidates: candidates.slice(0, 12).map((c) => ({
            id: c.id,
            title: c.title,
            summary: c.summary,
            difficulty: c.difficulty,
            isOfficial: c.isOfficial,
          })),
        }),
        signal: AbortSignal.timeout(4000),
      });
      if (resp.ok) {
        const gData = (await resp.json()) as { explanation?: string };
        if (gData.explanation && candidates[0]) {
          candidates[0].whyMatched = gData.explanation;
          groundingMode = "langgraph";
        }
      }
    } catch {
      // Deterministic catalog ranking already ready
    }
  }

  return {
    query: cleanQuery,
    subject: intent.subject,
    learningObjective: intent.learningObjective,
    estimatedLevel: intent.estimatedLevel,
    prerequisites: intent.prerequisites,
    bestMatch: candidates[0] ?? null,
    alternativeCourses: candidates.slice(1, 5),
    recommendedLearningPath: {
      title: intent.fallbackPath.title,
      href: intent.fallbackPath.href,
      summary: intent.fallbackPath.summary,
      estimatedMinutes: null,
      steps: intent.fallbackPath.steps,
    },
    relatedVideos: matchedVideos,
    relatedDocs: matchedDocs,
    groundingMode,
  };
}
