"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Cpu, Layers, ShieldAlert, Wrench } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";

export interface WorkflowStage {
  id: string;
  title: string;
  role: string;
  modelRecommendation: string;
  toolsAndSkills: string[];
  promptFocus: string;
  qualityGate: string;
}

export function WorkflowVisualizer({
  title = "Interactive Production Workflow",
  subtitle = "Select any stage to inspect the Claude model role, Skills/MCP tools, prompt pattern, and verification gate.",
  stages,
}: {
  title?: string;
  subtitle?: string;
  stages: WorkflowStage[];
}) {
  const [selectedId, setSelectedId] = useState<string>(stages[0]?.id ?? "");
  const activeStage = stages.find((s) => s.id === selectedId) ?? stages[0];

  if (!activeStage) return null;

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge tone="terracotta">Interactive Stage Explorer</Badge>
          <h3 className="font-editorial mt-2 text-2xl font-semibold text-ink">{title}</h3>
          <p className="mt-1 text-xs text-ink-muted">{subtitle}</p>
        </div>
        <span className="rounded-md border border-edge bg-elevated px-2.5 py-1 text-[11px] font-medium text-ink-subtle">
          Conceptual Reference Workflow · Click stages to inspect
        </span>
      </div>

      {/* Interactive Flow Strip */}
      <div
        role="tablist"
        aria-label={title}
        className="mt-6 flex flex-wrap items-center gap-2"
      >
        {stages.map((stage, idx) => {
          const isSelected = stage.id === activeStage.id;
          return (
            <div key={stage.id} className="flex items-center gap-2">
              <button
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedId(stage.id)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? "border-accent bg-accent text-on-accent"
                    : "border-edge bg-elevated text-ink hover:border-accent-brand/60"
                }`}
              >
                <span
                  className={`font-mono-code inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold ${
                    isSelected ? "bg-surface/20 text-on-accent" : "bg-surface text-accent-text"
                  }`}
                >
                  {idx + 1}
                </span>
                <span>{stage.title}</span>
              </button>
              {idx < stages.length - 1 && (
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
              )}
            </div>
          );
        })}
      </div>

      {/* Selected Stage Deep Inspection */}
      <div className="mt-6 rounded-xl border border-edge bg-elevated p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-edge pb-3">
          <div>
            <span className="font-mono-code text-[11px] uppercase tracking-wider text-accent-text">
              Stage Details
            </span>
            <h4 className="font-editorial text-xl font-semibold text-ink">
              {activeStage.title}
            </h4>
          </div>
          <Badge tone="verified">
            <Cpu className="h-3 w-3" aria-hidden="true" />
            {activeStage.modelRecommendation}
          </Badge>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-ink-muted">{activeStage.role}</p>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-edge bg-surface p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Wrench className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
              Skills, Plugins &amp; Tools
            </div>
            <ul className="mt-2 space-y-1 text-xs text-ink-muted">
              {activeStage.toolsAndSkills.map((t) => (
                <li key={t} className="font-mono-code">
                  • {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-edge bg-surface p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Layers className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
              Prompt &amp; Context Focus
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {activeStage.promptFocus}
            </p>
          </div>

          <div className="rounded-lg border border-edge bg-surface p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <ShieldAlert className="h-3.5 w-3.5 text-verified" aria-hidden="true" />
              Human / Deterministic Gate
            </div>
            <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-ink-muted">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-verified" aria-hidden="true" />
              <span>{activeStage.qualityGate}</span>
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
