import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Code2,
  Compass,
  Film,
  Gauge,
  MessageSquareText,
  PlayCircle,
  Search,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import { ToolCard } from "@/components/catalog/ToolCard";
import { MotionReveal } from "@/components/ui/motion-reveal";
import { AlertBanner, Badge, Card, Input } from "@/components/ui/primitives";
import { listPublishedTools, listTutorialsMetadata } from "@/lib/catalog";
import { listPublishedVideos } from "@/lib/videos";

export const dynamic = "force-dynamic";

const MODULE_PILLARS = [
  {
    href: "/discover",
    title: "Discovery Directory",
    desc: "Verified Skills, Plugins, MCP servers, Connectors, and Agents with compatibility matrices.",
    icon: Compass,
  },
  {
    href: "/learn",
    title: "Structured Education",
    desc: "Claude Academy courses, beginner to advanced tutorials, and tracked learning paths.",
    icon: BookOpen,
  },
  {
    href: "/creative-studio",
    title: "Creative Studio",
    desc: "Motion graphics, video & film previs, reels, image generation, 3D, audio, and editing.",
    icon: Film,
  },
  {
    href: "/development",
    title: "Engineering Hub",
    desc: "Claude Code, full-stack, DevOps, MCP SDKs, LangGraph agents, and pgvector RAG.",
    icon: Code2,
  },
  {
    href: "/automation",
    title: "Automation Library",
    desc: "n8n pipelines, HMAC webhooks, browser QA, and resilient multi-agent workflows.",
    icon: Workflow,
  },
  {
    href: "/mastery",
    title: "Prompt & Cost Mastery",
    desc: "Context engineering, prompt caching, token budgets, model routing, and security.",
    icon: Gauge,
  },
];

