import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Code2,
  Compass,
  Database,
  FileText,
  Film,
  Globe,
  Plug,
  Sparkles,
  Terminal,
  Workflow,
  Wrench,
  Zap,
} from "lucide-react";
import { auth } from "@/auth";
import { OpenAssistantButton } from "@/components/assistant/OpenAssistantButton";
import { BuildTopologyLazy } from "@/components/build/BuildTopologyLazy";
import { NewToClaudeOnboarding } from "@/components/build/NewToClaudeOnboarding";
import { SectionNav } from "@/components/layout/SectionNav";
import { Badge, Breadcrumbs, Card } from "@/components/ui/primitives";
import { BUILD_DISCIPLINES, type BuildDisciplineCard } from "@/lib/build-disciplines";
import { buildMetadata } from "@/lib/seo";

export const metadata = buildMetadata({
  title: "Build Hub — Claude Code, Agents, MCP & Automation | Claude Atlas",
  description:
    "Practical engineering guides and blueprints for Claude Code, API development, MCP servers, AI agents, Creative Studio, and n8n automation.",
  path: "/build",
});

export const dynamic = "force-dynamic";

const ICON_MAP: Record<BuildDisciplineCard["iconKey"], typeof Terminal> = {
  terminal: Terminal,
  film: Film,
  globe: Globe,
  bot: Bot,
  plug: Plug,
  database: Database,
  workflow: Workflow,
  code: Code2,
  filetext: FileText,
  zap: Zap,
};

export default async function BuildHubPage() {
  const session = await auth().catch(() => null);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Build" }]} />

      <div className="border-b border-edge pb-8">
        <Badge tone="terracotta">Guided Build Hub</Badge>
        <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-editorial text-4xl font-semibold tracking-tight text-ink">
              Build Real Systems with Claude
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-muted">
              Choose a dedicated interactive build studio—from Claude Code and Creative Studio to
              MCP servers, AI agents, hybrid RAG, and n8n automation. Every discipline walks you
              through prerequisites, stage-by-stage workflows, real Marketly tools, and verification.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href="#new-to-claude"
              className="inline-flex items-center gap-2 rounded-lg bg-terracotta px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-terracotta-dark"
            >
              <Compass className="h-4 w-4" />
              New to Claude? Start Guided Path
            </a>
            <Link
              href="/build/utilities"
              className="inline-flex items-center gap-2 rounded-lg border border-edge bg-surface px-4 py-2.5 text-sm font-medium text-ink transition hover:border-terracotta"
            >
              <Wrench className="h-4 w-4 text-terracotta" />
              Builder Utilities
            </Link>
            <OpenAssistantButton
              label="Ask AI Assistant"
              prefillQuery="How do I connect Claude Code to an MCP server and build an AI agent?"
            />
          </div>
        </div>
        <SectionNav section="build" />
      </div>

      {/* Interactive 3D Isometric Workflow Topology Preview */}
      <section className="mt-8">
        <BuildTopologyLazy title="Claude Build Architecture — Planning, Tooling, Execution & Verification" />
      </section>

      {/* 10 Ordered Build Disciplines */}
      <section className="mt-10" aria-labelledby="build-disciplines-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="build-disciplines-heading" className="font-editorial text-2xl font-semibold text-ink">
              10 Build Disciplines
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Every card opens an interactive guide with workflow stages, Skills, and Marketly integrations.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {BUILD_DISCIPLINES.map((discipline) => {
            const Icon = ICON_MAP[discipline.iconKey];
            const isCreative = Boolean(discipline.featured);
            return (
              <Link
                key={discipline.slug}
                href={discipline.href}
                className={isCreative ? "md:col-span-2 lg:col-span-2" : undefined}
              >
                <Card
                  className={
                    isCreative
                      ? "group flex h-full flex-col justify-between border-terracotta/40 bg-gradient-to-br from-surface via-surface to-terracotta-soft/20 p-6 transition hover:border-terracotta hover:shadow-md"
                      : "group flex h-full flex-col justify-between p-5 transition hover:border-terracotta"
                  }
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={
                          isCreative
                            ? "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-terracotta text-white shadow-sm"
                            : "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-terracotta-soft text-terracotta"
                        }
                      >
                        <Icon className={isCreative ? "h-7 w-7" : "h-5 w-5"} />
                      </div>
                      <div className="flex items-center gap-2">
                        {isCreative && (
                          <Badge tone="terracotta">
                            <Sparkles className="mr-1 inline h-3 w-3" /> Featured Studio
                          </Badge>
                        )}
                        <span className="rounded border border-edge px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                          #{discipline.order}
                        </span>
                      </div>
                    </div>

                    <h3
                      className={
                        isCreative
                          ? "font-editorial mt-4 text-2xl font-semibold text-ink group-hover:text-terracotta"
                          : "font-editorial mt-4 text-lg font-semibold text-ink group-hover:text-terracotta"
                      }
                    >
                      {discipline.title}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-terracotta">{discipline.tagline}</p>
                    <p
                      className={
                        isCreative
                          ? "mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted"
                          : "mt-2 text-sm leading-relaxed text-ink-muted"
                      }
                    >
                      {discipline.summary}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {discipline.recommendedSkills.slice(0, 3).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-ink-muted"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-edge pt-3 text-xs font-semibold text-terracotta">
                    <span>
                      {isCreative
                        ? "Explore 12 Creative Workflows (AI Video, 3D & Blender, Audio)"
                        : "Open interactive build guide"}
                    </span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Guided Onboarding Section */}
      <section id="new-to-claude" className="mt-12 scroll-mt-24">
        <NewToClaudeOnboarding isAuthenticated={Boolean(session?.user?.id)} />
      </section>
    </div>
  );
}
