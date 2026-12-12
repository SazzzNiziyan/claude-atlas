"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  Loader2,
  PlayCircle,
  Search,
  Sparkles,
} from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import type { CourseRecommendationResult } from "@/lib/course-recommender";

const EXAMPLE_QUERIES = [
  "I want to learn Claude Code from zero",
  "How do I build an MCP server?",
  "Teach me LangGraph",
  "I am a beginner and want to build an AI agent using Claude",
  "How do I build a RAG application?",
  "How can I generate videos using AI?",
];

export function LearnSearchClient() {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<string>("auto");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<CourseRecommendationResult | null>(null);

  async function runRecommendation(targetQuery: string, targetLevel = level) {
    const clean = targetQuery.trim();
    if (!clean) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const sp = new URLSearchParams({ q: clean });
      if (targetLevel !== "auto") sp.set("level", targetLevel);
      const res = await fetch(`/api/learn/recommend?${sp.toString()}`);
      if (!res.ok) throw new Error(`Recommendation request failed (${res.status})`);
      const data = (await res.json()) as CourseRecommendationResult;
      setResult(data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not generate course recommendations.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runRecommendation(query);
  }

  return (
    <section
      aria-label="Learn topic search and course recommender"
      className="mt-8 rounded-2xl border border-edge bg-surface p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Badge tone="terracotta">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Goal-Based Course Finder
          </Badge>
          <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink">
            What do you want to learn or build?
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Describe your goal in plain language to get matched courses, prerequisites,
            learning paths, videos, and documentation.
          </p>
        </div>

        <Link
          href="/build/claude-code#onboarding"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-accent-border bg-accent-soft px-3.5 text-xs font-medium text-accent-text hover:bg-accent/20"
        >
          New to Claude? Start Guided Route
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        role="search"
        aria-label="Search Learn courses and topics"
        className="mt-5 flex flex-col gap-2.5 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            id="learn-topic-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g., I am a beginner and want to build an AI agent using Claude..."
            aria-label="Describe what you want to learn"
            className="h-11 w-full rounded-xl border border-edge-strong bg-surface-secondary pr-4 pl-10 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
          />
        </div>

        <select
          aria-label="Your experience level"
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="h-11 rounded-xl border border-edge-strong bg-surface-secondary px-3 text-xs font-medium text-ink focus:border-accent focus:outline-none"
        >
          <option value="auto">Auto-detect level</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>

        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          )}
          Recommend Path
        </button>
      </form>

      {/* Example Goal Prompts */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium text-ink-subtle">Try:</span>
        {EXAMPLE_QUERIES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => {
              setQuery(ex);
              void runRecommendation(ex);
            }}
            className="rounded-lg border border-edge bg-surface-secondary px-2.5 py-1 text-[11px] text-ink-muted transition-colors hover:border-edge-strong hover:text-ink cursor-pointer"
          >
            {ex}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="mt-4 rounded-xl border border-danger-border bg-danger-soft p-3 text-xs text-danger">
          {errorMsg}
        </div>
      )}

      {/* Recommendation Output */}
      {result && (
        <div className="mt-6 space-y-5 border-t border-edge pt-6">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge tone="terracotta">{result.subject}</Badge>
            <Badge tone="neutral" className="capitalize">
              Level: {result.estimatedLevel}
            </Badge>
            <span className="text-ink-muted">{result.learningObjective}</span>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            {/* Best Match + Alternatives */}
            <div className="space-y-4 lg:col-span-7">
              {result.bestMatch ? (
                <Card className="border-accent-border bg-surface-secondary p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone="verified">Best Match</Badge>
                    <div className="flex items-center gap-2 text-xs text-ink-subtle">
                      <span className="capitalize">{result.bestMatch.difficulty}</span>
                      {result.bestMatch.estimatedMinutes && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {result.bestMatch.estimatedMinutes} min
                        </span>
                      )}
                    </div>
                  </div>
                  <h3 className="font-editorial mt-3 text-xl font-semibold text-ink">
                    {result.bestMatch.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-ink-muted">{result.bestMatch.summary}</p>
                  <p className="mt-3 rounded-lg border border-edge bg-surface p-3 text-xs text-ink">
                    <strong className="text-accent-text">Why this matches:</strong>{" "}
                    {result.bestMatch.whyMatched}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Link
                      href={result.bestMatch.href}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-medium text-on-accent hover:bg-accent-hover"
                    >
                      Start Course
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    {result.bestMatch.externalUrl && (
                      <a
                        href={result.bestMatch.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-edge bg-surface px-3.5 text-xs font-medium text-ink hover:border-edge-strong"
                      >
                        Official Host
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </Card>
              ) : (
                <Card className="p-5 text-sm text-ink-muted">
                  No direct course record matched your query. Follow the recommended learning
                  path on the right to get started cleanly.
                </Card>
              )}

              {result.alternativeCourses.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                    Alternative Courses &amp; Guides
                  </h3>
                  <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                    {result.alternativeCourses.map((alt) => (
                      <Link key={alt.id} href={alt.href} className="block">
                        <Card variant="interactive" className="h-full p-4">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <Badge tone="neutral" className="capitalize">
                              {alt.kind.replace("_", " ")}
                            </Badge>
                            <span className="capitalize text-ink-subtle">{alt.difficulty}</span>
                          </div>
                          <p className="font-editorial mt-2 text-base font-semibold text-ink">
                            {alt.title}
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs text-ink-muted">
                            {alt.summary}
                          </p>
                        </Card>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Prerequisites, Recommended Path, Videos & Docs */}
            <div className="space-y-4 lg:col-span-5">
              {result.recommendedLearningPath && (
                <Card className="p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent-text">
                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                    Recommended Learning Path
                  </div>
                  <h4 className="font-editorial mt-2 text-lg font-semibold text-ink">
                    {result.recommendedLearningPath.title}
                  </h4>
                  <p className="mt-1 text-xs text-ink-muted">
                    {result.recommendedLearningPath.summary}
                  </p>
                  <ol className="mt-3 space-y-1.5 text-xs text-ink">
                    {result.recommendedLearningPath.steps.map((st, idx) => (
                      <li key={st} className="flex items-start gap-2">
                        <span className="font-mono-code font-semibold text-accent-text">
                          {idx + 1}.
                        </span>
                        <span>{st}</span>
                      </li>
                    ))}
                  </ol>
                  <Link
                    href={result.recommendedLearningPath.href}
                    className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-accent-text hover:underline"
                  >
                    Open Learning Path &rarr;
                  </Link>
                </Card>
              )}

              <Card className="p-5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  Prerequisites
                </h4>
                <ul className="mt-2.5 space-y-1.5 text-xs text-ink-muted">
                  {result.prerequisites.map((p) => (
                    <li key={p} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verified"
                        aria-hidden="true"
                      />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              {(result.relatedVideos.length > 0 || result.relatedDocs.length > 0) && (
                <Card className="p-5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                    Companion Videos &amp; Docs
                  </h4>
                  <div className="mt-2.5 space-y-2 text-xs">
                    {result.relatedVideos.map((v) => (
                      <Link
                        key={v.slug}
                        href={`/videos/${v.slug}`}
                        className="flex items-center gap-2 rounded-lg border border-edge bg-surface-secondary px-3 py-2 text-ink hover:border-edge-strong"
                      >
                        <PlayCircle
                          className="h-3.5 w-3.5 shrink-0 text-accent-text"
                          aria-hidden="true"
                        />
                        <span className="truncate font-medium">{v.title}</span>
                      </Link>
                    ))}
                    {result.relatedDocs.map((d) => (
                      <Link
                        key={d.href}
                        href={d.href}
                        className="flex items-center gap-2 rounded-lg border border-edge bg-surface-secondary px-3 py-2 text-ink hover:border-edge-strong"
                      >
                        <BookOpen
                          className="h-3.5 w-3.5 shrink-0 text-ink-muted"
                          aria-hidden="true"
                        />
                        <span className="truncate font-medium">{d.name}</span>
                      </Link>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
