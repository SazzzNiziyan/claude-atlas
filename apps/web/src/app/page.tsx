import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Boxes,
  Code2,
  Compass,
  ExternalLink,
  Film,
  Gauge,
  GraduationCap,
  Layers,
  PlayCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
  Workflow,
} from "lucide-react";
import { auth } from "@/auth";
import { ToolCard } from "@/components/catalog/ToolCard";
import { MotionReveal } from "@/components/ui/motion-reveal";
import { AlertBanner, Badge, Card, Input } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import { HomeHeroPixelBlast } from "@/components/visuals/HomeHeroPixelBlast";
import { listPublishedTools, listTutorialsMetadata } from "@/lib/catalog";
import { CREATIVE_CATEGORIES } from "@/lib/creative-studio";
import { CLAUDE_PRODUCTS, OFFICIAL_EXTERNAL_RESOURCES } from "@/lib/products";
import { listPublishedVideos, listVideoLearningPaths } from "@/lib/videos";

export const dynamic = "force-dynamic";

const MODULE_PILLARS = [
  {
    href: "/marketly",
    title: "Marketly",
    desc: "Verified Skills, Plugins, MCP servers, Connectors, SDKs, and documentation with provenance.",
    icon: Compass,
  },
  {
    href: "/learn",
    title: "Learn & Academy",
    desc: "Claude Academy courses, goal-based course recommender, videos, and tracked learning paths.",
    icon: BookOpen,
  },
  {
    href: "/creative-studio",
    title: "Creative Studio",
    desc: "12 visual & audio disciplines covering AI Video, 3D & Blender, Motion Graphics, Audio & Design.",
    icon: Film,
  },
  {
    href: "/build",
    title: "Build Hub",
    desc: "Claude Code, App & Web, AI Agents, MCP Development, hybrid RAG, and guided onboarding.",
    icon: Code2,
  },
  {
    href: "/build/automation",
    title: "Automation Studio",
    desc: "n8n pipelines, connectors, browser QA, and resilient multi-agent workflows.",
    icon: Workflow,
  },
  {
    href: "/mastery",
    title: "Prompt & Cost Mastery",
    desc: "Context hygiene, prompt caching breakpoints, token budgets, model routing, and security.",
    icon: Gauge,
  },
];

const TOPIC_SUGGESTIONS = [
  { label: "New to Claude?", href: "/build/claude-code#onboarding" },
  { label: "MCP Servers", href: "/marketly?type=mcp" },
  { label: "Claude Code", href: "/build/claude-code" },
  { label: "Agent Skills", href: "/marketly?type=skill" },
  { label: "Creative Studio", href: "/creative-studio" },
  { label: "n8n Automation", href: "/build/automation" },
  { label: "Blender MCP", href: "/creative-studio/3d-modelling-and-animation" },
  { label: "Prompt Caching", href: "/mastery" },
];

