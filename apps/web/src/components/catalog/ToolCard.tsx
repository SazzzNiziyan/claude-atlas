import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Star } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import type { CatalogTool } from "@/lib/catalog";

const TYPE_LABELS: Record<CatalogTool["toolType"], string> = {
  mcp: "MCP Server",
  skill: "Skill",
  plugin: "Plugin",
  connector: "Connector",
  agent: "Agent",
  workflow: "Workflow",
  framework: "Framework",
  sdk: "SDK",
  template: "Template",
  repository: "Repository",
  documentation: "Docs",
  course: "Course",
};

export function ToolCard({
  tool,
  compareHref,
}: {
  tool: CatalogTool;
  compareHref?: string;
}) {
  return (
    <Card variant="interactive" className="flex h-full flex-col justify-between p-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="terracotta">{TYPE_LABELS[tool.toolType]}</Badge>
            <Badge tone={tool.isOfficial ? "verified" : "neutral"}>
              {tool.isOfficial ? "Official" : "Community"}
            </Badge>
          </div>
          {tool.verificationStatus === "verified" && (
            <Badge tone="verified">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Verified
            </Badge>
          )}
        </div>

        <Link href={`/discover/${tool.slug}`} className="group mt-4 block">
          <h3 className="font-editorial text-xl font-semibold text-ink transition-colors group-hover:text-accent-text">
            {tool.name}
          </h3>
        </Link>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-muted">
          {tool.tagline}
        </p>
        {tool.sourceName && (
          <p className="mt-2 text-xs font-medium text-ink-subtle">
            Source: {tool.sourceName}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-1.5">
          {tool.compatibility.slice(0, 3).map((c) => (
            <span
              key={c.surface}
              className="rounded-md border border-edge bg-elevated px-2 py-0.5 text-[11px] font-medium text-ink-muted"
            >
              {c.surface.replace("_", " ")}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-edge pt-4 text-xs text-ink-muted">
        <div className="flex items-center gap-3">
          {tool.ratingCount > 0 ? (
            <span className="inline-flex items-center gap-1 font-medium text-ink">
              <Star
                className="h-3.5 w-3.5 fill-accent text-accent-text"
                aria-hidden="true"
              />
              {Number(tool.averageRating).toFixed(1)} ({tool.ratingCount})
            </span>
          ) : (
            <span className="text-ink-subtle">No reviews yet</span>
          )}
          <span className="capitalize">{tool.licenseSpdx ?? tool.pricingModel.replace("_", " ")}</span>
        </div>

        <div className="flex items-center gap-3">
          {compareHref && (
            <Link
              href={compareHref}
              className="font-medium text-ink-muted hover:text-ink"
            >
              Compare
            </Link>
          )}
          <Link
            href={`/discover/${tool.slug}`}
            className="inline-flex items-center gap-1 font-medium text-accent-text hover:underline"
          >
            Inspect
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
