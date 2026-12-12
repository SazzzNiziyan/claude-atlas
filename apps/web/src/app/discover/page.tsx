import Link from "next/link";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal } from "lucide-react";
import { ToolCard } from "@/components/catalog/ToolCard";
import { Badge, Card, Input } from "@/components/ui/primitives";
import { listPublishedTools } from "@/lib/catalog";

export const dynamic = "force-dynamic";

const TOOL_TYPES = [
  { key: "all", label: "All Types" },
  { key: "plugin", label: "Plugins" },
  { key: "skill", label: "Skills" },
  { key: "mcp", label: "MCP Servers" },
  { key: "connector", label: "Connectors" },
  { key: "agent", label: "Agents" },
  { key: "course", label: "Academy Courses" },
  { key: "documentation", label: "Documentation" },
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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DEC9] pb-8">
        <div>
          <Badge tone="terracotta">Discovery Directory</Badge>
          <h1 className="font-editorial mt-3 text-4xl font-semibold text-[#1A1918]">
            Skills, Plugins, MCP Servers, Connectors &amp; Agents
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#5E5A54]">
            Filter by artifact type, pricing model, or Claude surface compatibility,
            or inspect capabilities side by side.
          </p>
        </div>

        <Link
          href={`/discover/compare${compareSlugs ? `?tools=${compareSlugs}` : ""}`}
          className="rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-4 py-2 text-sm font-medium text-[#1A1918] hover:bg-[#F3EFE6]"
        >
          Compare Side-by-Side
        </Link>
      </div>

      {/* Filters */}
      <Card className="mt-6 p-5">
        <form className="grid gap-3 md:grid-cols-6" method="GET">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#8A8378]" />
            <Input
              name="q"
              defaultValue={query}
              placeholder="Search plugins, MCP servers, skills, docs, Academy..."
              className="pl-9"
            />
          </div>

          <select
            name="type"
            defaultValue={activeType}
            aria-label="Filter by type"
            className="h-10 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-3 text-sm"
          >
            {TOOL_TYPES.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>

          <select
            name="origin"
            defaultValue={activeOrigin}
            aria-label="Filter by source origin"
            className="h-10 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-3 text-sm"
          >
            <option value="all">Official &amp; Community</option>
            <option value="official">Official Sources Only</option>
            <option value="community">Community Sources Only</option>
          </select>

          <select
            name="difficulty"
            defaultValue={activeDifficulty}
            aria-label="Filter by difficulty"
            className="h-10 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-3 text-sm"
          >
            <option value="all">All Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>

          <div className="flex gap-2">
            <select
              name="sort"
              defaultValue={activeSort}
              aria-label="Sort results"
              className="h-10 flex-1 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-2 text-sm"
            >
              <option value="popular">Popular</option>
              <option value="rating">Top Rated</option>
              <option value="recent">Recently Verified</option>
            </select>
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#C2593F] px-4 text-sm font-medium text-white hover:bg-[#A74730] cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4" />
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
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                  active
                    ? "border-[#C2593F] bg-[#C2593F] text-white"
                    : "border-[#E5DEC9] bg-[#FFFDF9] text-[#5E5A54] hover:border-[#C2593F]/50"
                }`}
              >
                {t.label}
              </Link>
            );
          })}
        </div>
        <p className="text-xs font-medium text-[#767067]">
          {totalCount} verified resource{totalCount === 1 ? "" : "s"} · Page {page} of {totalPages}
        </p>
      </div>

      {/* Results */}
      {tools.length === 0 ? (
        <Card className="mt-8 p-10 text-center">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
            No matching resources found
          </h2>
          <p className="mt-2 text-sm text-[#5E5A54]">
            Try clearing your search filter or submit a new entry to the community marketplace.
          </p>
          <Link
            href="/discover"
            className="mt-4 inline-block text-sm font-medium text-[#C2593F] underline"
          >
            Reset all filters
          </Link>
        </Card>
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
            <div className="mt-10 flex items-center justify-center gap-3">
              {page > 1 ? (
                <Link
                  href={buildHref({ page: page - 1 })}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-4 py-2 text-xs font-medium text-[#1A1918] hover:bg-[#F3EFE6]"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#EDE7D9] bg-[#FAF8F4] px-4 py-2 text-xs text-[#9E9689]">
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </span>
              )}
              <span className="font-mono-code text-xs text-[#5E5A54]">
                Page {page} / {totalPages}
              </span>
              {page < totalPages ? (
                <Link
                  href={buildHref({ page: page + 1 })}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-4 py-2 text-xs font-medium text-[#1A1918] hover:bg-[#F3EFE6]"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#EDE7D9] bg-[#FAF8F4] px-4 py-2 text-xs text-[#9E9689]">
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
