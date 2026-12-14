import Link from "next/link";
import { ArrowRight, Code2, Cpu, Database, GitBranch, Plug, Server, Terminal } from "lucide-react";
import { auth } from "@/auth";
import { ToolCard } from "@/components/catalog/ToolCard";
import { SectionNav } from "@/components/layout/SectionNav";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import { listPublishedTools, listTutorialsMetadata } from "@/lib/catalog";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

const DEV_TRACKS = [
  {
    title: "Claude Code",
    href: "/products/claude-code",
    desc: "Repository navigation, CLAUDE.md conventions, Hooks, custom Skills, and test-driven editing.",
    icon: Terminal,
  },
  {
    title: "Frontend Engineering",
    href: "/discover?q=frontend&type=skill",
    desc: "Next.js App Router, React Server Components, accessible forms, and Motion UI workflows.",
    icon: Code2,
  },
  {
    title: "Backend & APIs",
    href: "/discover?type=sdk",
    desc: "Typed REST/RPC APIs, FastAPI, Pydantic v2, Drizzle ORM, and official Python/TS SDKs.",
    icon: Server,
  },
  {
    title: "DevOps & CI/CD",
    href: "/products/claude-code-review",
    desc: "Docker Compose, GitHub Actions code review, migration gating, and secret hygiene.",
    icon: GitBranch,
  },
  {
    title: "MCP Development",
    href: "/build",
    desc: "Build read-only and scoped Model Context Protocol servers + generate `.mcp.json` configs.",
    icon: Plug,
  },
  {
    title: "Agent & RAG Engineering",
    href: "/products/claude-agent-sdk",
    desc: "LangGraph stateful checkpointing, pgvector hybrid retrieval, and Agent SDK loops.",
    icon: Cpu,
  },
  {
    title: "Database & pgvector",
    href: "/learn/hybrid-rag-with-pgvector-and-langgraph",
    desc: "HNSW cosine indexes, GIN tsvector FTS, and Reciprocal Rank Fusion grounded retrieval.",
    icon: Database,
  },
];

export default async function DevelopmentPage() {
  const [session, { tutorials }, { tools: sdks }, { tools: repos }, relatedVideos] =
    await Promise.all([
      auth().catch(() => null),
      listTutorialsMetadata({ module: "development" }),
      listPublishedTools({ toolType: "sdk", sort: "popular", limit: 3, withCount: false }),
      listPublishedTools({ toolType: "repository", sort: "popular", limit: 3, withCount: false }),
      getRelatedVideosForTopic(["claude code", "mcp", "agent", "rag", "eval"], {
        limit: 3,
      }),
    ]);

  const devTools = [...sdks, ...repos].slice(0, 6);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Development" }]} />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-edge pb-8">
        <div>
          <Badge tone="terracotta">Developer Engineering Hub</Badge>
          <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
            Claude Code, Full-Stack, MCP, Agents &amp; Hybrid RAG
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted">
            Production engineering patterns, SDKs, Cookbook recipes, and interactive config
            utilities for integrating Claude into TypeScript, Python, and PostgreSQL architectures.
          </p>
        </div>
        <Link
          href="/build"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-xs font-medium text-on-accent hover:bg-accent-hover"
        >
          Open Builder Utilities &rarr;
        </Link>
        <div className="w-full">
          <SectionNav section="build" />
        </div>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {DEV_TRACKS.map((track) => {
          const Icon = track.icon;
          return (
            <Link key={track.title} href={track.href} className="block h-full">
              <Card variant="interactive" className="flex h-full flex-col justify-between p-5">
                <div>
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h2 className="font-editorial mt-3 text-lg font-semibold text-ink">
                    {track.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-ink-muted">{track.desc}</p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-medium text-accent-text">
                  <span>Explore track</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {devTools.length > 0 && (
        <section className="mt-12">
          <div className="flex items-end justify-between gap-2">
            <h2 className="font-editorial text-2xl font-semibold text-ink">
              Official SDKs &amp; Developer Repositories
            </h2>
            <Link href="/discover?type=sdk" className="text-xs font-medium text-accent-text hover:underline">
              View all SDKs &amp; Repos &rarr;
            </Link>
          </div>
          <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {devTools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        </section>
      )}

      <div className="mt-12">
        <RelatedVideosSection
          title="Developer, MCP &amp; LangGraph Videos"
          videos={relatedVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>

      <section className="mt-12">
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          Technical Engineering Guides
        </h2>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          {tutorials.map((tut) => (
            <Link key={tut.slug} href={`/learn/${tut.slug}`}>
              <Card variant="interactive" className="p-6">
                <div className="flex justify-between">
                  <Badge tone="neutral">{tut.contentType}</Badge>
                  <span className="text-xs text-ink-subtle">{tut.estimatedMinutes} min</span>
                </div>
                <h3 className="font-editorial mt-3 text-xl font-semibold text-ink">
                  {tut.title}
                </h3>
                <p className="mt-2 text-sm text-ink-muted">{tut.summary}</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
