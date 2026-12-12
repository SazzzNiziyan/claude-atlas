import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Code2,
  Compass,
  Film,
  Gauge,
  MessageSquareText,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import { ToolCard } from "@/components/catalog/ToolCard";
import { MotionReveal } from "@/components/ui/motion-reveal";
import { Badge, Card } from "@/components/ui/primitives";
import { listPublishedTools, listTutorialsMetadata } from "@/lib/catalog";

export const dynamic = "force-dynamic";

const MODULE_PILLARS = [
  {
    href: "/discover",
    title: "Discovery Directory",
    desc: "Verified Skills, Plugins, MCP servers, Connectors, and Agents with surface compatibility matrices.",
    icon: Compass,
  },
  {
    href: "/learn",
    title: "Structured Education",
    desc: "Beginner to advanced courses, project-based learning paths, and tracked progress.",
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
  const [{ tools, dbConnected }, { tutorials }] = await Promise.all([
    listPublishedTools(),
    listTutorialsMetadata(),
  ]);

  const featuredTools = tools.filter((t) => t.isFeatured).slice(0, 3);
  const featuredTutorials = tutorials.slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Editorial Hero */}
      <MotionReveal>
        <section className="rounded-2xl border border-[#E5DEC9] bg-[#FFFDF9] p-8 sm:p-12 lg:p-16">
          <div className="max-w-3xl">
            <Badge tone="terracotta">
              Independent Ecosystem · Not an Official Anthropic Product
            </Badge>
            <h1 className="font-editorial mt-5 text-4xl font-semibold tracking-tight text-[#1A1918] sm:text-6xl">
              Discover. Learn. Build. Automate.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-[#5E5A54]">
              Claude Atlas is an independent educational platform, curated MCP &amp;
              tool marketplace, and GenAI engineering knowledge base for
              builders, designers, and automation architects.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/discover"
                className="inline-flex items-center gap-2 rounded-lg bg-[#C2593F] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#A74730]"
              >
                Explore Directory
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/learn"
                className="inline-flex items-center gap-2 rounded-lg border border-[#D8D0BE] bg-[#FAF8F4] px-5 py-2.5 text-sm font-medium text-[#1A1918] hover:bg-[#F3EFE6]"
              >
                Start Learning Path
              </Link>
              <Link
                href="/assistant"
                className="inline-flex items-center gap-2 rounded-lg border border-[#E8C5BB] bg-[#F7EAE6] px-5 py-2.5 text-sm font-medium text-[#9E3D26] hover:bg-[#F1DDD7]"
              >
                <MessageSquareText className="h-4 w-4" />
                Ask RAG Assistant
              </Link>
            </div>
          </div>

          {!dbConnected && (
            <p className="mt-6 rounded-lg border border-[#F0DCB4] bg-[#FDF5E6] px-4 py-2.5 text-xs text-[#8B5A12]">
              Database notice: PostgreSQL is currently unreachable in this environment; showing the verified reference catalog. Run <code className="font-mono-code">docker compose up -d postgres redis &amp;&amp; pnpm db:migrate &amp;&amp; pnpm db:seed</code> for live persistence.
            </p>
          )}
        </section>
      </MotionReveal>

      {/* Six Core Modules */}
      <section className="mt-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-3xl font-semibold text-[#1A1918]">
              Six Disciplines, One Coherent Atlas
            </h2>
            <p className="mt-2 text-sm text-[#5E5A54]">
              Every public learning and discovery module works without signing in.
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {MODULE_PILLARS.map((mod, idx) => {
            const Icon = mod.icon;
            return (
              <MotionReveal key={mod.href} delay={idx * 0.04}>
                <Link href={mod.href} className="block h-full">
                  <Card className="h-full p-6 transition-colors hover:border-[#C2593F]/60">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#F7EAE6] text-[#C2593F]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="font-editorial mt-4 text-xl font-semibold text-[#1A1918]">
                      {mod.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5E5A54]">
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
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-3xl font-semibold text-[#1A1918]">
              Verified Skills, MCP Servers &amp; Agents
            </h2>
            <p className="mt-1 text-sm text-[#5E5A54]">
              Human-approved entries with source evidence and surface compatibility.
            </p>
          </div>
          <Link
            href="/discover"
            className="text-sm font-medium text-[#C2593F] hover:underline"
          >
            View all ({tools.length}) &rarr;
          </Link>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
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
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-3xl font-semibold text-[#1A1918]">
              Editorial Curriculum &amp; Project Guides
            </h2>
            <p className="mt-1 text-sm text-[#5E5A54]">
              Managed in Sanity CMS with step-by-step progress tracking in PostgreSQL.
            </p>
          </div>
          <Link
            href="/learn"
            className="text-sm font-medium text-[#C2593F] hover:underline"
          >
            Browse curriculum &rarr;
          </Link>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {featuredTutorials.map((tut) => (
            <Link key={tut.slug} href={`/learn/${tut.slug}`} className="block">
              <Card className="h-full p-6 transition-colors hover:border-[#C2593F]/60">
                <div className="flex items-center justify-between">
                  <Badge tone="neutral">{tut.contentType.replace("_", " ")}</Badge>
                  <span className="text-xs text-[#767067]">{tut.estimatedMinutes} min</span>
                </div>
                <h3 className="font-editorial mt-4 text-xl font-semibold text-[#1A1918]">
                  {tut.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5E5A54]">
                  {tut.summary}
                </p>
                <div className="mt-4 flex items-center justify-between text-xs text-[#767067]">
                  <span className="capitalize">{tut.difficulty}</span>
                  <span className="font-medium text-[#C2593F]">Open guide &rarr;</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Governance & Trust Bar */}
      <section className="mt-16 rounded-2xl border border-[#E5DEC9] bg-[#F3EFE6] p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#265B3F]">
              <ShieldCheck className="h-4 w-4" />
              Human-in-the-Loop Governance &amp; Hard Guardrails
            </div>
            <h3 className="font-editorial mt-2 text-2xl font-semibold text-[#1A1918]">
              AI assists discovery; humans authorize publication.
            </h3>
            <p className="mt-2 text-sm text-[#5E5A54]">
              Automated LangGraph discovery runs validate official sources against
              SSRF allowlists, check duplicates, and pause at a mandatory
              moderator review gate before entering the directory or RAG corpus.
            </p>
          </div>
          <Link
            href="/marketplace/submit"
            className="shrink-0 rounded-lg bg-[#1A1918] px-5 py-3 text-sm font-medium text-white hover:bg-[#33312F]"
          >
            Submit to Marketplace
          </Link>
        </div>
      </section>
    </div>
  );
}
