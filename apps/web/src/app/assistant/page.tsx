import { AssistantWorkspace } from "@/components/assistant/AssistantWorkspace";
import { DropletStarIcon } from "@/components/assistant/DropletStarIcon";
import { SectionHeroBanner } from "@/components/layout/SectionHeroBanner";
import { buildMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "AI Knowledge Assistant — Claude Atlas",
  description:
    "Ask Claude Atlas questions about Claude, Anthropic, MCP servers, AI agents, APIs, and tutorials with hybrid RAG retrieval and verified citations.",
  path: "/assistant",
});

export default function AssistantPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <SectionHeroBanner
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "AI Assistant" }]}
        badge={
          <span className="inline-flex items-center gap-1.5">
            <DropletStarIcon size={15} />
            Grounded RAG Knowledge Assistant
          </span>
        }
        title="Ask Claude Atlas with Citation Verification"
        description="Powered by LangGraph, pgvector HNSW + PostgreSQL full-text hybrid retrieval, RRF reranking, and deterministic citation checks across approved documentation and indexed videos."
      />

      <div className="mt-8">
        <AssistantWorkspace variant="full" />
      </div>
    </div>
  );
}
