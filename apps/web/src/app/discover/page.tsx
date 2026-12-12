import Link from "next/link";
import { CatalogueRightRail } from "@/components/catalog/CatalogueLayout";
import { CatalogueResultsShell } from "@/components/catalog/CatalogueResultsShell";
import { TOOL_TYPE_META } from "@/components/catalog/tool-type-meta";
import { AlertBanner, Badge, Breadcrumbs } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import {
  getPublishedToolCountsByType,
  listPublishedTools,
  type ToolType,
} from "@/lib/catalog";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    type?: string;
    origin?: string;
    difficulty?: string;
    surface?: string;
    sort?: "popular" | "rating" | "recent";
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const type = params.type ?? "all";
  const origin = params.origin ?? "all";
  const difficulty = params.difficulty ?? "all";
  const surface = params.surface ?? "all";
  const sort = params.sort ?? "popular";
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const videoTopics = q
    ? [q, type]
    : type !== "all"
      ? [type, "claude"]
      : ["mcp", "claude code", "skill", "claude"];

  const [{ tools, totalCount, totalPages, dbConnected }, counts, relatedVideos] =
    await Promise.all([
      listPublishedTools({
        q,
        toolType: type,
        origin,
        difficulty,
        surface,
        sort,
        page,
        limit: PAGE_SIZE,
      }),
      getPublishedToolCountsByType(),
      getRelatedVideosForTopic(videoTopics, { limit: 3 }),
    ]);

  const activeMeta =
    type !== "all" && type in TOOL_TYPE_META
      ? TOOL_TYPE_META[type as ToolType]
      : null;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={
          activeMeta
            ? [
                { label: "Home", href: "/" },
                { label: "Marketly", href: "/discover" },
                { label: activeMeta.pluralLabel },
              ]
            : [{ label: "Home", href: "/" }, { label: "Marketly" }]
        }
      />

      {/* Marketplace Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-edge pb-6">
        <div className="max-w-3xl">
          <Badge tone="terracotta">
            {counts.total} Verified Ecosystem Resources
          </Badge>
          <h1 className="font-editorial mt-2.5 text-3xl font-semibold text-ink sm:text-4xl">
            {activeMeta ? `Marketly · ${activeMeta.pluralLabel}` : "Marketly — Claude Ecosystem Marketplace"}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
            {activeMeta
              ? activeMeta.description
              : "Browse verified Skills, Plugins, MCP servers, Connectors, Agents, SDKs, and official Claude Academy resources sourced across 14 public registries."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/products"
            className="inline-flex h-9 items-center rounded-lg border border-edge bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:border-edge-strong hover:bg-surface-hover"
          >
            Claude Products
          </Link>
          <Link
            href="/discover/compare"
            className="inline-flex h-9 items-center rounded-lg border border-edge bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:border-edge-strong hover:bg-surface-hover"
          >
            Compare Tools
          </Link>
        </div>
      </div>

      {!dbConnected && (
        <AlertBanner tone="warning" className="mt-5">
          PostgreSQL database connection unavailable: serving the verified local catalog
          snapshot ({counts.total} unique records across 14 sources).
        </AlertBanner>
      )}

      {/* 3-Zone Marketplace Catalogue */}
      <CatalogueResultsShell
        tools={tools}
        totalCount={totalCount}
        page={page}
        totalPages={totalPages}
        pageSize={PAGE_SIZE}
        currentFilters={{ q, type, origin, difficulty, surface, sort, page }}
        totalCatalogCount={counts.total}
        countsByType={counts.byType}
        officialCount={counts.officialCount}
        communityCount={counts.communityCount}
      >
        <CatalogueRightRail
          officialCount={counts.officialCount}
          communityCount={counts.communityCount}
        />
      </CatalogueResultsShell>

      <RelatedVideosSection
        videos={relatedVideos}
        title={q ? `Related Video Tutorials for "${q}"` : "Related Video Tutorials"}
        subtitle="Verified YouTube demonstrations and walkthroughs paired with the catalogue."
      />
    </div>
  );
}