export default async function HomePage() {
  const [{ tools, totalCount, dbConnected }, { tutorials }, { videos }] = await Promise.all([
    listPublishedTools({ sort: "popular" }),
    listTutorialsMetadata(),
    listPublishedVideos({ sort: "popular" }),
  ]);

  const featuredTools = tools.filter((t) => t.isFeatured).slice(0, 3);
  const featuredTutorials = tutorials.slice(0, 3);
  const academyCount = tools.filter((t) => t.toolType === "course").length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Editorial Search-First Hero */}
      <MotionReveal>
        <section className="rounded-2xl border border-edge bg-surface p-6 shadow-[var(--shadow-card)] sm:p-10 lg:p-14">
          <div className="max-w-3xl">
            <Badge tone="terracotta">
              Independent Ecosystem · Not an Official Anthropic Product
            </Badge>
            <h1 className="font-editorial mt-5 text-4xl font-semibold tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Discover. Learn. Build. Automate.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-ink-muted sm:text-lg">
              Claude Atlas is an independent educational platform, verified MCP &amp;
              plugin directory, and GenAI engineering knowledge hub—connecting official
              documentation, Academy courses, and real-world developer workflows.
            </p>

            {/* Search-first command bar */}
            <form
              action="/videos/search"
              method="GET"
              role="search"
              aria-label="Global Claude Atlas search"
              className="mt-7 flex flex-col gap-2.5 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-ink-subtle"
                  aria-hidden="true"
                />
                <label htmlFor="home-hero-search" className="sr-only">
                  Search tools, skills, MCP servers, courses, or videos
                </label>
                <Input
                  id="home-hero-search"
                  name="q"
                  placeholder="Search 645+ skills, MCP servers, plugins, Claude Academy, or videos..."
                  className="h-11 pl-10 text-sm"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-accent px-5 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover cursor-pointer"
              >
                Search Atlas
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/discover"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink transition-colors hover:bg-muted"
              >
                Explore Directory ({totalCount})
              </Link>
              <Link
                href="/learn"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink transition-colors hover:bg-muted"
              >
                Learning Paths &amp; Academy
              </Link>
              <Link
                href="/videos"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-sm font-medium text-ink transition-colors hover:bg-muted"
              >
                <PlayCircle className="h-4 w-4 text-accent-text" aria-hidden="true" />
                Video Learning Hub
              </Link>
              <Link
                href="/assistant"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-accent-border bg-accent-soft px-4 text-sm font-medium text-accent-text transition-colors hover:opacity-90"
              >
                <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                Ask RAG Assistant
              </Link>
            </div>
          </div>

          {/* Grounded Coverage Strip */}
          <dl className="mt-10 grid grid-cols-2 gap-4 border-t border-edge pt-6 sm:grid-cols-4">
            <div>
              <dt className="text-xs font-medium text-ink-muted">Verified Ecosystem</dt>
              <dd className="font-mono-code mt-1 text-2xl font-semibold text-ink">
                {totalCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">Claude Academy Courses</dt>
              <dd className="font-mono-code mt-1 text-2xl font-semibold text-ink">
                {academyCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">Curated Videos</dt>
              <dd className="font-mono-code mt-1 text-2xl font-semibold text-ink">
                {videos.length}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-muted">Curriculum Guides</dt>
              <dd className="font-mono-code mt-1 text-2xl font-semibold text-ink">
                {tutorials.length}
              </dd>
            </div>
          </dl>

          {!dbConnected && (
            <AlertBanner tone="warning" className="mt-6">
              Database notice: PostgreSQL is currently unreachable in this environment; showing the verified static ecosystem snapshot ({totalCount} tools &amp; {videos.length} videos). Run{" "}
              <code className="font-mono-code break-all">
                docker compose up -d postgres redis &amp;&amp; pnpm db:migrate &amp;&amp; pnpm db:seed
              </code>{" "}
              for live persistence.
            </AlertBanner>
          )}
        </section>
      </MotionReveal>

      {/* Six Core Modules */}
      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-3xl font-semibold text-ink">
              Six Disciplines, One Coherent Atlas
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              Every public learning and discovery module works cleanly without signing in.
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {MODULE_PILLARS.map((mod, idx) => {
            const Icon = mod.icon;
            return (
              <MotionReveal key={mod.href} delay={idx * 0.04}>
                <Link href={mod.href} className="block h-full">
                  <Card variant="interactive" className="h-full p-6">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="font-editorial mt-4 text-xl font-semibold text-ink">
                      {mod.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                      {mod.desc}
                    </p>
                  </Card>
                </Link>
              </MotionReveal>
            );
          })}
        </div>
      </section>

      {/* Featured Verified Tools */}
      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-3xl font-semibold text-ink">
              Verified Skills, MCP Servers &amp; Plugins
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Deduplicated official Anthropic and community listings with provenance.
            </p>
          </div>
          <Link
            href="/discover"
            className="text-sm font-medium text-accent-text hover:underline"
          >
            View all ({totalCount}) &rarr;
          </Link>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featuredTools.map((tool) => (
            <ToolCard
              key={tool.slug}
              tool={tool}
              compareHref={`/discover/compare?tools=${tool.slug}`}
            />
          ))}
        </div>
      </section>

      {/* Featured Curriculum */}
      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-3xl font-semibold text-ink">
              Editorial Curriculum &amp; Project Guides
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Managed in Sanity CMS with step-by-step progress tracking in PostgreSQL.
            </p>
          </div>
          <Link
            href="/learn"
            className="text-sm font-medium text-accent-text hover:underline"
          >
            Browse curriculum &rarr;
          </Link>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {featuredTutorials.map((tut) => (
            <Link key={tut.slug} href={`/learn/${tut.slug}`} className="block">
              <Card variant="interactive" className="h-full p-6">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="neutral">{tut.contentType.replace("_", " ")}</Badge>
                  <span className="text-xs text-ink-subtle">{tut.estimatedMinutes} min</span>
                </div>
                <h3 className="font-editorial mt-4 text-xl font-semibold text-ink">
                  {tut.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {tut.summary}
                </p>
                <div className="mt-4 flex items-center justify-between text-xs text-ink-subtle">
                  <span className="capitalize">{tut.difficulty}</span>
                  <span className="font-medium text-accent-text">Open guide &rarr;</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Governance & Trust Bar */}
      <section className="mt-16 rounded-2xl border border-edge bg-elevated p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-verified">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Human-in-the-Loop Governance &amp; Hard Guardrails
            </div>
            <h3 className="font-editorial mt-2 text-2xl font-semibold text-ink">
              AI assists discovery; humans authorize publication.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Automated LangGraph discovery runs validate official sources against
              robots.txt and SSRF allowlists, deduplicate cross-site mirrors, and pause
              at a mandatory moderator review gate before entering the directory or RAG corpus.
            </p>
          </div>
          <Link
            href="/marketplace/submit"
            className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg bg-accent px-5 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
          >
            Submit to Marketplace
          </Link>
        </div>
      </section>
    </div>
  );
}
