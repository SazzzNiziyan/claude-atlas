"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Cpu,
  GitBranch,
  Inbox,
  Layers,
  Send,
  ShieldAlert,
  Sparkles,
  Zap,
} from "lucide-react";
import { NODE_KIND_META } from "@/components/automation/AutomationIcons";
import { Badge, Card } from "@/components/ui/primitives";
import type { AutomationWorkflowStep } from "@/lib/automation-blueprints-types";
import { cn } from "@/lib/utils";

/**
 * Compact visual node strip embedded directly in the Automation Hero section.
 */
export function HeroWorkflowPreview({
  steps,
}: {
  steps: AutomationWorkflowStep[];
}) {
  return (
    <div
      className="mt-6 rounded-xl border border-edge bg-surface-secondary/80 p-4"
      aria-label="Automation workflow overview"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
          End-to-End Blueprint Pipeline ({steps.length} stages)
        </span>
        <a href="#workflow" className="text-accent-text hover:underline">
          Inspect full diagram &darr;
        </a>
      </div>
      <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
        {steps.map((step, idx) => {
          const meta = NODE_KIND_META[step.nodeType];
          return (
            <div key={step.id} className="flex shrink-0 items-center gap-2">
              <a
                href="#workflow"
                className="flex min-w-[145px] max-w-[175px] flex-col justify-between rounded-lg border border-edge bg-surface px-3 py-2.5 transition-colors hover:border-accent-border hover:bg-surface-hover"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-mono-code text-[10px] font-semibold text-accent-text">
                    0{step.order}
                  </span>
                  <span className="rounded bg-surface-secondary px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
                    {meta.label}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs font-semibold text-ink">
                  {step.title}
                </p>
              </a>
              {idx < steps.length - 1 && (
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 text-accent-text"
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Interactive visual workflow diagram tailored to the automation's triggers,
 * processing stages, AI operations, conditional branches, outputs, and error handling.
 */
export function AutomationWorkflowDiagram({
  title,
  steps,
}: {
  title: string;
  steps: AutomationWorkflowStep[];
}) {
  const [selectedId, setSelectedId] = useState<string>(steps[0]?.id ?? "");
  const activeStep = steps.find((s) => s.id === selectedId) ?? steps[0];
  if (!activeStep) return null;

  const activeIndex = steps.findIndex((s) => s.id === activeStep.id);
  const nodeMeta = NODE_KIND_META[activeStep.nodeType];

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge tone="terracotta">Automation Workflow Architecture</Badge>
          <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink">
            {title} — Visual Execution Flow
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Click any node below to inspect trigger conditions, input/output contracts, AI
            operations, conditional branches, and error-handling behavior.
          </p>
        </div>
        <span className="font-mono-code rounded-lg border border-edge bg-surface-secondary px-2.5 py-1 text-xs text-ink-muted">
          Stage {activeIndex + 1} / {steps.length}
        </span>
      </div>

      {/* Connected Pipeline Nodes */}
      <div
        role="tablist"
        aria-label={`${title} workflow stages`}
        className="mt-5 flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-center"
      >
        {steps.map((step, idx) => {
          const isSelected = step.id === activeStep.id;
          const meta = NODE_KIND_META[step.nodeType];
          return (
            <div key={step.id} className="flex items-center gap-2">
              <button
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedId(step.id)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors md:w-auto cursor-pointer",
                  isSelected
                    ? "border-accent bg-accent text-on-accent shadow-xs"
                    : "border-edge bg-surface-secondary text-ink hover:border-edge-strong hover:bg-surface-hover",
                )}
              >
                <span
                  className={cn(
                    "font-mono-code inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                    isSelected
                      ? "bg-surface/20 text-on-accent"
                      : "bg-surface text-accent-text",
                  )}
                >
                  {step.order}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">{step.title}</p>
                  <p
                    className={cn(
                      "text-[10px]",
                      isSelected ? "text-on-accent/85" : "text-ink-subtle",
                    )}
                  >
                    {meta.label}
                  </p>
                </div>
              </button>
              {idx < steps.length - 1 && (
                <ArrowRight
                  className="hidden h-4 w-4 shrink-0 text-ink-subtle md:block"
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Detailed Stage Inspector */}
      <div className="mt-6 rounded-xl border border-edge bg-surface-secondary p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-edge pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={nodeMeta.badgeTone}>{nodeMeta.label}</Badge>
              {activeStep.modelRecommendation && (
                <Badge tone="neutral">
                  <Cpu className="h-3 w-3" aria-hidden="true" />
                  {activeStep.modelRecommendation}
                </Badge>
              )}
            </div>
            <h3 className="font-editorial mt-2 text-xl font-semibold text-ink">
              {activeStep.order}. {activeStep.title}
            </h3>
            <p className="mt-1 text-sm text-ink-muted">{activeStep.summary}</p>
          </div>

          {activeStep.marketlyQuery && (
            <Link
              href={`/discover?q=${encodeURIComponent(activeStep.marketlyQuery)}`}
              className="inline-flex items-center gap-1 rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-accent-text hover:border-edge-strong"
            >
              Find tools in Marketly <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>

        {activeStep.triggerConditions && (
          <div className="mt-4 rounded-lg border border-accent-border bg-accent-soft/50 p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-accent-text">
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              Trigger Condition
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink">
              {activeStep.triggerConditions}
            </p>
          </div>
        )}

        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-lg border border-edge bg-surface p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Inbox className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
              Input Data
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              {activeStep.inputData}
            </p>
          </div>

          <div className="rounded-lg border border-edge bg-surface p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Layers className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
              Processing Logic
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              {activeStep.processingStep}
            </p>
          </div>

          <div className="rounded-lg border border-edge bg-surface p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Send className="h-3.5 w-3.5 text-verified" aria-hidden="true" />
              Output Contract
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              {activeStep.outputData}
            </p>
          </div>
        </div>

        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {activeStep.aiOperation && (
            <div className="rounded-lg border border-edge bg-surface p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Sparkles className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                AI Operation
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                {activeStep.aiOperation}
              </p>
            </div>
          )}

          {activeStep.conditionalBranches && activeStep.conditionalBranches.length > 0 && (
            <div className="rounded-lg border border-edge bg-surface p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <GitBranch className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                Conditional Branches
              </p>
              <ul className="mt-1.5 space-y-1 text-xs text-ink-muted">
                {activeStep.conditionalBranches.map((branch) => (
                  <li key={branch} className="flex items-start gap-1.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                    <span>{branch}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div
            className={cn(
              "rounded-lg border border-edge bg-surface p-3.5",
              !activeStep.aiOperation &&
                (!activeStep.conditionalBranches || activeStep.conditionalBranches.length === 0) &&
                "md:col-span-2",
            )}
          >
            <p className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              Error Handling &amp; Guardrail
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              {activeStep.errorHandling}
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-edge pt-3">
          <button
            type="button"
            disabled={activeIndex <= 0}
            onClick={() => setSelectedId(steps[activeIndex - 1]!.id)}
            className="rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink disabled:opacity-40 cursor-pointer"
          >
            &larr; Previous Step
          </button>
          <button
            type="button"
            disabled={activeIndex >= steps.length - 1}
            onClick={() => setSelectedId(steps[activeIndex + 1]!.id)}
            className="inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-on-accent hover:bg-accent-hover disabled:opacity-40 cursor-pointer"
          >
            Next Step &rarr;
          </button>
        </div>
      </div>

      {/* Note icon import guard */}
      <span className="sr-only">
        <AlertTriangle />
      </span>
    </Card>
  );
}
