import Link from "next/link";
import { OpenAssistantButton } from "@/components/assistant/OpenAssistantButton";
import { CatalogueRightRail } from "@/components/catalog/CatalogueLayout";
import { CatalogueResultsShell } from "@/components/catalog/CatalogueResultsShell";
import { TOOL_TYPE_META } from "@/components/catalog/tool-type-meta";
import { SectionHeroBanner } from "@/components/layout/SectionHeroBanner";
import { AlertBanner } from "@/components/ui/primitives";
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
      <SectionHeroBanner
        breadcrumbs={
          activeMeta
            ? [
                { label: "Home", href: "/" },
                { label: "Marketly", href: "/marketly" },
                { label: "Categories", href: "/marketly#categories" },
                { label: activeMeta.pluralLabel },
              ]
            : [
                { label: "Home", href: "/" },
                { label: "Marketly", href: "/marketly" },
                { label: "Browse" },
              ]
        }
        backLink={
          activeMeta
            ? { label: "Back to Browse All", href: "/discover" }
            : { label: "Back to Marketly", href: "/marketly" }
        }
        badge={`${counts.total} Verified Ecosystem Resources`}
        title={
          activeMeta
            ? `Marketly · ${activeMeta.pluralLabel}`
            : "Browse All Claude Ecosystem Resources"
        }
        description={
          activeMeta
            ? activeMeta.description
            : "Browse verified Skills, Plugins, MCP servers, Connectors, Agents, SDKs, and official Claude Academy resources sourced across 14 public registries."
        }
        actions={
          <>
            <Link
              href="/products"
              className="inline-flex h-10 items-center rounded-lg border border-edge-strong bg-elevated px-4 text-xs font-medium text-ink transition-colors hover:bg-muted"
            >
              Claude Products
            </Link>
            <Link
              href="/discover/compare"
              className="inline-flex h-10 items-center rounded-lg border border-edge-strong bg-elevated px-4 text-xs font-medium text-ink transition-colors hover:bg-muted"
            >
              Compare Tools
            </Link>
            <OpenAssistantButton
              label="Ask AI Assistant"
              prefillQuery="Which MCP server or skill is best for my project?"
              className="text-xs"
            />
            {activeMeta && (
              <Link
                href="/discover"
                className="inline-flex h-10 items-center rounded-lg bg-accent px-4 text-xs font-medium text-on-accent transition-colors hover:bg-accent-hover"
              >
                Browse All Resources
              </Link>
            )}
          </>
        }
        sectionNav="marketly"
        sectionNavActiveHref={activeMeta ? "/marketly#categories" : "/discover"}
      />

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
