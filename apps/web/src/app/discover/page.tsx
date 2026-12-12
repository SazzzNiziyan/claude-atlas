import Link from "next/link";
import { ChevronLeft, ChevronRight, Compass, Search, SlidersHorizontal } from "lucide-react";
import { ToolCard } from "@/components/catalog/ToolCard";
import { Badge, Breadcrumbs, Card, EmptyState, Input, Select } from "@/components/ui/primitives";
import { listPublishedTools } from "@/lib/catalog";

export const dynamic = "force-dynamic";

const TOOL_TYPES = [
  { key: "all", label: "All Types" },
  { key: "mcp", label: "MCP Servers" },
  { key: "plugin", label: "Plugins" },
  { key: "skill", label: "Skills" },
  { key: "documentation", label: "Documentation" },
  { key: "repository", label: "Repositories" },
  { key: "course", label: "Academy Courses" },
  { key: "sdk", label: "SDKs" },
  { key: "connector", label: "Connectors" },
  { key: "agent", label: "Agents" },
  { key: "template", label: "Templates" },
  { key: "framework", label: "Frameworks" },
  { key: "workflow", label: "Workflows" },
];

const PAGE_SIZE = 24;

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    type?: string;
    pricing?: string;
    surface?: string;
    origin?: string;
    difficulty?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const activeType = params.type ?? "all";
  const activePricing = params.pricing ?? "all";
  const activeSurface = params.surface ?? "all";
  const activeOrigin = params.origin ?? "all";
  const activeDifficulty = params.difficulty ?? "all";
  const activeSort =
    params.sort === "rating" || params.sort === "recent" ? params.sort : "popular";
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const query = params.q ?? "";

  const { tools, totalCount, page, totalPages } = await listPublishedTools({
    q: query,
    toolType: activeType,
    pricing: activePricing,
    surface: activeSurface,
    origin: activeOrigin,
    difficulty: activeDifficulty,
    sort: activeSort,
    page: requestedPage,
    limit: PAGE_SIZE,
  });

  const compareSlugs = tools.slice(0, 3).map((t) => t.slug).join(",");

  function buildHref(overrides: Record<string, string | number>) {
    const next = new URLSearchParams();
    const merged: Record<string, string> = {
      q: query,
      type: activeType,
      pricing: activePricing,
      surface: activeSurface,
      origin: activeOrigin,
      difficulty: activeDifficulty,
      sort: activeSort,
      page: String(page),
      ...Object.fromEntries(Object.entries(overrides).map(([k, v]) => [k, String(v)])),
    };
    for (const [k, v] of Object.entries(merged)) {
      if (v && v !== "all" && !(k === "page" && v === "1") && !(k === "sort" && v === "popular")) {
        next.set(k, v);
      }
    }
    const qs = next.toString();
    return qs ? `/discover?${qs}` : "/discover";
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Discover Directory" }]} />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-edge pb-8">
        <div>
          <Badge tone="terracotta">Discovery Directory</Badge>
          <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
            Skills, Plugins, MCP Servers, Connectors &amp; Agents
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted">
            Filter verified Anthropic official releases and curated community resources by artifact type, difficulty, origin, or surface compatibility.
          </p>
        </div>

        <Link
          href={`/discover/compare${compareSlugs ? `?tools=${compareSlugs}` : ""}`}
          className="inline-flex h-10 items-center rounded-lg border border-edge-strong bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-elevated"
        >
          Compare Side-by-Side
        </Link>
      </div>

      {/* Filters */}
      <Card className="mt-6 p-5">
        <form className="grid gap-3 md:grid-cols-6" method="GET">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-subtle" aria-hidden="true" />
            <label htmlFor="discover-search" className="sr-only">
              Search directory
            </label>
            <Input
              id="discover-search"
              name="q"
              defaultValue={query}
              placeholder="Search plugins, MCP servers, skills, docs, Academy..."
              className="pl-9"
            />
          </div>

          <Select name="type" defaultValue={activeType} aria-label="Filter by type">
            {TOOL_TYPES.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </Select>

          <Select name="origin" defaultValue={activeOrigin} aria-label="Filter by source origin">
            <option value="all">Official &amp; Community</option>
            <option value="official">Official Sources Only</option>
            <option value="community">Community Sources Only</option>
          </Select>

          <Select name="difficulty" defaultValue={activeDifficulty} aria-label="Filter by difficulty">
            <option value="all">All Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </Select>

          <div className="flex gap-2">
            <Select name="sort" defaultValue={activeSort} aria-label="Sort results" className="min-w-0 flex-1 px-2">
              <option value="popular">Popular</option>
              <option value="rating">Top Rated</option>
              <option value="recent">Recently Verified</option>
            </Select>
            <button
              type="submit"
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-accent px-4 text-sm font-medium text-on-accent hover:bg-accent-hover cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Filter
            </button>
          </div>

          <input type="hidden" name="surface" value={activeSurface} />
          <input type="hidden" name="pricing" value={activePricing} />
        </form>
      </Card>

      {/* Category Pills + Count */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TOOL_TYPES.map((t) => {
            const active = activeType === t.key;
            return (
              <Link
                key={t.key}
                href={buildHref({ type: t.key, page: 1 })}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-accent bg-accent text-on-accent"
                    : "border-edge bg-surface text-ink-muted hover:border-accent-brand/60 hover:text-ink"
                }`}
              >
                {t.label}
              </Link>
            );
          })}
        </div>
        <p className="text-xs font-medium text-ink-subtle">
          {totalCount} verified resource{totalCount === 1 ? "" : "s"} · Page {page} of {totalPages}
        </p>
      </div>

      {/* Results */}
      {tools.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<Compass className="h-5 w-5" />}
            title="No matching resources found"
            description="Try clearing your search filters or submit a new entry to the community marketplace."
            action={
              <Link href="/discover" className="text-sm font-medium text-accent-text underline">
                Reset all filters
              </Link>
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {tools.map((tool) => (
              <ToolCard
                key={tool.slug}
                tool={tool}
                compareHref={`/discover/compare?tools=${tool.slug}`}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Directory pagination"
              className="mt-10 flex items-center justify-center gap-3"
            >
              {page > 1 ? (
                <Link
                  href={buildHref({ page: page - 1 })}
                  className="inline-flex h-10 items-center gap-1 rounded-lg border border-edge-strong bg-surface px-4 text-xs font-medium text-ink hover:bg-elevated"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Previous
                </Link>
              ) : (
                <span className="inline-flex h-10 items-center gap-1 rounded-lg border border-edge bg-elevated px-4 text-xs text-ink-subtle">
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Previous
                </span>
              )}
              <span className="font-mono-code text-xs text-ink-muted">
                Page {page} / {totalPages}
              </span>
              {page < totalPages ? (
                <Link
                  href={buildHref({ page: page + 1 })}
                  className="inline-flex h-10 items-center gap-1 rounded-lg border border-edge-strong bg-surface px-4 text-xs font-medium text-ink hover:bg-elevated"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <span className="inline-flex h-10 items-center gap-1 rounded-lg border border-edge bg-elevated px-4 text-xs text-ink-subtle">
                  Next
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
