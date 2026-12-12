"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  ExternalLink,
  Layers,
  List,
  Network,
  PlayCircle,
  ShieldAlert,
  Terminal,
  Wrench,
} from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export interface StageMatchedResource {
  slug: string;
  name: string;
  toolType: string;
  tagline: string;
  roleTag: "Required" | "Recommended" | "Optional";
  officialUrl: string;
}

export interface WorkflowStage {
  id: string;
  title: string;
  role: string;
  whyMatters?: string;
  modelRecommendation: string;
  toolsAndSkills: string[];
  promptFocus: string;
  qualityGate: string;
  instructions?: string[];
  installCommand?: string;
  configSnippet?: string;
  expectedOutput?: string;
  verificationChecklist?: string[];
  dependsOn?: string[];
  marketlyQuery?: string;
  matchedResources?: StageMatchedResource[];
  relatedTutorials?: Array<{ slug: string; title: string }>;
  relatedVideos?: Array<{ slug: string; title: string; channelName: string }>;
}

export function WorkflowVisualizer({
  title = "Interactive Production Workflow",
  subtitle = "Click any connected stage to inspect exact steps, Skills/MCP servers, config snippets, and verification gates.",
  stages,
}: {
  title?: string;
  subtitle?: string;
  stages: WorkflowStage[];
}) {
  const [selectedId, setSelectedId] = useState<string>(stages[0]?.id ?? "");
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<"graph" | "list">("graph");
  const [expanded, setExpanded] = useState(true);

  const activeStage = stages.find((s) => s.id === selectedId) ?? stages[0];
  if (!activeStage) return null;

  const activeIdx = stages.findIndex((s) => s.id === activeStage.id);
  const completedSet = new Set(completedIds);
  const completionPct = Math.round((completedSet.size / Math.max(stages.length, 1)) * 100);

  function toggleStageComplete(id: string) {
    setCompletedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  return (
    <Card className="p-5 sm:p-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="terracotta">Interactive Workflow Graph</Badge>
            <span className="font-mono-code text-[11px] text-ink-muted">
              {completedSet.size}/{stages.length} completed ({completionPct}%)
            </span>
          </div>
          <h3 className="font-editorial mt-2 text-2xl font-semibold text-ink">{title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Workflow view mode"
            className="inline-flex items-center rounded-lg border border-edge bg-surface-secondary p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode("graph")}
              aria-pressed={viewMode === "graph"}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors cursor-pointer",
                viewMode === "graph" ? "bg-surface text-ink shadow-xs" : "text-ink-muted hover:text-ink",
              )}
            >
              <Network className="h-3.5 w-3.5" aria-hidden="true" />
              Graph
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-pressed={viewMode === "list"}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors cursor-pointer",
                viewMode === "list" ? "bg-surface text-ink shadow-xs" : "text-ink-muted hover:text-ink",
              )}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              Accessible List
            </button>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-edge bg-surface-secondary px-3 text-xs font-medium text-ink-muted hover:border-edge-strong hover:text-ink cursor-pointer"
          >
            {expanded ? (
              <>
                Collapse <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            ) : (
              <>
                Expand <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-surface-secondary">
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-300"
          style={{ width: `${completionPct}%` }}
        />
      </div>

      {/* Connected Node Graph OR Accessible Vertical List */}
      {viewMode === "graph" ? (
        <div
          role="tablist"
          aria-label={title}
          className="mt-5 flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center"
        >
          {stages.map((stage, idx) => {
            const isSelected = stage.id === activeStage.id;
            const isDone = completedSet.has(stage.id);
            const depsMet =
              !stage.dependsOn ||
              stage.dependsOn.every((depId) => completedSet.has(depId));
            return (
              <div key={stage.id} className="flex items-center gap-2">
                <button
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => {
                    setSelectedId(stage.id);
                    if (!expanded) setExpanded(true);
                  }}
                  className={cn(
                    "inline-flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors md:w-auto cursor-pointer",
                    isSelected
                      ? "border-accent bg-accent text-on-accent shadow-xs"
                      : isDone
                        ? "border-verified-border bg-verified-soft text-ink"
                        : "border-edge bg-surface-secondary text-ink hover:border-edge-strong hover:bg-surface-hover",
                  )}
                >
                  <span
                    className={cn(
                      "font-mono-code inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold",
                      isSelected
                        ? "bg-surface/20 text-on-accent"
                        : isDone
                          ? "bg-verified text-white"
                          : "bg-surface text-accent-text",
                    )}
                  >
                    {isDone ? <Check className="h-3 w-3" aria-hidden="true" /> : idx + 1}
                  </span>
                  <span className="truncate">{stage.title}</span>
                  {!depsMet && !isDone && !isSelected && (
                    <span className="ml-auto rounded bg-surface px-1.5 py-0.5 text-[9px] text-ink-subtle md:ml-1">
                      Prereq
                    </span>
                  )}
                </button>
                {idx < stages.length - 1 && (
                  <ArrowRight
                    className="hidden h-3.5 w-3.5 shrink-0 text-ink-subtle md:block"
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <ol className="mt-5 space-y-2">
          {stages.map((stage, idx) => {
            const isSelected = stage.id === activeStage.id;
            const isDone = completedSet.has(stage.id);
            return (
              <li key={stage.id}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(stage.id);
                    setExpanded(true);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left text-xs transition-colors cursor-pointer",
                    isSelected
                      ? "border-accent-border bg-surface-secondary font-semibold text-ink"
                      : "border-edge bg-surface text-ink-muted hover:border-edge-strong hover:text-ink",
                  )}
                >
                  <span>
                    <span className="font-mono-code mr-2 text-accent-text">{idx + 1}.</span>
                    {stage.title}
                  </span>
                  <span className="text-[11px]">
                    {isDone ? "Completed" : isSelected ? "Current" : "Pending"}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {/* Selected Stage Deep Inspection Panel */}
      {expanded && (
        <div className="mt-6 rounded-xl border border-edge bg-surface-secondary p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-edge pb-3.5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-code text-[11px] uppercase tracking-wider text-accent-text">
                  Stage {activeIdx + 1} of {stages.length}
                </span>
                {activeIdx === 0 && <Badge tone="neutral">Start</Badge>}
                {activeIdx === stages.length - 1 && <Badge tone="verified">Completion</Badge>}
                {activeStage.dependsOn && activeStage.dependsOn.length > 0 && (
                  <span className="text-[11px] text-ink-subtle">
                    · Requires: {activeStage.dependsOn.join(", ")}
                  </span>
                )}
              </div>
              <h4 className="font-editorial mt-1 text-xl font-semibold text-ink">
                {activeStage.title}
              </h4>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="verified">
                <Cpu className="h-3 w-3" aria-hidden="true" />
                {activeStage.modelRecommendation}
              </Badge>
              <button
                type="button"
                onClick={() => toggleStageComplete(activeStage.id)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer",
                  completedSet.has(activeStage.id)
                    ? "border-verified-border bg-verified-soft text-verified"
                    : "border-edge bg-surface text-ink hover:border-edge-strong",
                )}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {completedSet.has(activeStage.id) ? "Completed" : "Mark Stage Done"}
              </button>
            </div>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-ink">{activeStage.role}</p>
          {activeStage.whyMatters && (
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              <strong className="text-ink">Why this stage matters:</strong> {activeStage.whyMatters}
            </p>
          )}

          {/* Step-by-step Instructions & Expected Output */}
          {activeStage.instructions && activeStage.instructions.length > 0 && (
            <div className="mt-4 rounded-lg border border-edge bg-surface p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                Exact Implementation Steps
              </p>
              <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-ink-muted">
                {activeStage.instructions.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          )}

          {(activeStage.installCommand || activeStage.configSnippet) && (
            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              {activeStage.installCommand && (
                <div className="rounded-lg border border-edge bg-code p-3">
                  <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                    <Terminal className="h-3 w-3 text-accent-text" aria-hidden="true" />
                    Install / Run Command
                  </p>
                  <pre className="overflow-x-auto font-mono-code text-xs text-code-ink">
                    <code>{activeStage.installCommand}</code>
                  </pre>
                </div>
              )}
              {activeStage.configSnippet && (
                <div className="rounded-lg border border-edge bg-code p-3">
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                    Configuration Example
                  </p>
                  <pre className="overflow-x-auto font-mono-code text-[11px] text-code-ink">
                    <code>{activeStage.configSnippet}</code>
                  </pre>
                </div>
              )}
            </div>
          )}

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-edge bg-surface p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Wrench className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                Tools &amp; Skills
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {activeStage.toolsAndSkills.map((item) => (
                  <span
                    key={item}
                    className="rounded border border-edge bg-surface-secondary px-2 py-0.5 text-[11px] text-ink-muted"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-edge bg-surface p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Layers className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                Prompt / Context Focus
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                {activeStage.promptFocus}
              </p>
            </div>

            <div className="rounded-lg border border-edge bg-surface p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <ShieldAlert className="h-3.5 w-3.5 text-verified" aria-hidden="true" />
                Verification Gate
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                {activeStage.qualityGate}
              </p>
              {activeStage.verificationChecklist &&
                activeStage.verificationChecklist.length > 0 && (
                  <ul className="mt-2 space-y-1 text-[11px] text-ink-subtle">
                    {activeStage.verificationChecklist.map((chk) => (
                      <li key={chk}>✓ {chk}</li>
                    ))}
                  </ul>
                )}
            </div>
          </div>

          {activeStage.expectedOutput && (
            <p className="mt-3 text-xs text-ink-muted">
              <strong className="text-ink">Expected output:</strong> {activeStage.expectedOutput}
            </p>
          )}

          {/* Real Marketly Stage Recommendations + "More" action */}
          {((activeStage.matchedResources && activeStage.matchedResources.length > 0) ||
            activeStage.marketlyQuery) && (
            <div className="mt-4 rounded-xl border border-edge bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                  Verified Marketly Recommendations for This Stage
                </span>
                {activeStage.marketlyQuery && (
                  <Link
                    href={`/discover?q=${encodeURIComponent(activeStage.marketlyQuery)}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent-text hover:underline"
                  >
                    More in Marketly
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                )}
              </div>

              {activeStage.matchedResources && activeStage.matchedResources.length > 0 ? (
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {activeStage.matchedResources.map((res) => (
                    <Link
                      key={res.slug}
                      href={`/discover/${res.slug}`}
                      className="flex flex-col justify-between rounded-lg border border-edge bg-surface-secondary p-3 transition-colors hover:border-edge-strong"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5">
                          <Badge
                            tone={res.roleTag === "Required" ? "terracotta" : "neutral"}
                            className="px-1.5 py-0 text-[10px]"
                          >
                            {res.roleTag}
                          </Badge>
                          <span className="font-mono-code text-[10px] uppercase text-ink-subtle">
                            {res.toolType}
                          </span>
                        </div>
                        <p className="mt-1.5 truncate text-xs font-semibold text-ink">
                          {res.name}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-ink-muted">
                          {res.tagline}
                        </p>
                      </div>
                      <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-accent-text">
                        Open in Marketly <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-ink-muted">
                  No direct indexed resource matched this stage automatically — explore related tools in Marketly.
                </p>
              )}
            </div>
          )}

          {/* Related Tutorials & Videos */}
          {((activeStage.relatedTutorials && activeStage.relatedTutorials.length > 0) ||
            (activeStage.relatedVideos && activeStage.relatedVideos.length > 0)) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {activeStage.relatedTutorials?.map((tut) => (
                <Link
                  key={tut.slug}
                  href={`/learn/${tut.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-edge-strong"
                >
                  <BookOpen className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                  {tut.title}
                </Link>
              ))}
              {activeStage.relatedVideos?.map((v) => (
                <Link
                  key={v.slug}
                  href={`/videos/${v.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-edge-strong"
                >
                  <PlayCircle className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                  {v.title}
                </Link>
              ))}
            </div>
          )}

          <div className="mt-4 flex items-center justify-between border-t border-edge pt-3">
            <button
              type="button"
              disabled={activeIdx <= 0}
              onClick={() => setSelectedId(stages[activeIdx - 1]!.id)}
              className="rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink disabled:opacity-40 cursor-pointer"
            >
              &larr; Previous Stage
            </button>
            <button
              type="button"
              disabled={activeIdx >= stages.length - 1}
              onClick={() => setSelectedId(stages[activeIdx + 1]!.id)}
              className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-on-accent hover:bg-accent-hover disabled:opacity-40 cursor-pointer"
            >
              Next Stage &rarr;
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}
