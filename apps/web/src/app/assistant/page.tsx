import { AssistantWorkspace } from "@/components/assistant/AssistantWorkspace";
import { Badge } from "@/components/ui/primitives";

export default function AssistantPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[#E5DEC9] pb-8">
        <Badge tone="terracotta">Grounded RAG Knowledge Assistant</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-[#1A1918]">
          Ask Claude Atlas with Citation Verification
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#5E5A54]">
          Powered by LangGraph, pgvector HNSW + PostgreSQL full-text hybrid retrieval,
          RRF reranking, and deterministic citation checks across approved docs only.
        </p>
      </div>

      <div className="mt-8">
        <AssistantWorkspace />
      </div>
    </div>
  );
}
