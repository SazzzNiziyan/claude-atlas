import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { socialPulsePosts } from "@/db/schema";

export type PulsePlatform = "X" | "Instagram" | "LinkedIn" | "Reddit" | "YouTube";

export const PULSE_PLATFORMS: PulsePlatform[] = [
  "X",
  "Reddit",
  "YouTube",
  "LinkedIn",
  "Instagram",
];

const PERMITTED_SOCIAL_HOSTS = new Set([
  "x.com",
  "www.x.com",
  "twitter.com",
  "www.twitter.com",
  "instagram.com",
  "www.instagram.com",
  "linkedin.com",
  "www.linkedin.com",
  "reddit.com",
  "www.reddit.com",
  "old.reddit.com",
  "youtube.com",
  "www.youtube.com",
  "youtu.be",
]);

export function isSafeSocialPostUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    return PERMITTED_SOCIAL_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export interface PulsePostRecord {
  slug: string;
  platform: PulsePlatform;
  authorName: string;
  authorHandle: string;
  postText: string;
  editorialContext: string;
  originalUrl: string;
  topicSlug: string;
  topicLabel: string;
  relatedAtlasHref: string | null;
  relatedAtlasLabel: string | null;
  mediaPreviewUrl: string | null;
  moderationStatus: "approved" | "pending" | "rejected";
  publishedAt: string;
}

const VERIFIED_PULSE_POSTS: PulsePostRecord[] = [
  {
    slug: "anthropic-claude-code-official-docs-release",
    platform: "YouTube",
    authorName: "Anthropic",
    authorHandle: "@anthropic-ai",
    postText:
      "Official Claude Code engineering walkthroughs covering terminal workflows, CLAUDE.md conventions, and MCP tool integrations.",
    editorialContext:
      "Why it matters: Claude Code brings agentic editing and test verification directly into local developer terminals without locking teams into a single IDE.",
    originalUrl: "https://www.youtube.com/@anthropic-ai",
    topicSlug: "claude-code",
    topicLabel: "Claude & Claude Code",
    relatedAtlasHref: "/build/claude-code",
    relatedAtlasLabel: "Open Claude Code Studio",
    mediaPreviewUrl: null,
    moderationStatus: "approved",
    publishedAt: "2026-12-08T14:00:00Z",
  },
  {
    slug: "reddit-claudeai-mcp-server-patterns",
    platform: "Reddit",
    authorName: "r/ClaudeAI Community",
    authorHandle: "r/ClaudeAI",
    postText:
      "Community engineering threads comparing read-only PostgreSQL MCP servers, Blender MCP creative setups, and deterministic PreToolUse hooks.",
    editorialContext:
      "Editorial context: Developer discussions consistently highlight separating read-only research tools from write permissions via host-enforced hooks.",
    originalUrl: "https://www.reddit.com/r/ClaudeAI/",
    topicSlug: "mcp",
    topicLabel: "MCP Servers",
    relatedAtlasHref: "/discover?type=mcp",
    relatedAtlasLabel: "Browse Verified MCP Servers",
    mediaPreviewUrl: null,
    moderationStatus: "approved",
    publishedAt: "2026-12-06T11:20:00Z",
  },
  {
    slug: "x-modelcontextprotocol-ecosystem-updates",
    platform: "X",
    authorName: "Anthropic Developers",
    authorHandle: "@AnthropicAI",
    postText:
      "Updates on Model Context Protocol (MCP) specification, Agent Skills, and official open-source reference server repositories.",
    editorialContext:
      "Editorial context: Official MCP specification updates enable portable tool integrations across Claude Code, Cursor, Windsurf, and custom agents.",
    originalUrl: "https://x.com/AnthropicAI",
    topicSlug: "ai-agents",
    topicLabel: "AI Agents & MCP",
    relatedAtlasHref: "/build/mcp-development",
    relatedAtlasLabel: "Open MCP Development Guide",
    mediaPreviewUrl: null,
    moderationStatus: "approved",
    publishedAt: "2026-12-04T16:30:00Z",
  },
  {
    slug: "linkedin-enterprise-ai-agent-guardrails",
    platform: "LinkedIn",
    authorName: "LangChain Engineering",
    authorHandle: "langchain",
    postText:
      "Architecture notes on LangGraph checkpointing, human-in-the-loop approval gates, and reproducible agent evaluations in LangSmith.",
    editorialContext:
      "Editorial context: Production teams increasingly combine stateful LangGraph orchestration with human review queues before publishing or dispatching external actions.",
    originalUrl: "https://www.linkedin.com/company/langchain/",
    topicSlug: "automation",
    topicLabel: "Agents & Automation",
    relatedAtlasHref: "/build/ai-agent-development",
    relatedAtlasLabel: "Open AI Agent Studio",
    mediaPreviewUrl: null,
    moderationStatus: "approved",
    publishedAt: "2026-12-02T09:15:00Z",
  },
];

export async function listApprovedPulsePosts(options?: {
  platform?: string;
  topic?: string;
  limit?: number;
}): Promise<PulsePostRecord[]> {
  let dbRows: PulsePostRecord[] = [];
  try {
    const rows = await db
      .select()
      .from(socialPulsePosts)
      .where(eq(socialPulsePosts.moderationStatus, "approved"))
      .orderBy(desc(socialPulsePosts.publishedAt));

    dbRows = rows
      .filter((r) => isSafeSocialPostUrl(r.originalUrl))
      .map((r) => ({
        slug: r.slug,
        platform: (PULSE_PLATFORMS.includes(r.platform as PulsePlatform)
          ? r.platform
          : "X") as PulsePlatform,
        authorName: r.authorName,
        authorHandle: r.authorHandle,
        postText: r.postText,
        editorialContext: r.editorialContext,
        originalUrl: r.originalUrl,
        topicSlug: r.topicSlug,
        topicLabel: r.topicLabel,
        relatedAtlasHref: r.relatedAtlasHref,
        relatedAtlasLabel: r.relatedAtlasLabel,
        mediaPreviewUrl: r.mediaPreviewUrl,
        moderationStatus: "approved",
        publishedAt: r.publishedAt.toISOString(),
      }));
  } catch {
    dbRows = [];
  }

  const merged = new Map<string, PulsePostRecord>();
  for (const p of dbRows) merged.set(p.slug, p);
  for (const p of VERIFIED_PULSE_POSTS) {
    if (!merged.has(p.slug)) merged.set(p.slug, p);
  }

  let items = Array.from(merged.values()).sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt),
  );

  if (options?.platform && options.platform !== "all") {
    items = items.filter((p) => p.platform.toLowerCase() === options.platform!.toLowerCase());
  }
  if (options?.topic && options.topic !== "all") {
    items = items.filter((p) => p.topicSlug === options.topic);
  }

  return items.slice(0, options?.limit ?? 30);
}

export async function listPendingPulsePosts() {
  try {
    return await db
      .select()
      .from(socialPulsePosts)
      .where(eq(socialPulsePosts.moderationStatus, "pending"))
      .orderBy(desc(socialPulsePosts.createdAt));
  } catch {
    return [];
  }
}
