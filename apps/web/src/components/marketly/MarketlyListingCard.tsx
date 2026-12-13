import Link from "next/link";
import { ArrowUpRight, Download, ExternalLink, Gauge, Star } from "lucide-react";
import { TOOL_TYPE_META } from "@/components/catalog/tool-type-meta";
import { Badge, Card } from "@/components/ui/primitives";
import type { CatalogTool } from "@/lib/catalog";
import type { ResourceMetrics } from "@/lib/marketly/metrics";
import { formatCompactNumber } from "@/lib/marketly/metrics";
import { marketlyResourceHref } from "@/lib/marketly/params";
import { getTrustInfo } from "@/lib/marketly/trust";
import { safeExternalHref } from "@/lib/resource-links";
import { cn } from "@/lib/utils";

export interface MarketlyListingData {
  tool: CatalogTool;
  metrics: ResourceMetrics;
  score: number;
  categoryLabels: string[];
}

function MetricPills({ metrics, score }: { metrics: ResourceMetrics; score: number }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-muted">
      <span
        className="inline-flex items-center gap-1"
        title="Atlas Score: computed by Claude Atlas from listed metadata. Not an external rating."
      >
        <Gauge className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
        <span className="font-mono-code font-semibold text-ink">{score}</span>
        <span className="sr-only">Atlas Score</span>
      </span>
      {metrics.githubStars !== null && (
        <span className="inline-flex items-center gap-1" title={metrics.provenance ?? undefined}>
          <Star className="h-3.5 w-3.5" aria-hidden="true" />
          {formatCompactNumber(metrics.githubStars)}
          <span className="sr-only">GitHub stars</span>
        </span>
      )}
      {metrics.installs !== null && (
        <span className="inline-flex items-center gap-1" title={metrics.provenance ?? undefined}>
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          {formatCompactNumber(metrics.installs)}
          <span className="sr-only">{metrics.installsLabel}</span>
        </span>
      )}
    </div>
  );
}

export function MarketlyListingCard({
  data,
  layout = "grid",
}: {
  data: MarketlyListingData;
  layout?: "grid" | "list";
}) {
  const { tool, metrics, score, categoryLabels } = data;
  const meta = TOOL_TYPE_META[tool.toolType];
  const trust = getTrustInfo(tool);
  const href = marketlyResourceHref(tool.slug);
  const external = safeExternalHref(tool.websiteUrl ?? tool.repoUrl ?? tool.docsUrl ?? tool.officialUrl);
  const publisher = tool.isOfficial ? trust.label : (tool.sourceName ?? "Community");

  return (
    <Card
      variant="interactive"
      className={cn(
        "group flex min-w-0 p-4",
        layout === "grid" ? "h-full flex-col justify-between gap-3" : "flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="neutral" className="px-2 py-0 text-[10px] uppercase tracking-wide">
            {meta?.label ?? tool.toolType}
          </Badge>
          <Badge tone={trust.tone} className="px-2 py-0 text-[10px]" title={trust.explanation}>
            {trust.label}
          </Badge>
        </div>
        <Link href={href} prefetch={false} className="mt-2 block focus-visible:outline-2">
          <h3 className="font-editorial line-clamp-1 text-base font-semibold text-ink transition-colors group-hover:text-accent-text">
            {tool.name}
          </h3>
        </Link>
        <p className="truncate text-[11px] text-ink-subtle">{publisher}</p>
        <p className={cn("mt-1.5 text-sm leading-relaxed text-ink-muted", layout === "grid" ? "line-clamp-2" : "line-clamp-1")}>
          {tool.tagline}
        </p>
        {categoryLabels.length > 0 && (
          <p className="mt-2 truncate text-[11px] text-ink-subtle">{categoryLabels.slice(0, 3).join(" · ")}</p>
        )}
      </div>

      <div
        className={cn(
          "flex items-center justify-between gap-3",
          layout === "grid" ? "border-t border-edge pt-2.5" : "shrink-0 sm:flex-col sm:items-end",
        )}
      >
        <MetricPills metrics={metrics} score={score} />
        <div className="flex items-center gap-2">
          {external && (
            <a
              href={external}
              target="_blank"
              rel="noopener noreferrer nofollow"
              aria-label={`Open the original source for ${tool.name}`}
              className="text-ink-subtle transition-colors hover:text-ink"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
          <Link
            href={href}
            prefetch={false}
            className="inline-flex items-center gap-1 text-xs font-medium text-accent-text hover:underline"
          >
            Details <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
