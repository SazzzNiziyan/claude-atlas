"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  Loader2,
  PlayCircle,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { DropletStarIcon } from "@/components/assistant/DropletStarIcon";
import { Button } from "@/components/ui/button";
import { AlertBanner, Badge, Card, Input, Select } from "@/components/ui/primitives";
import { safeExternalHref } from "@/lib/resource-links";
import { cn } from "@/lib/utils";

export interface Citation {
  chunk_id: string;
  title: string;
  slug: string;
  source_type: string;
  source_url: string;
  snippet: string;
}

export interface VideoRecommendation {
  slug: string;
  youtube_video_id: string;
  title: string;
  canonical_url: string;
  channel_name?: string;
  why_useful?: string;
  grounding_basis?: string;
}

export interface AssistantReply {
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

interface AssistantTurn {
  id: string;
  query: string;
  reply: AssistantReply;
}

interface AssistantErrorState {
  status: number | null;
  title: string;
  message: string;
  isBackendConfigError: boolean;
}

const SUGGESTED_PROMPTS = [
  "I want to learn MCP from beginner to advanced.",
  "Find videos explaining LangGraph state management and subagents.",
  "Which MCP server lets Claude Desktop inspect PostgreSQL schemas safely?",
  "How does Anthropic ephemeral prompt caching reduce token spend?",
];

export function AssistantWorkspace({
  variant = "full",
  initialQuery = "",
  onNavigate,
}: {
  variant?: "full" | "compact";
  initialQuery?: string;
  onNavigate?: () => void;
}) {
  const isCompact = variant === "compact";
  const [query, setQuery] = useState(initialQuery);
  const [sourceFilter, setSourceFilter] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [lastSubmittedQuery, setLastSubmittedQuery] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<AssistantErrorState | null>(null);
  const [turns, setTurns] = useState<AssistantTurn[]>([]);
  const inFlightRef = useRef(false);

  useEffect(() => {
    if (initialQuery.trim()) {
      setQuery(initialQuery);
    }
  }, [initialQuery]);

  const askAssistant = useCallback(
    async (rawPrompt: string) => {
      const trimmed = rawPrompt.trim();
      if (trimmed.length < 2) {
        setErrorState({
          status: 400,
          title: "Question Too Short",
          message: "Please enter at least 2 characters so the RAG retriever can match relevant sources.",
          isBackendConfigError: false,
        });
        return;
      }
      if (inFlightRef.current) return;

      inFlightRef.current = true;
      setLoading(true);
      setErrorState(null);
      setLastSubmittedQuery(trimmed);

      try {
        const res = await fetch("/api/assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: trimmed,
            source_type_filter: sourceFilter || null,
          }),
        });
        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          const detailMsg =
            data?.detail?.message ??
            (typeof data?.detail === "string" ? data.detail : null) ??
            data?.error ??
            `GenAI service returned HTTP ${res.status}.`;
          const isConfigOrOffline =
            res.status === 503 ||
            data?.error === "GENAI_SERVICE_UNAVAILABLE" ||
            data?.detail?.error === "SERVICE_NOT_CONFIGURED";

          setErrorState({
            status: res.status,
            title: isConfigOrOffline
              ? "GenAI Backend Offline or Unconfigured"
              : res.status === 400
                ? "Request Validation / Guardrail Notice"
                : `Assistant Request Failed (HTTP ${res.status})`,
            message: String(detailMsg),
            isBackendConfigError: isConfigOrOffline,
          });
          return;
        }

