"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, BookOpen, CheckCircle2, Cpu, PlayCircle, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Card, Input } from "@/components/ui/primitives";

interface Citation {
  chunk_id: string;
  title: string;
  slug: string;
  source_type: string;
  source_url: string;
  snippet: string;
}

interface VideoRecommendation {
  slug: string;
  youtube_video_id: string;
  title: string;
  canonical_url: string;
  channel_name?: string;
  why_useful?: string;
  grounding_basis?: string;
}

interface AssistantReply {
  intent?: string;
  answer: string;
  citations: Citation[];
  model: string;
  cache_hit: boolean;
  input_tokens: number;
  output_tokens: number;
  cached_input_tokens: number;
  estimated_cost_usd: number;
  latency_ms: number;
  citations_valid: boolean;
  guardrail_flags: string[];
  video_recommendations?: VideoRecommendation[];
}

const SUGGESTED_PROMPTS = [
  "I want to learn MCP from beginner to advanced.",
  "Find videos explaining LangGraph state management and subagents.",
  "Which MCP server lets Claude Desktop inspect PostgreSQL schemas safely?",
  "How does Anthropic ephemeral prompt caching reduce token spend?",
];

export function AssistantWorkspace() {
  const [query, setQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reply, setReply] = useState<AssistantReply | null>(null);

  async function askAssistant(promptText: string) {
    if (!promptText.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: promptText,
          source_type_filter: sourceFilter || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg =
          data?.detail?.message ??
          data?.error ??
          `GenAI service returned HTTP ${res.status}.`;
        setErrorMsg(msg);
        setReply(null);
        return;
      }
      setReply(data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to reach Claude Atlas GenAI backend.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askAssistant(query);
          }}
          className="space-y-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask about MCP servers, Claude Code workflows, RAG, prompt caching, or troubleshooting..."
              aria-label="Ask the Claude Atlas Knowledge Assistant"
            />
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              aria-label="Filter knowledge source"
              className="h-10 rounded-lg border border-[#D8D0BE] bg-[#FFFDF9] px-3 text-sm text-[#1A1918]"
            >
              <option value="">All Approved Sources</option>
              <option value="tool_entry">Tools &amp; MCP Directory</option>
              <option value="sanity_tutorial">Tutorials &amp; Guides</option>
              <option value="youtube_video">Video Learning Hub</option>
              <option value="workflow">Automation Workflows</option>
            </select>
            <Button type="submit" disabled={loading || query.trim().length < 2}>
              <Send className="h-4 w-4" />
              {loading ? "Retrieving..." : "Ask Atlas"}
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {SUGGESTED_PROMPTS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setQuery(sample);
                  void askAssistant(sample);
                }}
                className="rounded-full border border-[#E5DEC9] bg-[#FAF8F4] px-3 py-1 text-xs text-[#5E5A54] hover:border-[#C2593F] hover:text-[#1A1918] cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>
        </form>
      </Card>

      {errorMsg && (
        <Card className="border-[#E8C5BB] bg-[#F7EAE6] p-5 text-sm text-[#7D2B17]">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-semibold">GenAI Service Configuration / Guardrail Notice</p>
              <p className="mt-1 leading-relaxed">{errorMsg}</p>
              <p className="mt-2 text-xs opacity-90">
                To run live RAG queries locally, start the FastAPI GenAI service (`services/genai`) and configure `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, and `DATABASE_URL` in `.env`.
              </p>
            </div>
          </div>
        </Card>
      )}

      {reply && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-6 lg:col-span-2">
            <div className="flex flex-wrap items-center gap-2 border-b border-[#EDE7D9] pb-3">
              <Badge tone="terracotta">
                <Sparkles className="h-3 w-3" />
                {reply.intent ?? "rag_answer"}
              </Badge>
              {reply.citations_valid ? (
                <Badge tone="verified">
                  <CheckCircle2 className="h-3 w-3" />
                  Citations Verified
                </Badge>
              ) : (
                <Badge tone="warning">Citation Warning</Badge>
              )}
              {reply.cache_hit && <Badge tone="verified">Semantic Cache Hit ($0.00)</Badge>}
            </div>

            <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-[#1A1918]">
              {reply.answer}
            </div>

            <div className="mt-6 flex flex-wrap gap-4 border-t border-[#EDE7D9] pt-4 text-xs text-[#767067]">
              <span className="inline-flex items-center gap-1">
                <Cpu className="h-3.5 w-3.5" />
                Model: {reply.model}
              </span>
              <span>In: {reply.input_tokens} tok</span>
              <span>Cached: {reply.cached_input_tokens} tok</span>
              <span>Out: {reply.output_tokens} tok</span>
              <span>Cost: ${reply.estimated_cost_usd.toFixed(6)}</span>
              <span>Latency: {reply.latency_ms} ms</span>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="font-editorial flex items-center gap-2 text-lg font-semibold text-[#1A1918]">
              <BookOpen className="h-4 w-4 text-[#C2593F]" />
              Grounded Sources ({reply.citations.length})
            </h3>
            {reply.citations.length === 0 ? (
              <p className="mt-3 text-xs text-[#5E5A54]">
                No retrieved chunks cited for this answer.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {reply.citations.map((c) => (
                  <li
                    key={c.chunk_id}
                    className="rounded-lg border border-[#E5DEC9] bg-[#FAF8F4] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#1A1918]">{c.title}</span>
                      <span className="font-mono-code text-[10px] text-[#C2593F]">
                        [{c.chunk_id}]
                      </span>
                    </div>
                    <p className="mt-1.5 text-[#5E5A54]">{c.snippet}...</p>
                    <a
                      href={c.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block font-medium text-[#C2593F] hover:underline"
                    >
                      View Source &rarr;
                    </a>
                  </li>
                ))}
              </ul>
            )}

            {reply.video_recommendations && reply.video_recommendations.length > 0 && (
              <div className="mt-6 border-t border-[#EDE7D9] pt-5">
                <h4 className="font-editorial flex items-center gap-2 text-base font-semibold text-[#1A1918]">
                  <PlayCircle className="h-4 w-4 text-[#C2593F]" />
                  Grounded Video Recommendations
                </h4>
                <ul className="mt-3 space-y-2.5">
                  {reply.video_recommendations.map((v) => (
                    <li
                      key={v.youtube_video_id}
                      className="rounded-lg border border-[#E5DEC9] bg-[#FAF8F4] p-3 text-xs"
                    >
                      <Link
                        href={`/videos/${v.slug}`}
                        className="font-semibold text-[#1A1918] hover:text-[#C2593F]"
                      >
                        {v.title}
                      </Link>
                      {v.channel_name && (
                        <p className="mt-0.5 text-[#767067]">{v.channel_name}</p>
                      )}
                      {v.why_useful && <p className="mt-1 text-[#5E5A54]">{v.why_useful}</p>}
                      <div className="mt-2 flex items-center justify-between">
                        <Badge tone="neutral">
                          {v.grounding_basis === "transcript" ? "Transcript-backed" : "Metadata-based"}
                        </Badge>
                        <a
                          href={v.canonical_url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-[#C2593F] hover:underline"
                        >
                          YouTube &rarr;
                        </a>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
