import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Star, Terminal } from "lucide-react";
import { TOOL_TYPE_META } from "@/components/catalog/tool-type-meta";
import { Badge, Card } from "@/components/ui/primitives";
import type { CatalogTool } from "@/lib/catalog";

export function ResourceCard({
  tool,
  compareHref,
}: {
  tool: CatalogTool;
  compareHref?: string;
}) {
  const meta = TOOL_TYPE_META[tool.toolType];
  const TypeIcon = meta.Icon;

  return (
    <Card variant="interactive" className="group flex h-full min-w-0 flex-col justify-between p-5">
      <div className="min-w-0">
        {/* Top Row: Icon + Metadata Badges */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-edge bg-surface-secondary text-accent-text transition-colors group-hover:border-edge-strong group-hover:bg-elevated">
              <TypeIcon className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block truncate text-[11px] font-medium uppercase tracking-wider text-ink-subtle">
                {meta.label}
              </span>
              {tool.sourceName && (
                <p className="truncate text-[11px] text-ink-muted">{tool.sourceName}</p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {tool.isOfficial && (
              <Badge tone="terracotta" className="px-2 py-0.5 text-[11px]">
                Official
              </Badge>
            )}
            {tool.verificationStatus === "verified" && (
              <span
                title="Source URL & metadata verified"
                className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-verified-soft text-verified"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-label="Verified resource" />
              </span>
            )}
          </div>
        </div>

        {/* Title & Concise Summary */}
        <Link href={`/discover/${tool.slug}`} prefetch={false} className="mt-3.5 block focus-visible:outline-2">
          <h3 className="font-editorial line-clamp-1 text-lg font-semibold text-ink transition-colors group-hover:text-accent-text">
            {tool.name}
          </h3>
        </Link>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-muted">
          {tool.tagline}
        </p>

        {/* Compatibility Tags */}
        {tool.compatibility.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {tool.compatibility.slice(0, 3).map((c) => (
              <span
                key={c.surface}
                className="rounded-md border border-edge bg-surface-secondary px-2 py-0.5 text-[11px] font-medium text-ink-muted"
              >
                {c.surface.replaceAll("_", " ")}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Footer Metadata & Action */}
      <div className="mt-5 flex items-center justify-between gap-2 border-t border-edge pt-3.5 text-xs text-ink-muted">
        <div className="flex min-w-0 items-center gap-2.5 truncate">
          {tool.ratingCount > 0 ? (
            <span className="inline-flex items-center gap-1 font-medium text-ink">
              <Star
                className="h-3.5 w-3.5 fill-accent text-accent-text"
                aria-hidden="true"
              />
              {Number(tool.averageRating).toFixed(1)} ({tool.ratingCount})
            </span>
          ) : (
            <span className="truncate text-[11px] capitalize text-ink-subtle">
              {tool.licenseSpdx ?? tool.pricingModel.replaceAll("_", " ")}
            </span>
          )}
          {tool.installCommand && (
            <span
              title="Includes install command"
              className="hidden items-center gap-1 text-[11px] text-ink-subtle sm:inline-flex"
            >
              <Terminal className="h-3 w-3" aria-hidden="true" />
              CLI
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {compareHref && (
            <Link
              href={compareHref}
              prefetch={false}
              className="text-xs font-medium text-ink-muted transition-colors hover:text-ink"
            >
              Compare
            </Link>
          )}
          <Link
            href={`/discover/${tool.slug}`}
            prefetch={false}
            className="inline-flex items-center gap-1 text-xs font-medium text-accent-text transition-colors hover:underline"
          >
            Details
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}

export function ResourceListRow({
  tool,
  compareHref,
}: {
  tool: CatalogTool;
  compareHref?: string;
}) {
  const meta = TOOL_TYPE_META[tool.toolType];
  const TypeIcon = meta.Icon;

  return (
    <Card
      variant="interactive"
      className="group flex min-w-0 flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 items-start gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-edge bg-surface-secondary text-accent-text transition-colors group-hover:border-edge-strong group-hover:bg-elevated">
          <TypeIcon className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/discover/${tool.slug}`} prefetch={false} className="focus-visible:outline-2">
              <h3 className="font-editorial text-base font-semibold text-ink transition-colors group-hover:text-accent-text">
                {tool.name}
              </h3>
            </Link>
            <Badge tone="neutral" className="px-2 py-0 text-[10px]">
              {meta.label}
            </Badge>
            {tool.isOfficial && (
              <Badge tone="terracotta" className="px-2 py-0 text-[10px]">
                Official
              </Badge>
            )}
            {tool.verificationStatus === "verified" && (
              <CheckCircle2 className="h-3.5 w-3.5 text-verified" aria-label="Verified" />
            )}
          </div>
          <p className="mt-1 line-clamp-1 text-sm text-ink-muted">{tool.tagline}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-ink-subtle">
            {tool.sourceName && <span>{tool.sourceName}</span>}
            {tool.licenseSpdx && <span>· {tool.licenseSpdx}</span>}
            {tool.compatibility.slice(0, 3).map((c) => (
              <span
                key={c.surface}
                className="rounded border border-edge bg-surface-secondary px-1.5 py-0 text-[10px] text-ink-muted"
              >
                {c.surface.replaceAll("_", " ")}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-3 self-end sm:self-center">
        {compareHref && (
          <Link
            href={compareHref}
            prefetch={false}
            className="rounded-lg border border-edge bg-surface-secondary px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-edge-strong hover:text-ink"
          >
            Compare
          </Link>
        )}
        <Link
          href={`/discover/${tool.slug}`}
          prefetch={false}
          className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-on-accent transition-colors hover:bg-accent-hover"
        >
          View Details
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}
