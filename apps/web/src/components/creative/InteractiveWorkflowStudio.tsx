"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  PlayCircle,
  Terminal,
  Wrench,
} from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import type { CatalogTool } from "@/lib/catalog";
import type { InteractiveCreativeWorkflow } from "@/lib/creative-workflows";
import { cn } from "@/lib/utils";
import type { CatalogVideo } from "@/lib/videos";

function CopyBlock({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="rounded-xl border border-edge bg-surface-secondary/50 p-3.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
          {label}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${label}`}
          className="inline-flex items-center gap-1 rounded-md border border-edge bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-muted hover:border-edge-strong hover:text-ink cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-verified" /> Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" /> Copy
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto whitespace-pre-wrap text-xs leading-relaxed text-ink">
        <code>{value}</code>
      </pre>
    </div>
  );
}

export function InteractiveWorkflowStudio({
  workflow,
  matchedTools,
  relatedVideos,
  isAuthenticated,
}: {
  workflow: InteractiveCreativeWorkflow;
  matchedTools: CatalogTool[];
  relatedVideos: CatalogVideo[];
  isAuthenticated: boolean;
}) {
  const workflowKey = `${workflow.categorySlug}:${workflow.slug}`;
  const localKey = `atlas-wf:${workflowKey}`;

  const [activeIndex, setActiveIndex] = useState(0);
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    async function loadProgress() {
      try {
        const raw = localStorage.getItem(localKey);
        if (raw && active) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setCompletedIds(parsed.filter((x) => typeof x === "string"));
        }
      } catch {
        // ignore
      }
      if (isAuthenticated) {
        try {
          const res = await fetch(
            `/api/workflow-progress?workflowKey=${encodeURIComponent(workflowKey)}`,
          );
          if (res.ok && active) {
            const data = (await res.json()) as { completedStepIds?: string[] };
            if (Array.isArray(data.completedStepIds) && data.completedStepIds.length > 0) {
              setCompletedIds(data.completedStepIds);
            }
          }
        } catch {
          // ignore
        }
      }
    }
    loadProgress();
    return () => {
      active = false;
    };
  }, [isAuthenticated, localKey, workflowKey]);

  async function toggleStepComplete(stepId: string) {
    const next = completedIds.includes(stepId)
      ? completedIds.filter((id) => id !== stepId)
      : [...completedIds, stepId];
    setCompletedIds(next);
    try {
      localStorage.setItem(localKey, JSON.stringify(next));
    } catch {
      // ignore
    }
    if (isAuthenticated) {
      fetch("/api/workflow-progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workflowKey, completedStepIds: next }),
      }).catch(() => {});
    }
  }

  const currentStep = workflow.steps[activeIndex] ?? workflow.steps[0];
  if (!currentStep) return null;

  const completedSet = new Set(completedIds);
  const progressPct = Math.round(
    (workflow.steps.filter((s) => completedSet.has(s.stepId)).length /
      Math.max(workflow.steps.length, 1)) *
      100,
  );
  const isCurrentDone = completedSet.has(currentStep.stepId);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* LEFT: Overview, Progress & Step Navigator */}
      <aside className="space-y-4 lg:col-span-3">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-ink">Workflow Progress</span>
            <span className="font-mono-code text-accent-text">{progressPct}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-secondary">
            <div
              className="h-full rounded-full bg-terracotta transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-ink-subtle">
            {completedSet.size} of {workflow.steps.length} steps completed
          </p>
        </Card>

        <Card className="p-3">
          <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
            Steps
          </p>
          <nav aria-label="Workflow steps" className="space-y-1">
            {workflow.steps.map((step, idx) => {
              const active = idx === activeIndex;
              const done = completedSet.has(step.stepId);
              return (
                <button
                  key={step.stepId}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-current={active ? "step" : undefined}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer",
                    active
                      ? "bg-accent-soft font-semibold text-ink"
                      : "text-ink-muted hover:bg-surface-hover hover:text-ink",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                      done
                        ? "border-terracotta bg-terracotta text-accent-on-solid"
                        : active
                          ? "border-terracotta text-accent-text"
                          : "border-edge text-ink-subtle",
                    )}
                  >
                    {done ? <Check className="h-3 w-3" /> : step.stepNumber}
                  </span>
                  <span className="truncate">{step.title}</span>
                </button>
              );
            })}
          </nav>
        </Card>
      </aside>

      {/* CENTER: Current Step Instructions, Prompts, Commands & Verification */}
      <div className="space-y-5 lg:col-span-6">
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone="terracotta">
              Step {currentStep.stepNumber} of {workflow.steps.length}
            </Badge>
            <button
              type="button"
              onClick={() => toggleStepComplete(currentStep.stepId)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer",
                isCurrentDone
                  ? "bg-verified-soft text-verified-text border border-verified-border"
                  : "border border-edge bg-surface text-ink hover:border-terracotta",
              )}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isCurrentDone ? "Completed" : "Mark Step Complete"}
            </button>
          </div>

          <h2 className="font-editorial mt-3 text-2xl font-semibold text-ink">
            {currentStep.title}
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
            {currentStep.instructions}
          </p>

          <div className="mt-5 space-y-4">
            {currentStep.examplePrompt && (
              <CopyBlock label="Example Prompt" value={currentStep.examplePrompt} />
            )}
            {currentStep.command && (
              <CopyBlock label="Command" value={currentStep.command} />
            )}
            {currentStep.configSnippet && (
              <CopyBlock label="Configuration" value={currentStep.configSnippet} />
            )}
          </div>

          <div className="mt-5 rounded-xl border border-edge bg-surface-secondary/40 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              Expected Output
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink">{currentStep.expectedOutput}</p>
          </div>

          {currentStep.verificationChecklist.length > 0 && (
            <div className="mt-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                Verification Checklist
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-ink-muted">
                {currentStep.verificationChecklist.map((chk) => (
                  <li key={chk} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-text" />
                    <span>{chk}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Previous / Next Step Navigation */}
          <div className="mt-6 flex items-center justify-between border-t border-edge pt-4">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-edge px-3.5 py-2 text-xs font-medium text-ink disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Previous Step
            </button>
            <button
              type="button"
              disabled={activeIndex >= workflow.steps.length - 1}
              onClick={() => setActiveIndex((i) => Math.min(workflow.steps.length - 1, i + 1))}
              className="inline-flex items-center gap-1.5 rounded-lg bg-terracotta px-3.5 py-2 text-xs font-semibold text-accent-on-solid disabled:opacity-40 cursor-pointer"
            >
              Next Step <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </Card>
      </div>

      {/* RIGHT: Recommended Resources, Docs & Videos Rail */}
      <aside className="space-y-4 lg:col-span-3">
        <Card className="p-4">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            <Wrench className="h-3.5 w-3.5 text-accent-text" /> Matched Marketly Tools
          </h3>
          {matchedTools.length === 0 ? (
            <p className="mt-2.5 text-xs text-ink-muted">
              Browse{" "}
              <Link href="/discover" className="font-semibold text-accent-text hover:underline">
                Marketly
              </Link>{" "}
              for {workflow.categoryName} tools.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {matchedTools.map((tool) => (
                <li key={tool.slug} className="rounded-lg border border-edge p-2.5">
                  <Link
                    href={`/discover/${tool.slug}`}
                    className="block text-xs font-semibold text-ink hover:text-accent-text"
                  >
                    {tool.name}
                  </Link>
                  <p className="mt-0.5 line-clamp-2 text-[11px] text-ink-muted">{tool.tagline}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {workflow.officialDocs.length > 0 && (
          <Card className="p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              <Terminal className="h-3.5 w-3.5 text-accent-text" /> Documentation
            </h3>
            <ul className="mt-2.5 space-y-2 text-xs">
              {workflow.officialDocs.map((doc) => (
                <li key={doc.url}>
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-accent-text hover:underline"
                  >
                    {doc.label} <ExternalLink className="h-3 w-3" />
                  </a>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {relatedVideos.length > 0 && (
          <Card className="p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              <PlayCircle className="h-3.5 w-3.5 text-accent-text" /> Related Videos
            </h3>
            <ul className="mt-3 space-y-2.5">
              {relatedVideos.map((vid) => (
                <li key={vid.slug} className="border-b border-edge pb-2 last:border-b-0 last:pb-0">
                  <Link
                    href={`/videos/${vid.slug}`}
                    className="block text-xs font-medium text-ink hover:text-accent-text"
                  >
                    {vid.title}
                  </Link>
                  <p className="mt-0.5 text-[10px] text-ink-subtle">{vid.channelName}</p>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </aside>
    </div>
  );
}
