"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MapPin,
  Wrench,
} from "lucide-react";
import { CodeBlock } from "@/components/ui/code-block";
import { Badge, Card } from "@/components/ui/primitives";
import type { AutomationImplementationStep } from "@/lib/automation-blueprints-types";
import { cn } from "@/lib/utils";

export function ImplementationGuideSection({
  blueprintSlug,
  steps,
  isAuthenticated,
}: {
  blueprintSlug: string;
  steps: AutomationImplementationStep[];
  isAuthenticated: boolean;
}) {
  const workflowKey = `automation:${blueprintSlug}`;
  const localKey = `atlas-wf:${workflowKey}`;

  const [openStepIds, setOpenStepIds] = useState<string[]>(() =>
    steps.slice(0, 2).map((s) => s.id),
  );
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const raw = localStorage.getItem(localKey);
        if (raw && active) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            setCompletedIds(parsed.filter((x) => typeof x === "string"));
          }
        }
      } catch {
        // ignore storage errors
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
          // ignore network errors
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [isAuthenticated, localKey, workflowKey]);

  function toggleOpen(id: string) {
    setOpenStepIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function toggleComplete(id: string) {
    const next = completedIds.includes(id)
      ? completedIds.filter((x) => x !== id)
      : [...completedIds, id];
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

  const completedSet = new Set(completedIds);
  const completedCount = steps.filter((s) => completedSet.has(s.id)).length;
  const pct = Math.round((completedCount / Math.max(steps.length, 1)) * 100);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Badge tone="terracotta">Step-by-Step Implementation Guide</Badge>
          <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink">
            Build &amp; Configure This Automation ({steps.length} Steps)
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Expand each step for exact configuration, endpoints, payloads, expected results, and
            common pitfalls. Progress is saved automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-code rounded-lg border border-edge bg-surface px-2.5 py-1.5 text-xs text-ink-muted">
            {completedCount}/{steps.length} done ({pct}%)
          </span>
          <button
            type="button"
            onClick={() => setOpenStepIds(steps.map((s) => s.id))}
            className="rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted hover:border-edge-strong hover:text-ink cursor-pointer"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={() => setOpenStepIds([])}
            className="rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted hover:border-edge-strong hover:text-ink cursor-pointer"
          >
            Collapse All
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-secondary">
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="space-y-3">
        {steps.map((step) => {
          const isOpen = openStepIds.includes(step.id);
          const isDone = completedSet.has(step.id);

          return (
            <Card key={step.id} className="overflow-hidden">
              <div className="flex items-center justify-between gap-3 p-4 sm:px-6 sm:py-4">
                <button
                  type="button"
                  onClick={() => toggleOpen(step.id)}
                  aria-expanded={isOpen}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                >
                  <span
                    className={cn(
                      "font-mono-code inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold",
                      isDone
                        ? "bg-verified-soft text-verified"
                        : "bg-accent-soft text-accent-text",
                    )}
                  >
                    {isDone ? <Check className="h-4 w-4" aria-hidden="true" /> : step.stepNumber}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-editorial text-lg font-semibold text-ink">
                      Step {step.stepNumber}: {step.title}
                    </h3>
                    <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">{step.whatToDo}</p>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleComplete(step.id)}
                    aria-pressed={isDone}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer",
                      isDone
                        ? "border-verified-border bg-verified-soft text-verified"
                        : "border-edge bg-surface-secondary text-ink-muted hover:border-edge-strong hover:text-ink",
                    )}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">{isDone ? "Completed" : "Mark Done"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleOpen(step.id)}
                    aria-label={isOpen ? `Collapse Step ${step.stepNumber}` : `Expand Step ${step.stepNumber}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-edge bg-surface-secondary text-ink-muted hover:text-ink cursor-pointer"
                  >
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="space-y-4 border-t border-edge bg-surface-secondary/40 p-4 sm:p-6">
                  <p className="text-sm leading-relaxed text-ink">{step.whatToDo}</p>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="rounded-lg border border-edge bg-surface p-3">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                        <Wrench className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                        Tool to Use
                      </p>
                      <p className="mt-1 text-xs font-medium text-ink">{step.toolToUse}</p>
                    </div>
                    <div className="rounded-lg border border-edge bg-surface p-3">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                        <MapPin className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                        Where to Perform
                      </p>
                      <p className="font-mono-code mt-1 text-xs text-ink">{step.whereToPerform}</p>
                    </div>
                    {step.apiEndpointOrSetting && (
                      <div className="rounded-lg border border-edge bg-surface p-3 sm:col-span-2 lg:col-span-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                          Endpoint / Setting
                        </p>
                        <p className="font-mono-code mt-1 break-all text-xs text-accent-text">
                          {step.apiEndpointOrSetting}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="rounded-lg border border-edge bg-surface p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                      Configuration Instructions
                    </p>
                    <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-ink-muted">
                      {step.configurationInstructions.map((inst) => (
                        <li key={inst}>{inst}</li>
                      ))}
                    </ol>
                  </div>

                  {step.codeSnippet && (
                    <CodeBlock
                      code={step.codeSnippet.code}
                      language={step.codeSnippet.language}
                      label={step.codeSnippet.label}
                    />
                  )}

                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="rounded-lg border border-verified-border bg-verified-soft/40 p-3.5">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-verified">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Expected Result
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-ink">
                        {step.expectedResult}
                      </p>
                    </div>

                    <div className="rounded-lg border border-edge bg-surface p-3.5">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-500">
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        Common Mistakes &amp; Troubleshooting
                      </p>
                      <ul className="mt-1.5 space-y-1 text-xs text-ink-muted">
                        {step.commonMistakes.map((mistake) => (
                          <li key={mistake} className="flex items-start gap-1.5">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                            <span>{mistake}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