        const nextTurn: AssistantTurn = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          query: trimmed,
          reply: data as AssistantReply,
        };
        setTurns((prev) => [nextTurn, ...prev.slice(0, 7)]);
      } catch (err) {
        setErrorState({
          status: null,
          title: "Network Connection Error",
          message:
            err instanceof Error
              ? err.message
              : "Unable to reach the Claude Atlas `/api/assistant` endpoint.",
          isBackendConfigError: true,
        });
      } finally {
        inFlightRef.current = false;
        setLoading(false);
      }
    },
    [sourceFilter],
  );

  const activeTurn = turns[0] ?? null;

  return (
    <div className={cn("space-y-5", isCompact && "space-y-4")}>
      <Card className={cn(isCompact ? "p-4" : "p-6")}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askAssistant(query);
          }}
          className="space-y-3.5"
        >
          <div className={cn("flex flex-col gap-2.5", !isCompact && "sm:flex-row")}>
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask about Claude, MCP servers, agents, APIs, tools, or tutorials..."
              aria-label="Ask the Claude Atlas AI Assistant"
              disabled={loading}
            />
            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <Select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                aria-label="Filter knowledge source"
                disabled={loading}
                className={cn(isCompact ? "flex-1" : "sm:w-52")}
              >
                <option value="">All Approved Sources</option>
                <option value="tool_entry">Tools &amp; MCP Directory</option>
                <option value="sanity_tutorial">Tutorials &amp; Guides</option>
                <option value="youtube_video">Video Learning Hub</option>
                <option value="workflow">Automation Workflows</option>
              </Select>
              <Button type="submit" disabled={loading || query.trim().length < 2}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Retrieving...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Ask Atlas
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(isCompact ? SUGGESTED_PROMPTS.slice(0, 3) : SUGGESTED_PROMPTS).map((sample) => (
                <button
                  key={sample}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setQuery(sample);
                    void askAssistant(sample);
                  }}
                  className="rounded-full border border-edge bg-elevated px-3 py-1 text-left text-xs text-ink-muted transition-colors hover:border-accent-border hover:text-ink disabled:opacity-50 cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>

            {turns.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTurns([]);
                  setErrorState(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-ink-subtle hover:text-ink cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear history
              </button>
            )}
          </div>
        </form>
      </Card>

      {loading && (
        <Card className="p-5" role="status" aria-live="polite">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
              <DropletStarIcon size={20} interactive />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink">
                Running LangGraph Intent Routing &amp; Hybrid RAG Retrieval...
              </p>
              <p className="text-xs text-ink-muted">
                Searching approved pgvector + PostgreSQL full-text chunks and verifying citations.
              </p>
            </div>
          </div>
        </Card>
      )}

      {errorState && (
        <AlertBanner tone={errorState.isBackendConfigError ? "warning" : "danger"} className="p-5 text-sm">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{errorState.title}</p>
              <p className="mt-1 leading-relaxed">{errorState.message}</p>
              {errorState.isBackendConfigError && (
                <p className="mt-2 text-xs opacity-90">
                  The FastAPI GenAI service must be reachable and configured with `OPENROUTER_API_KEY`,
                  `GEMINI_API_KEY`, `DATABASE_URL`, and the shared `INTERNAL_SERVICE_TOKEN`. You can
                  still explore resources using Global Search, Marketly, Learn, and Video Hub.
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {lastSubmittedQuery && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void askAssistant(lastSubmittedQuery)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-current/30 bg-surface/80 px-3 text-xs font-semibold text-ink transition-colors hover:bg-surface cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Retry Query
                  </button>
                )}
                <Link
                  href={`/discover${lastSubmittedQuery ? `?q=${encodeURIComponent(lastSubmittedQuery)}` : ""}`}
                  onClick={onNavigate}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-edge bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-hover"
                >
                  Search Marketly Catalog <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </AlertBanner>
      )}

      {/* Helpful Empty State before first answer */}
      {!loading && !activeTurn && !errorState && (
        <Card className={cn("border-dashed", isCompact ? "p-5" : "p-6 sm:p-8")}>
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-accent-border bg-accent-soft text-accent-text">
              <DropletStarIcon size={20} interactive />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-editorial text-lg font-semibold text-ink">
                Ask About Claude, MCP, Agents, APIs &amp; Tutorials
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                Every response runs through the existing LangGraph + hybrid pgvector RAG pipeline
                and returns only verified citations and indexed videos—without fabricating sources.
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <Link
                  href="/discover"
                  onClick={onNavigate}
                  className="inline-flex items-center gap-1 rounded-lg border border-edge bg-surface-secondary px-3 py-1.5 font-medium text-ink hover:border-edge-strong"
                >
                  Explore Marketly Tools <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
                <Link
                  href="/learn"
                  onClick={onNavigate}
                  className="inline-flex items-center gap-1 rounded-lg border border-edge bg-surface-secondary px-3 py-1.5 font-medium text-ink hover:border-edge-strong"
                >
                  Browse Learn Hub <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
                <Link
                  href="/videos"
                  onClick={onNavigate}
                  className="inline-flex items-center gap-1 rounded-lg border border-edge bg-surface-secondary px-3 py-1.5 font-medium text-ink hover:border-edge-strong"
                >
                  Video Learning Hub <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Active Grounded Reply */}
      {activeTurn && (
        <div className={cn("grid gap-5", isCompact ? "grid-cols-1" : "lg:grid-cols-3")}>
          <Card className={cn("p-5 sm:p-6", !isCompact && "lg:col-span-2")}>
            <p className="mb-3 text-xs font-medium text-ink-subtle">
              Question: <span className="text-ink">&ldquo;{activeTurn.query}&rdquo;</span>
            </p>
            <div className="flex flex-wrap items-center gap-2 border-b border-edge pb-3">
              <Badge tone="terracotta">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {{
                  greeting: "Greeting",
                  troubleshooting: "Troubleshooting",
                  video_learning: "Video Learning",
                  learning_recommendation: "Learning Recommendation",
                  tool_discovery: "Tool Discovery",
                  tutorial_explanation: "Tutorial Explanation",
                }[activeTurn.reply.intent ?? ""] ?? "Knowledge Answer"}
              </Badge>
              {activeTurn.reply.citations.length > 0 && activeTurn.reply.citations_valid ? (
                <Badge tone="verified">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Citations Verified
                </Badge>
              ) : activeTurn.reply.guardrail_flags?.includes("no_approved_context") ? (
                <Badge tone="warning">No Approved Sources Found</Badge>
              ) : activeTurn.reply.guardrail_flags?.includes("greeting_fast_path") ? (
                <Badge tone="neutral">General Conversation</Badge>
              ) : (
                <Badge tone="warning">Citation Check Needed</Badge>
              )}
              {activeTurn.reply.cache_hit && (
                <Badge tone="verified">Semantic Cache Hit ($0.00)</Badge>
              )}
            </div>

            <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-ink">
              {activeTurn.reply.answer}
            </div>

            <div className="mt-6 flex flex-wrap gap-4 border-t border-edge pt-4 text-xs text-ink-subtle">
              <span className="inline-flex items-center gap-1">
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                Model: {activeTurn.reply.model}
              </span>
              <span>In: {activeTurn.reply.input_tokens} tok</span>
              <span>Cached: {activeTurn.reply.cached_input_tokens} tok</span>
              <span>Out: {activeTurn.reply.output_tokens} tok</span>
              <span>Cost: ${activeTurn.reply.estimated_cost_usd.toFixed(6)}</span>
              <span>Latency: {activeTurn.reply.latency_ms} ms</span>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="font-editorial flex items-center gap-2 text-lg font-semibold text-ink">
              <BookOpen className="h-4 w-4 text-accent-text" aria-hidden="true" />
              Grounded Sources ({activeTurn.reply.citations.length})
            </h3>
            {activeTurn.reply.citations.length === 0 ? (
              <p className="mt-3 text-xs text-ink-muted">
                No retrieved chunks cited for this answer.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {activeTurn.reply.citations.map((c) => (
                  <li
                    key={c.chunk_id}
                    className="rounded-lg border border-edge bg-elevated p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-ink">{c.title}</span>
                      <span className="font-mono-code text-[10px] text-accent-text">
                        [{c.chunk_id}]
                      </span>
                    </div>
                    <p className="mt-1.5 text-ink-muted">{c.snippet}...</p>
                    {safeExternalHref(c.source_url) && (
                      <a
                        href={safeExternalHref(c.source_url) ?? undefined}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="mt-2 inline-block font-medium text-accent-text hover:underline"
                      >
                        View Source &rarr;
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {activeTurn.reply.video_recommendations &&
              activeTurn.reply.video_recommendations.length > 0 && (
                <div className="mt-6 border-t border-edge pt-5">
                  <h4 className="font-editorial flex items-center gap-2 text-base font-semibold text-ink">
                    <PlayCircle className="h-4 w-4 text-accent-text" aria-hidden="true" />
                    Grounded Video Recommendations
                  </h4>
                  <ul className="mt-3 space-y-2.5">
                    {activeTurn.reply.video_recommendations.map((v) => (
                      <li
                        key={v.youtube_video_id}
                        className="rounded-lg border border-edge bg-elevated p-3 text-xs"
                      >
                        <Link
                          href={`/videos/${v.slug}`}
                          onClick={onNavigate}
                          className="font-semibold text-ink hover:text-accent-text"
                        >
                          {v.title}
                        </Link>
                        {v.channel_name && (
                          <p className="mt-0.5 text-ink-subtle">{v.channel_name}</p>
                        )}
                        {v.why_useful && <p className="mt-1 text-ink-muted">{v.why_useful}</p>}
                        <div className="mt-2 flex items-center justify-between">
                          <Badge tone="neutral">
                            {v.grounding_basis === "transcript"
                              ? "Transcript-backed"
                              : "Metadata-based"}
                          </Badge>
                          <a
                            href={safeExternalHref(v.canonical_url) ?? undefined}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="font-medium text-accent-text hover:underline"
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

      {/* Previous Session Turns */}
      {turns.length > 1 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            Recent Questions in This Session
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {turns.slice(1).map((prev) => (
              <button
                key={prev.id}
                type="button"
                onClick={() =>
                  setTurns((cur) => [prev, ...cur.filter((t) => t.id !== prev.id)])
                }
                className="rounded-lg border border-edge bg-surface p-3 text-left text-xs transition-colors hover:border-edge-strong hover:bg-surface-hover cursor-pointer"
              >
                <p className="truncate font-semibold text-ink">{prev.query}</p>
                <p className="mt-0.5 line-clamp-1 text-ink-muted">{prev.reply.answer}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
