import { and, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import verifiedVideosData from "@/db/data/verified_videos_catalog.json";
import {
  escapeLikePattern,
  listPublishedTools,
  listTutorialsMetadata,
  MAX_SEARCH_QUERY_LENGTH,
  type CatalogTool,
  type CatalogTutorial,
} from "@/lib/catalog";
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

const VIDEO_CATEGORY_META: Record<string, { name: string; domain: string }> = {
  "claude-ecosystem": { name: "Claude Ecosystem", domain: "claude_ecosystem" },
  "ai-development": { name: "AI Development", domain: "ai_development" },
  "automation-workflows": { name: "Automation", domain: "automation" },
  "software-engineering": { name: "Software Engineering", domain: "software_engineering" },
  "creative-applications": { name: "Creative Applications", domain: "creative_applications" },
};

// 100% real YouTube channels & videos verified via official YouTube oEmbed & Atom RSS feeds
const REFERENCE_CHANNELS: CatalogChannel[] = verifiedVideosData.channels.map((ch, idx) => ({
  id: `ext-ch-${idx}-${ch.youtubeChannelId}`,
  youtubeChannelId: ch.youtubeChannelId,
  handle: ch.handle,
  name: ch.name,
  channelUrl: ch.channelUrl,
  description: ch.description,
  officialClassification: ch.officialClassification as "official" | "community",
  topicsCovered: ch.topicsCovered,
  lastVerifiedAt: ch.lastVerifiedAt,
}));

const CHANNEL_ID_BY_URL = new Map(REFERENCE_CHANNELS.map((c) => [c.channelUrl, c.id]));

const REFERENCE_VIDEOS: CatalogVideo[] = verifiedVideosData.videos.map((v, idx) => {
  const catMeta = VIDEO_CATEGORY_META[v.categorySlug] ?? {
    name: "Claude Ecosystem",
    domain: "claude_ecosystem",
  };
  return {
    id: `ext-vid-${idx}-${v.youtubeVideoId}`,
    youtubeVideoId: v.youtubeVideoId,
    slug: v.slug,
    canonicalUrl: v.canonicalUrl,
    title: v.title,
    description: v.description,
    whyUseful: v.whyUseful,
    prerequisites: v.prerequisites,
    thumbnailUrl: v.thumbnailUrl,
    channelId: CHANNEL_ID_BY_URL.get(v.channelUrl) ?? "ext-ch-0",
    channelName: v.channelName,
    channelUrl: v.channelUrl,
    channelClassification: v.channelClassification as "official" | "community",
    categoryName: catMeta.name,
    categorySlug: v.categorySlug,
    domain: catMeta.domain,
    durationSeconds: v.durationSeconds,
    durationLabel: v.durationLabel,
    publishedAt: v.publishedAt,
    difficulty: v.difficulty as "beginner" | "intermediate" | "advanced",
    isFeatured: v.isFeatured,
    isOfficial: v.isOfficial,
    popularityScore: v.popularityScore,
    availabilityStatus: v.availabilityStatus as CatalogVideo["availabilityStatus"],
    embeddingAllowed: v.embeddingAllowed,
    transcriptAvailable: v.transcriptAvailable,
    provenanceSource: v.provenanceSource,
    reviewStatus: "approved",
    publicationStatus: "published",
    topics: v.topics,
  };
});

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

const VIDEO_BY_SLUG = new Map(REFERENCE_VIDEOS.map((v) => [v.slug, v]));

function pickVideos(slugs: string[]): CatalogVideo[] {
  return slugs.map((s) => VIDEO_BY_SLUG.get(s)).filter((v): v is CatalogVideo => Boolean(v));
}

const REFERENCE_PLAYLISTS: CatalogPlaylist[] = [
  {
    id: "ref-pl-1",
    slug: "claude-code-and-mcp-essentials",
    title: "Claude Code & MCP Foundations",
    description:
      "Core Anthropic & AI Engineer talks to get productive with Claude Code, CLAUDE.md, and Model Context Protocol.",
    difficulty: "beginner",
    isFeatured: true,
    videos: pickVideos([
      "mastering-claude-code-in-30-minutes",
      "building-agents-with-model-context-protocol-full-workshop-with-mahes",
      "the-different-levels-of-how-claude-thinks",
    ]),
  },
  {
    id: "ref-pl-2",
    slug: "langgraph-rag-and-evals-series",
    title: "LangGraph Agents, Memory & Evaluations",
    description:
      "Official LangChain deep dives into subagent context isolation, memory retrieval, HITL traces, and reliable evals.",
    difficulty: "advanced",
    isFeatured: true,
    videos: pickVideos([
      "why-agents-get-worse-over-time-and-how-subagents-fix-it",
      "context-retrieval-memory-for-agents-langchain-academy",
      "can-you-really-trust-an-llm-judge-agent-evals-questions-answered",
      "how-to-update-an-agent-harness-from-traces-with-a-human-in-the-loop",
    ]),
  },
  {
    id: "ref-pl-3",
    slug: "n8n-skills-and-agent-automation",
    title: "n8n Agents, Tools & MCP Skills",
    description:
      "Step-by-step n8n agent curriculum from tool binding and skill files to production debugging.",
    difficulty: "beginner",
    isFeatured: true,
    videos: pickVideos([
      "give-your-agent-tools-n8n-agents-course-5-7",
      "teach-your-agent-skills-n8n-agents-course-6-7",
      "one-skill-file-for-every-ai-agent-via-mcp",
      "debug-your-agent-n8n-agents-course-7-7",
    ]),
  },
];

const REFERENCE_LEARNING_PATHS: CatalogVideoLearningPath[] = [
  {
    id: "ref-lp-1",
    slug: "master-claude-code",
    title: "Master Claude Code: From Terminal Setup to MCP Workflows",
    summary:
      "Combine Anthropic's official masterclass, documentation, verified Skills/MCP tools, and a real repository refactoring project.",
    difficulty: "beginner",
    estimatedMinutes: 120,
    prerequisites: ["Git fundamentals", "Node.js or Python workspace"],
    projectRecommendation:
      "Configure CLAUDE.md with official Claude Code security & MCP servers on a local repo and pass automated tests.",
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
        externalDocUrl: "https://code.claude.com/docs/en/",
      },
      {
        stepKey: "cc-3-skill",
        stepOrder: 3,
        stepFormat: "tool_setup",
        title: "Explore: Anthropic Official Security Review Action",
        instructions:
          "Inspect Anthropic's official Claude Code GitHub security review workflow and repository.",
        toolSlug: "gh-anthropics-claude-code-security-review",
      },
      {
        stepKey: "cc-4-mcp-video",
        stepOrder: 4,
        stepFormat: "video",
        title: "Watch: Building Agents with Model Context Protocol",
        instructions:
          "Understand how MCP servers extend Claude Code with read-only database and filesystem tools.",
        videoSlug: "building-agents-with-model-context-protocol-full-workshop-with-mahes",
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
        videoSlug: "building-agents-with-model-context-protocol-full-workshop-with-mahes",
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
        videoSlug: "why-agents-get-worse-over-time-and-how-subagents-fix-it",
      },
      {
        stepKey: "ml-4-evals",
        stepOrder: 4,
        stepFormat: "video",
        title: "Watch: Agent Eval Questions & HITL Traces",
        instructions: "Combine deterministic metrics with trace-based human review.",
        videoSlug: "can-you-really-trust-an-llm-judge-agent-evals-questions-answered",
      },
      {
        stepKey: "ml-5-assessment",
        stepOrder: 5,
        stepFormat: "assessment",
        title: "Explore: Anthropic Agent SDK & MCP Filesystem Server",
        instructions:
          "Inspect the official TypeScript Claude Agent SDK and MCP reference server architecture.",
        toolSlug: "gh-anthropics-claude-agent-sdk-typescript",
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
          ? [{ slug: "gh-anthropics-claude-code-security-review", name: "claude-code-security-review", toolType: "repository" }]
          : [{ slug: "mcp-official-filesystem", name: "filesystem", toolType: "mcp" }],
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
    const [paths, steps] = await Promise.all([
      db.select().from(videoLearningPaths),
      db.select().from(videoLearningPathSteps),
    ]);
    // Resolve slugs only for the ids the steps reference. (Previously this loaded every
    // video, tutorial, and tool row; the tools table alone holds ~185k resources.)
    const ids = (pick: (s: (typeof steps)[number]) => string | null) => [
      ...new Set(steps.map(pick).filter((id): id is string => Boolean(id))),
    ];
    const videoIds = ids((s) => s.videoId);
    const tutorialIds = ids((s) => s.tutorialMetadataId);
    const toolIds = ids((s) => s.toolId);
    const [allVids, allTuts, allTls] = await Promise.all([
      videoIds.length
        ? db.select({ id: videos.id, slug: videos.slug }).from(videos).where(inArray(videos.id, videoIds))
        : [],
      tutorialIds.length
        ? db
            .select({ id: tutorialsMetadata.id, slug: tutorialsMetadata.slug })
            .from(tutorialsMetadata)
            .where(inArray(tutorialsMetadata.id, tutorialIds))
        : [],
      toolIds.length
        ? db.select({ id: tools.id, slug: tools.slug }).from(tools).where(inArray(tools.id, toolIds))
        : [],
    ]);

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

export async function getRelatedVideosForTopic(
  keywords: string[],
  options?: {
    limit?: number;
    topicSlugs?: string[];
  },
): Promise<CatalogVideo[]> {
  const { videos: allVideos } = await listPublishedVideos({ sort: "recent" });
  const terms = keywords
    .map((k) => k.trim().toLowerCase())
    .filter((k) => k.length >= 2);
  const targetTopics = new Set((options?.topicSlugs ?? []).map((t) => t.toLowerCase()));
  const limit = options?.limit ?? 3;

  const scored = allVideos
    .map((v) => {
      let score = 0;
      const hay = `${v.title} ${v.description} ${v.whyUseful} ${v.channelName}`.toLowerCase();
      for (const topic of v.topics) {
        if (targetTopics.has(topic.slug.toLowerCase())) {
          score += 6;
        }
        if (terms.some((t) => topic.name.toLowerCase().includes(t) || topic.slug.includes(t))) {
          score += 4;
        }
      }
      for (const term of terms) {
        if (v.title.toLowerCase().includes(term)) score += 5;
        else if (hay.includes(term)) score += 2;
      }
      if (score > 0 && v.isOfficial) score += 1;
      return { video: v, score };
    })
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (b.video.publishedAt ?? "").localeCompare(a.video.publishedAt ?? ""),
    );

  return scored.slice(0, limit).map((entry) => entry.video);
}

const INTENT_STOPWORDS = new Set([
  "i",
  "want",
  "to",
  "build",
  "an",
  "a",
  "the",
  "that",
  "my",
  "with",
  "for",
  "and",
  "or",
  "how",
  "can",
  "use",
  "using",
  "about",
  "learn",
  "understands",
  "understand",
  "create",
  "make",
]);

const CONCEPT_EXPANSIONS: Array<{ triggers: string[]; expanded: string[] }> = [
  {
    triggers: ["coding", "codebase", "repository", "repo", "claude code"],
    expanded: ["claude code", "agent", "mcp", "github", "developer"],
  },
  {
    triggers: ["agent", "agents", "autonomous"],
    expanded: ["agent", "langgraph", "mcp", "tool", "workflow"],
  },
  {
    triggers: ["github", "git", "pr", "pull request"],
    expanded: ["github", "mcp", "git", "code review"],
  },
  {
    triggers: ["rag", "knowledge", "search", "retrieval", "document"],
    expanded: ["rag", "pgvector", "embeddings", "hybrid", "citation"],
  },
  {
    triggers: ["automate", "automation", "n8n", "webhook"],
    expanded: ["n8n", "automation", "workflow", "webhook"],
  },
  {
    triggers: ["video", "3d", "blender", "creative", "film"],
    expanded: ["blender", "creative", "video", "motion", "ffmpeg"],
  },
];

export interface HybridContentRecommendation {
  query: string;
  expandedConcepts: string[];
  videos: CatalogVideo[];
  tutorials: CatalogTutorial[];
  learningPaths: CatalogVideoLearningPath[];
  tools: CatalogTool[];
}

/**
 * Hybrid intent-aware recommendation engine across verified YouTube videos,
 * written tutorials, learning paths, and Marketly tools/Skills/MCP servers.
 */
export async function recommendVideosAndContentForQuery(
  query: string,
  options?: {
    videoLimit?: number;
    toolLimit?: number;
    tutorialLimit?: number;
    pathLimit?: number;
    difficulty?: string;
    topicSlug?: string;
    channelId?: string;
  },
): Promise<HybridContentRecommendation> {
  const clean = query.trim().slice(0, MAX_SEARCH_QUERY_LENGTH);
  const lower = clean.toLowerCase();

  const rawTokens = lower
    .split(/[^a-z0-9-]+/)
    .filter((t) => t.length >= 2 && !INTENT_STOPWORDS.has(t));

  const expandedSet = new Set<string>(rawTokens);
  for (const rule of CONCEPT_EXPANSIONS) {
    if (rule.triggers.some((trig) => lower.includes(trig))) {
      for (const exp of rule.expanded) expandedSet.add(exp);
    }
  }
  const concepts = Array.from(expandedSet);

  const [{ videos: allVideos }, { tools: allTools }, { tutorials: allTutorials }, allPaths] =
    await Promise.all([
      listPublishedVideos({
        difficulty: options?.difficulty,
        topicSlug: options?.topicSlug,
        channelId: options?.channelId,
        sort: "popular",
      }),
      listPublishedTools({ difficulty: options?.difficulty, sort: "popular", limit: 200, withCount: false }),
      listTutorialsMetadata({ difficulty: options?.difficulty }),
      listVideoLearningPaths(),
    ]);

  if (concepts.length === 0) {
    return {
      query: clean,
      expandedConcepts: [],
      videos: allVideos.slice(0, options?.videoLimit ?? 9),
      tutorials: allTutorials.slice(0, options?.tutorialLimit ?? 6),
      learningPaths: allPaths.slice(0, options?.pathLimit ?? 3),
      tools: allTools.slice(0, options?.toolLimit ?? 6),
    };
  }

  const scoreText = (title: string, body: string, boost = 0): number => {
    const tLower = title.toLowerCase();
    const bLower = body.toLowerCase();
    let score = 0;
    for (const c of concepts) {
      if (tLower.includes(c)) score += 10;
      else if (bLower.includes(c)) score += 4;
    }
    return score > 0 ? score + boost : 0;
  };

  const rankedVideos = allVideos
    .map((v) => ({
      item: v,
      score: scoreText(
        v.title,
        `${v.description} ${v.whyUseful} ${v.channelName} ${v.topics.map((t) => `${t.name} ${t.slug}`).join(" ")}`,
        (v.isOfficial ? 4 : 0) + (v.embeddingAllowed ? 1 : 0),
      ),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.item.popularityScore - a.item.popularityScore)
    .slice(0, options?.videoLimit ?? 9)
    .map((x) => x.item);

  const rankedTutorials = allTutorials
    .map((t) => ({
      item: t,
      score: scoreText(t.title, `${t.summary} ${t.module}`),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, options?.tutorialLimit ?? 6)
    .map((x) => x.item);

  const rankedPaths = allPaths
    .map((p) => ({
      item: p,
      score: scoreText(
        p.title,
        `${p.summary} ${p.steps.map((s) => s.title).join(" ")}`,
      ),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, options?.pathLimit ?? 3)
    .map((x) => x.item);

  const rankedTools = allTools
    .map((tl) => ({
      item: tl,
      score: scoreText(
        tl.name,
        `${tl.tagline} ${tl.description} ${tl.toolType} ${tl.tags.join(" ")}`,
        tl.isOfficial ? 4 : 0,
      ),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.item.popularityScore - a.item.popularityScore)
    .slice(0, options?.toolLimit ?? 6)
    .map((x) => x.item);

  return {
    query: clean,
    expandedConcepts: concepts,
    videos: rankedVideos,
    tutorials: rankedTutorials,
    learningPaths: rankedPaths,
    tools: rankedTools,
  };
}
