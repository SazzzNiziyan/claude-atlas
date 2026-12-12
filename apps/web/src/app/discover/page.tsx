import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import { ToolCard } from "@/components/catalog/ToolCard";
import { Badge, Card, Input } from "@/components/ui/primitives";
import { listPublishedTools } from "@/lib/catalog";

export const dynamic = "force-dynamic";

const TOOL_TYPES = [
  { key: "all", label: "All Types" },
  { key: "mcp", label: "MCP Servers" },
  { key: "skill", label: "Skills" },
  { key: "plugin", label: "Plugins" },
  { key: "connector", label: "Connectors" },
  { key: "agent", label: "Agents" },
  { key: "workflow", label: "Workflows" },
];

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string; pricing?: string; surface?: string }>;
}) {
  const params = await searchParams;
  const activeType = params.type ?? "all";
  const activePricing = params.pricing ?? "all";
  const activeSurface = params.surface ?? "all";
  const query = params.q ?? "";

  const { tools } = await listPublishedTools({
    q: query,
    toolType: activeType,
    pricing: activePricing,
    surface: activeSurface,
  });

  const compareSlugs = tools.slice(0, 3).map((t) => t.slug).join(",");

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
        <form className="grid gap-3 md:grid-cols-5" method="GET">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#8A8378]" />
            <Input
              name="q"
              defaultValue={query}
              placeholder="Search tools, tags, or capabilities..."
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
            name="surface"
            defaultValue={activeSurface}
            aria-label="Filter by surface"
            className="h-10 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-3 text-sm"
          >
            <option value="all">All Surfaces</option>
            <option value="claude_code">Claude Code</option>
            <option value="claude_desktop">Claude Desktop</option>
            <option value="claude_web">Claude Web</option>
            <option value="api">Messages API</option>
            <option value="mcp_client">MCP Client</option>
            <option value="n8n">n8n</option>
          </select>

          <div className="flex gap-2">
            <select
              name="pricing"
              defaultValue={activePricing}
              aria-label="Filter by pricing"
              className="h-10 flex-1 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-3 text-sm"
            >
              <option value="all">Any Pricing</option>
              <option value="free">Free</option>
              <option value="open_source">Open Source</option>
              <option value="freemium">Freemium</option>
              <option value="paid">Paid</option>
            </select>
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#C2593F] px-4 text-sm font-medium text-white hover:bg-[#A74730] cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filter
            </button>
          </div>
        </form>
      </Card>

      {/* Category Pills */}
      <div className="mt-5 flex flex-wrap gap-2">
        {TOOL_TYPES.map((t) => {
          const active = activeType === t.key;
          return (
            <Link
              key={t.key}
              href={`/discover?type=${t.key}`}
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

      {/* Results */}
      {tools.length === 0 ? (
        <Card className="mt-8 p-10 text-center">
          <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
            No matching tools found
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
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <ToolCard
              key={tool.slug}
              tool={tool}
              compareHref={`/discover/compare?tools=${tool.slug}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
