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
    <Card className="flex h-full flex-col justify-between p-6 transition-colors hover:border-[#C2593F]/50">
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
              <CheckCircle2 className="h-3 w-3" />
              Verified
            </Badge>
          )}
        </div>

        <Link href={`/discover/${tool.slug}`} className="group mt-4 block">
          <h3 className="font-editorial text-xl font-semibold text-[#1A1918] group-hover:text-[#C2593F]">
            {tool.name}
          </h3>
        </Link>
        <p className="mt-2 text-sm leading-relaxed text-[#5E5A54]">
          {tool.tagline}
        </p>
        {tool.sourceName && (
          <p className="mt-2 text-[11px] font-medium text-[#767067]">
            Source: {tool.sourceName}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-1.5">
          {tool.compatibility.slice(0, 3).map((c) => (
            <span
              key={c.surface}
              className="rounded border border-[#E5DEC9] bg-[#FAF8F4] px-2 py-0.5 text-[11px] font-medium text-[#5E5A54]"
            >
              {c.surface.replace("_", " ")}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-[#EDE7D9] pt-4 text-xs text-[#5E5A54]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 font-medium text-[#1A1918]">
            <Star className="h-3.5 w-3.5 fill-[#C2593F] text-[#C2593F]" />
            {Number(tool.averageRating).toFixed(1)}
          </span>
          <span className="capitalize">{tool.pricingModel.replace("_", " ")}</span>
        </div>

        <div className="flex items-center gap-3">
          {compareHref && (
            <Link
              href={compareHref}
              className="font-medium text-[#5E5A54] hover:text-[#1A1918]"
            >
              Compare
            </Link>
          )}
          <Link
            href={`/discover/${tool.slug}`}
            className="inline-flex items-center gap-1 font-medium text-[#C2593F] hover:text-[#A74730]"
          >
            Inspect
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