export default async function HomePage() {
  const [session, { tools, totalCount, dbConnected }, { tutorials }, { videos }, learningPaths] =
    await Promise.all([
      auth().catch(() => null),
      listPublishedTools({ sort: "popular" }),
      listTutorialsMetadata(),
      listPublishedVideos({ sort: "recent" }),
      listVideoLearningPaths(),
    ]);

  const featuredTools = tools.filter((t) => t.isFeatured).slice(0, 3);
  const featuredTutorials = tutorials.slice(0, 3);
  const featuredVideos = videos.slice(0, 3);
  const academyCourses = tools.filter((t) => t.toolType === "course").slice(0, 3);
  const cookbookUpdates = tools
    .filter(
      (t) =>
        t.sourceName?.includes("cookbooks") ||
        t.slug.includes("code-review") ||
        t.slug.includes("agent-sdk"),
    )
    .slice(0, 4);
  const automationTools = tools
    .filter(
      (t) =>
        t.toolType === "connector" ||
        t.toolType === "agent" ||
        t.name.toLowerCase().includes("n8n"),
    )
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* 1. Editorial Search-First Hero (with exclusive PixelBlast WebGL2 background) */}
      <MotionReveal>
        <section className="relative overflow-hidden rounded-2xl border border-edge bg-surface p-6 shadow-[var(--shadow-card)] sm:p-10 lg:p-12">
          <HomeHeroPixelBlast />
          <div className="relative z-10 grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-accent-text">
                Independent Educational Ecosystem · Not an Official Anthropic Product
              </p>
              <h1 className="font-editorial mt-3 text-4xl font-semibold tracking-tight text-ink sm:text-5xl lg:text-6xl">
                Discover. Learn. Build. Automate.
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
                Your interactive atlas for the entire Claude ecosystem—curating verified Skills,
                MCP servers, plugins, Claude products, Academy coursework, Creative Studio
                playbooks, and developer tutorials.
              </p>

              {/* Prominent Global Search */}
              <form
                action="/discover"
                method="GET"
                role="search"
                aria-label="Global Claude Atlas search"
                className="mt-6 flex flex-col gap-2.5 sm:flex-row"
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
                    placeholder={`Search ${totalCount.toLocaleString()} verified tools, Academy courses, docs & videos...`}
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

              {/* Search Suggestions & Popular Topics */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-ink-subtle">Popular topics:</span>
                {TOPIC_SUGGESTIONS.map((topic) => (
                  <Link
                    key={topic.label}
                    href={topic.href}
                    className="rounded-full border border-edge bg-elevated px-3 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-accent-brand/60 hover:text-ink"
                  >
                    {topic.label}
                  </Link>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/discover"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-elevated border border-edge-strong px-4 text-sm font-medium text-ink transition-colors hover:bg-muted"
                >
                  Explore Directory ({totalCount.toLocaleString()})
                </Link>
                <Link
                  href="/learn"
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-elevated"
                >
                  Start Learning Paths
                </Link>
              </div>
            </div>

            {/* Supporting Editorial Preview Card (Clean, No Dashboard Noise) */}
            <div className="lg:col-span-5">
              <div className="rounded-xl border border-edge bg-elevated p-5 space-y-3">
                <span className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-accent-text">
                  Featured Starting Points
                </span>
                {[
                  {
                    href: "/products",
                    title: "Claude Ecosystem Products",
                    meta: `${CLAUDE_PRODUCTS.length} product & primitive guides (Cowork, Code, Managed Agents, SDK, MCP)`,
                    icon: Boxes,
                  },
                  {
                    href: "/creative-studio",
                    title: "Interactive Creative Studio",
                    meta: `${CREATIVE_CATEGORIES.length} disciplines with stage diagrams, demos & prompts`,
                    icon: Sparkles,
                  },
                  {
                    href: "/build",
                    title: "Practical Builder Utilities",
                    meta: "MCP `.mcp.json` generator, `SKILL.md` explorer & cost estimator",
                    icon: Wrench,
                  },
                  {
                    href: "/videos",
                    title: "YouTube Learning Hub",
                    meta: `${videos.length} oEmbed-verified videos from Anthropic, LangChain & n8n`,
                    icon: PlayCircle,
                  },
                ].map((entry) => {
                  const Icon = entry.icon;
                  return (
                    <Link
                      key={entry.href}
                      href={entry.href}
                      className="flex items-start gap-3 rounded-lg border border-edge bg-surface p-3.5 transition-colors hover:border-accent-brand/50"
                    >
                      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent-text">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-editorial text-base font-semibold text-ink">
                          {entry.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                          {entry.meta}
                        </p>
                      </div>
                      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </MotionReveal>

      {/* 2. Explore the Claude Ecosystem Pillars */}
      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-3xl font-semibold text-ink">
              Explore the Claude Ecosystem
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Every public learning, discovery, creative, and builder section works openly without sign-in.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {MODULE_PILLARS.map((mod, idx) => {
            const Icon = mod.icon;
            return (
              <MotionReveal key={mod.href} delay={idx * 0.03}>
                <Link href={mod.href} className="block h-full">
                  <Card variant="interactive" className="h-full p-6">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="font-editorial mt-4 text-xl font-semibold text-ink">
                      {mod.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">{mod.desc}</p>
                  </Card>
                </Link>
              </MotionReveal>
            );
          })}
        </div>
      </section>

      {/* 3. Discover Skills, Plugins & MCP Servers */}
      {featuredTools.length > 0 && (
        <section className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-editorial text-3xl font-semibold text-ink">
                Discover Skills, Plugins &amp; MCP Servers
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Source-verified official Anthropic releases and curated community implementations.
              </p>
            </div>
            <Link href="/discover" className="text-sm font-medium text-accent-text hover:underline">
              Browse all {totalCount.toLocaleString()} resources &rarr;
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
      )}

      {/* 4. Explore Claude Products */}
      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-3xl font-semibold text-ink">
              Explore Claude Products &amp; Agent Primitives
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Architecture, use cases, and getting-started guides linked to official Anthropic docs.
            </p>
          </div>
          <Link href="/products" className="text-sm font-medium text-accent-text hover:underline">
            View all {CLAUDE_PRODUCTS.length} product pages &rarr;
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CLAUDE_PRODUCTS.slice(0, 6).map((prod) => (
            <Link key={prod.slug} href={`/products/${prod.slug}`} className="block h-full">
              <Card variant="interactive" className="flex h-full flex-col justify-between p-5">
                <div>
                  <Badge tone="neutral">{prod.group}</Badge>
                  <h3 className="font-editorial mt-3 text-xl font-semibold text-ink">
                    {prod.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    {prod.tagline}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-accent-text">
                  Read guide <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Learn with Curated Learning Paths & Academy */}
      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-3xl font-semibold text-ink">
              Learn with Guided Paths, Quizzes &amp; Claude Academy
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Structured technical tracks combining official Academy courses, videos, and quizzes.
            </p>
          </div>
          <Link href="/learn" className="text-sm font-medium text-accent-text hover:underline">
            Open Education Hub &rarr;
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
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{tut.summary}</p>
                <div className="mt-4 flex items-center justify-between text-xs text-ink-subtle">
                  <span className="capitalize">{tut.difficulty}</span>
                  <span className="font-medium text-accent-text">Guide + Quiz &rarr;</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>

        {(learningPaths.length > 0 || academyCourses.length > 0) && (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {learningPaths.slice(0, 2).map((lp) => (
              <Link key={lp.slug} href="/videos/learning-paths">
                <Card variant="interactive" className="flex items-center justify-between p-5">
                  <div>
                    <Badge tone="verified">
                      <Layers className="h-3 w-3" aria-hidden="true" />
                      Multi-Format Learning Path
                    </Badge>
                    <h3 className="font-editorial mt-2 text-lg font-semibold text-ink">
                      {lp.title}
                    </h3>
                    <p className="mt-1 text-xs text-ink-muted">
                      {lp.steps.length} guided steps · ~{lp.estimatedMinutes} min
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 6. Featured YouTube Tutorials */}
      <div className="mt-16">
        <RelatedVideosSection
          title="Featured YouTube Tutorials &amp; Engineering Talks"
          subtitle="Verified videos from Anthropic, LangChain, n8n, and AI Engineer with inline playback."
          videos={featuredVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>

      {/* 7. Build with Claude + 8. Explore Creative Workflows */}
      <section className="mt-16 grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col justify-between p-7">
          <div>
            <Badge tone="terracotta">Build with Claude</Badge>
            <h2 className="font-editorial mt-3 text-2xl font-semibold text-ink">
              Interactive Builder Studios &amp; Developer Architecture
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Generate copy-ready `.mcp.json` configurations, author progressive-disclosure
              `SKILL.md` bundles, preview cached Messages API payloads, and inspect agent workflows.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/build"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-xs font-medium text-on-accent hover:bg-accent-hover"
            >
              Open Builder Playgrounds
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/development"
              className="inline-flex h-10 items-center rounded-lg border border-edge-strong bg-elevated px-4 text-xs font-medium text-ink hover:bg-muted"
            >
              Developer Engineering Hub
            </Link>
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-7">
          <div>
            <Badge tone="terracotta">Creative Studio</Badge>
            <h2 className="font-editorial mt-3 text-2xl font-semibold text-ink">
              13 Interactive Creative Disciplines
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Dedicated guides for Motion Graphics, Film Production, Reels, 3D (`bpy`), Audio &amp;
              Music Production, Sound Design, Video Editing, Graphic Design, and Creative Automation.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {CREATIVE_CATEGORIES.slice(0, 6).map((c) => (
                <Link
                  key={c.slug}
                  href={`/creative-studio/${c.slug}`}
                  className="rounded-md border border-edge bg-elevated px-2.5 py-1 text-xs font-medium text-ink hover:border-accent-brand/60 hover:text-accent-text"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
          <div className="mt-6">
            <Link
              href="/creative-studio"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-edge-strong bg-elevated px-4 text-xs font-medium text-ink hover:bg-muted"
            >
              Explore All 13 Creative Categories
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Card>
      </section>

      {/* 9. Discover Automation Possibilities */}
      {automationTools.length > 0 && (
        <section className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-editorial text-3xl font-semibold text-ink">
                Discover Automation Possibilities
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Verified SaaS connectors, n8n workflows, and multi-agent tools from the catalog.
              </p>
            </div>
            <Link href="/automation" className="text-sm font-medium text-accent-text hover:underline">
              Open Automation Library &rarr;
            </Link>
          </div>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {automationTools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        </section>
      )}

      {/* 10. Official Updates, Cookbooks & Developer Resources */}
      <section className="mt-16 grid gap-6 lg:grid-cols-12">
        {cookbookUpdates.length > 0 && (
          <Card className="p-6 lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <Badge tone="verified">Latest Official Additions</Badge>
              <Link href="/discover?q=Cookbook" className="text-xs font-medium text-accent-text hover:underline">
                View Cookbooks &rarr;
              </Link>
            </div>
            <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink">
              Cookbooks, Agent SDK &amp; Code Review Guides
            </h2>
            <ul className="mt-4 space-y-3">
              {cookbookUpdates.map((item) => (
                <li key={item.slug} className="border-b border-edge pb-3 last:border-b-0 last:pb-0">
                  <Link
                    href={`/discover/${item.slug}`}
                    className="text-sm font-semibold text-ink hover:text-accent-text"
                  >
                    {item.name}
                  </Link>
                  <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">{item.tagline}</p>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card className="p-6 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <Badge tone="neutral">Official Documentation Hubs</Badge>
            <Link href="/products#official-resources" className="text-xs font-medium text-accent-text hover:underline">
              All Official Links &rarr;
            </Link>
          </div>
          <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink">
            Direct Anthropic Developer &amp; Academy Destinations
          </h2>
          <ul className="mt-4 space-y-2.5 text-xs">
            {OFFICIAL_EXTERNAL_RESOURCES.slice(0, 5).map((res) => (
              <li key={res.name} className="flex items-center justify-between gap-3 border-b border-edge pb-2.5 last:border-b-0 last:pb-0">
                <div>
                  <p className="font-semibold text-ink">{res.name}</p>
                  <p className="line-clamp-1 text-ink-muted">{res.category}</p>
                </div>
                <a
                  href={res.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 font-medium text-accent-text hover:underline"
                >
                  Open
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {/* 11. Official Claude Academy Highlights */}
      {academyCourses.length > 0 && (
        <section className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-6 w-6 text-accent-text" aria-hidden="true" />
              <h2 className="font-editorial text-2xl font-semibold text-ink">
                Indexed Claude Academy Courses
              </h2>
            </div>
            <Link href="/discover?type=course" className="text-xs font-medium text-accent-text hover:underline">
              Browse all Academy courses &rarr;
            </Link>
          </div>
          <div className="mt-5 grid gap-5 md:grid-cols-3">
            {academyCourses.map((c) => (
              <ToolCard key={c.slug} tool={c} />
            ))}
          </div>
        </section>
      )}

      {/* 12. Governance & Community Submissions Bar */}
      <section className="mt-16 rounded-2xl border border-edge bg-elevated p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-verified">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Human-in-the-Loop Governance &amp; Community Verification
            </div>
            <h3 className="font-editorial mt-2 text-2xl font-semibold text-ink">
              Share authentic community Skills, tools &amp; collections.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Automated discovery checks `robots.txt` rules and SSRF allowlists, removes duplicates,
              and pauses every submission behind moderator approval before publication.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/community"
              className="inline-flex h-11 items-center justify-center rounded-lg border border-edge-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-muted"
            >
              Community Hub
            </Link>
            <Link
              href="/marketplace/submit"
              className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg bg-accent px-5 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
            >
              Submit Resource
            </Link>
          </div>
        </div>

        {!dbConnected && (
          <AlertBanner tone="warning" className="mt-6">
            Snapshot mode: PostgreSQL is currently unreachable; displaying {totalCount.toLocaleString()}{" "}
            verified resources and {videos.length} verified videos from local snapshot files.
          </AlertBanner>
        )}
      </section>
    </div>
  );
}
