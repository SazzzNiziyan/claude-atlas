import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Code2,
  Compass,
  Database,
  Film,
  Layers,
  Plug,
  ShieldCheck,
  Terminal,
  Workflow,
  Wrench,
} from "lucide-react";
import DiscoverPage from "@/app/discover/page";
import {
  MarketlyHero,
  type SupportedPlatformIdentity,
} from "@/components/marketly/MarketlyHero";
import { MarketlyRecentlyAdded } from "@/components/marketly/MarketlyRecentlyAdded";
import { MarketlyResourceRow } from "@/components/marketly/MarketlyResourceRow";
import { MarketlySectionTabs } from "@/components/marketly/MarketlySectionTabs";
import { Card } from "@/components/ui/primitives";
import { getMarketplaceCounts } from "@/lib/marketly/directory";
import { cachedPublic } from "@/lib/public-cache";
import { buildMetadata } from "@/lib/seo";
import {
  getPublishedToolCountsByType,
  listPublishedTools,
  type CatalogTool,
} from "@/lib/catalog";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "Marketly — AI Tools, Skills, Plugins & MCP Marketplace | Claude Atlas",
  description:
    "Discover verified Skills, MCP servers, plugins, connectors, and AI tools across Claude Code, Cursor, Gemini, Windsurf, and OpenAI Codex.",
  path: "/marketly",
});

const PLATFORM_CANDIDATES: Array<{ id: string; name: string; needle: string; query: string }> = [
  { id: "claude-code", name: "Claude Code", needle: "claude code", query: "Claude Code" },
  { id: "claude", name: "Claude", needle: "claude", query: "Claude" },
  { id: "cursor", name: "Cursor", needle: "cursor", query: "Cursor" },
  { id: "gemini", name: "Gemini", needle: "gemini", query: "Gemini" },
  { id: "windsurf", name: "Windsurf", needle: "windsurf", query: "Windsurf" },
  { id: "openai-codex", name: "OpenAI Codex", needle: "codex", query: "Codex" },
  { id: "chatgpt", name: "ChatGPT", needle: "chatgpt", query: "ChatGPT" },
];

const POPULAR_CATEGORIES = [
  { label: "MCP Servers", href: "/marketly/mcp", icon: Plug, hint: "Model Context Protocol" },
  { label: "Agent Skills", href: "/marketly/skills", icon: Terminal, hint: "SKILL.md playbooks" },
  { label: "Plugins", href: "/marketly/plugins", icon: Layers, hint: "Claude Code extensions" },
  { label: "Connectors", href: "/marketly/others/integrations/connectors", icon: Compass, hint: "SaaS & API bridges" },
  { label: "AI Agents", href: "/marketly/others/agents-automation/agents", icon: Bot, hint: "Autonomous workflows" },
  { label: "Frontend & UI Code", href: "/marketly/plugins/code/frontend-ui", icon: Code2, hint: "React, Next.js & UI" },
  { label: "Databases", href: "/marketly/mcp/code/databases", icon: Database, hint: "Postgres, SQL & data stores" },
  { label: "Workflow Automation", href: "/marketly/plugins/productivity/workflow-automation", icon: Workflow, hint: "n8n & webhooks" },
  { label: "Security", href: "/marketly/plugins/quality/security", icon: ShieldCheck, hint: "Scanning & secure dev" },
  { label: "Design & UI/UX", href: "/marketly/skills/creative-media/design-ui-ux", icon: Film, hint: "Figma, diagrams & media" },
];

const CONTINUE_EXPLORING = [
  {
    title: "Learn Hub",
    desc: "Goal-based course recommendations, Academy paths, and YouTube tutorials.",
    href: "/learn",
    icon: BookOpen,
  },
  {
    title: "Build Hub",
    desc: "10 interactive engineering disciplines including Claude Code Studio.",
    href: "/build",
    icon: Wrench,
  },
  {
    title: "Creative Studio",
    desc: "AI Video Generation, 3D & Blender MCP, Motion Graphics, and Audio.",
    href: "/creative-studio",
    icon: Film,
  },
  {
    title: "Automation Studio",
    desc: "11 automation blueprints including n8n + Claude customer support.",
    href: "/build/automation",
    icon: Workflow,
  },
];

function computeSupportedPlatforms(tools: CatalogTool[]): SupportedPlatformIdentity[] {
  const haystacks = tools.map((t) =>
    `${t.name} ${t.tagline} ${t.description} ${t.tags.join(" ")} ${t.compatibility
      .map((c) => c.surface)
      .join(" ")}`.toLowerCase(),
  );

  const verified: SupportedPlatformIdentity[] = [];
  for (const cand of PLATFORM_CANDIDATES) {
    const count = haystacks.filter((h) => h.includes(cand.needle)).length;
    if (count > 0) {
      verified.push({ id: cand.id, name: cand.name, count, query: cand.query });
    }
  }
  return verified;
}

export default async function MarketlyHomepage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const hasFilters = Boolean(
    params.section ||
      params.group ||
      params.category ||
      params.q ||
      (params.type && params.type !== "all") ||
      (params.origin && params.origin !== "all") ||
      (params.difficulty && params.difficulty !== "all") ||
      (params.surface && params.surface !== "all") ||
      params.sort ||
      params.page,
  );

  // Preserve full 3-zone filtered Catalogue Explorer when filter query params are active
  if (hasFilters) {
    return <DiscoverPage searchParams={searchParams} />;
  }

  const [{ tools: popularTools, totalCount }, { tools: recentTools }, counts, marketCounts] = await Promise.all([
    // Public listings, cached in memory only for 2 minutes: the rows are large (~0.5 MB),
    // so Redis would cost bandwidth without beating an indexed Postgres read.
    cachedPublic("marketly:popular200:v1", 120, () => listPublishedTools({ sort: "popular", limit: 200 }), {
      l2: false,
      shouldCache: (r) => r.dbConnected,
    }),
    cachedPublic(
      "marketly:recent36:v1",
      120,
      () => listPublishedTools({ sort: "recent", limit: 36, withCount: false }),
      { l2: false, shouldCache: (r) => r.dbConnected },
    ),
    getPublishedToolCountsByType(),
    getMarketplaceCounts(),
  ]);

  const platforms = computeSupportedPlatforms(popularTools);
  const sectionCounts = marketCounts.bySection;
  const featuredResources = popularTools.filter((t) => t.isFeatured).slice(0, 6);
  const popularResources = popularTools.slice(0, 6);

  // Derive genuine search suggestions from real catalog records
  const dynamicSuggestions = Array.from(
    new Set([
      ...(popularTools.some((t) => /blender/i.test(t.name)) ? ["Blender MCP"] : []),
      ...(popularTools.some((t) => /github/i.test(t.name)) ? ["GitHub"] : []),
      ...(popularTools.some((t) => /supabase/i.test(t.name)) ? ["Supabase MCP"] : []),
      ...(popularTools.some((t) => /playwright/i.test(t.name)) ? ["Playwright"] : []),
      "Claude Code",
      "Browser automation",
    ]),
  ).slice(0, 6);

  return (
    <div>
      {/* 1. Dark Dotted-Grid Hero + Rotating AI Ecosystem Identity + Search */}
      <MarketlyHero
        platforms={platforms}
        suggestions={dynamicSuggestions}
        totalResources={marketCounts.total || counts.total || totalCount}
      />

      {/* Primary Marketly submenu: Skills / MCP Servers / Plugins / Others */}
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <MarketlySectionTabs counts={sectionCounts} />
        <dl
          aria-label="Catalogue counts"
          className="mt-4 grid grid-cols-2 gap-3 text-center sm:grid-cols-3 lg:grid-cols-6"
        >
          {[
            ["Skills", sectionCounts.skills],
            ["MCP Servers", sectionCounts.mcp],
            ["Plugins", sectionCounts.plugins],
            ["Official", marketCounts.official],
            ["Community", marketCounts.community],
            ["Unverified", marketCounts.unverified],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-edge bg-surface px-3 py-2.5">
              <dt className="text-[11px] uppercase tracking-wider text-ink-subtle">{label}</dt>
              <dd className="font-mono-code text-lg font-semibold text-ink">{Number(value).toLocaleString()}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-[11px] text-ink-subtle">
          Live counts from the Claude Atlas catalogue
          {marketCounts.dbConnected ? "" : " (database unavailable: showing the bundled snapshot)"}. Official, Community
          and Unverified reflect evidence of publisher identity, not quality or safety.
        </p>
      </div>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
        {/* A. Featured Resources / Collections */}
        {featuredResources.length > 0 && (
          <section id="collections" className="scroll-mt-24" aria-labelledby="featured-heading">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 id="featured-heading" className="font-editorial text-2xl font-semibold text-ink">
                  Featured Resources
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Verified Skills, MCP servers, and official integrations selected for immediate utility.
                </p>
              </div>
              <Link
                href="/discover"
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text hover:underline"
              >
                Browse full directory <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featuredResources.map((tool) => (
                <MarketlyResourceRow key={tool.slug} tool={tool} />
              ))}
            </div>
          </section>
        )}

        {/* B. Popular Resources (Honest ranking from verified catalog popularityScore) */}
        <section aria-labelledby="popular-heading">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="popular-heading" className="font-editorial text-2xl font-semibold text-ink">
                Popular Resources
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Ranked from verified ecosystem metadata and community signals.
              </p>
            </div>
            <Link
              href="/discover?sort=popular"
              className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text hover:underline"
            >
              View all popular <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {popularResources.map((tool) => (
              <MarketlyResourceRow key={tool.slug} tool={tool} />
            ))}
          </div>
        </section>

        {/* C. Recently Added (Interactive Type Filter Tabs) */}
        <section id="recently-added" className="scroll-mt-24" aria-label="Recently added resources">
          <MarketlyRecentlyAdded tools={recentTools} />
        </section>

        {/* D. Popular Categories */}
        <section id="categories" className="scroll-mt-24" aria-labelledby="categories-heading">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="categories-heading" className="font-editorial text-2xl font-semibold text-ink">
                Popular Categories
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Jump straight into filtered Marketly results by tool type or domain.
              </p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {POPULAR_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.label}
                  href={cat.href}
                  className="group flex items-center gap-3 rounded-xl border border-edge bg-surface p-3.5 transition-colors hover:border-terracotta hover:bg-surface-elevated"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink group-hover:text-accent-text">
                      {cat.label}
                    </p>
                    <p className="truncate text-[11px] text-ink-subtle">{cat.hint}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* E. Continue Exploring */}
        <section aria-labelledby="continue-heading" className="border-t border-edge pt-10">
          <h2 id="continue-heading" className="font-editorial text-2xl font-semibold text-ink">
            Continue Exploring Claude Atlas
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Move seamlessly from discovering tools in Marketly to learning and building with them.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CONTINUE_EXPLORING.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href} className="block h-full">
                  <Card variant="interactive" className="flex h-full flex-col justify-between p-5">
                    <div>
                      <Icon className="h-5 w-5 text-accent-text" aria-hidden="true" />
                      <h3 className="font-editorial mt-3 text-lg font-semibold text-ink">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-ink-muted">{item.desc}</p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-accent-text">
                      Open <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
