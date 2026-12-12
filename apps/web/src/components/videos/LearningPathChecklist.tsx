"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, CheckCircle2, Circle, Code2, ExternalLink, PlayCircle, Wrench } from "lucide-react";
import { AlertBanner, Badge, Card, ProgressBar } from "@/components/ui/primitives";
import type { CatalogVideoLearningPath } from "@/lib/videos";

const FORMAT_ICON = {
  video: PlayCircle,
  documentation: BookOpen,
  tutorial: BookOpen,
  tool_setup: Wrench,
  project: Code2,
  assessment: CheckCircle2,
};

export function LearningPathChecklist({
  path,
  initialCompletedKeys,
  isAuthenticated,
}: {
  path: CatalogVideoLearningPath;
  initialCompletedKeys: string[];
  isAuthenticated: boolean;
}) {
  const [completed, setCompleted] = useState<string[]>(initialCompletedKeys);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const percent =
    path.steps.length > 0 ? Math.round((completed.length / path.steps.length) * 100) : 0;

  async function toggleStep(stepKey: string) {
    if (!isAuthenticated) {
      setStatusMsg("Sign in to persist your learning path progress.");
      return;
    }
    const next = completed.includes(stepKey)
      ? completed.filter((k) => k !== stepKey)
      : [...completed, stepKey];
    setCompleted(next);
    const nextPct =
      path.steps.length > 0 ? Math.round((next.length / path.steps.length) * 100) : 100;

    const res = await fetch("/api/videos/learning-path-progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        learningPathId: path.id,
        completedStepKeys: next,
        progressPercent: nextPct,
      }),
    });
    setStatusMsg(res.ok ? `Progress saved (${nextPct}%).` : "Failed to persist progress.");
  }

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-edge pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="terracotta" className="capitalize">
              {path.difficulty}
            </Badge>
            <Badge tone="neutral">{path.estimatedMinutes} min</Badge>
          </div>
          <h2 className="font-editorial mt-3 text-2xl font-semibold text-ink">
            {path.title}
          </h2>
          <p className="mt-2 text-sm text-ink-muted">{path.summary}</p>
        </div>
        <div className="text-right">
          <span className="font-mono-code text-2xl font-semibold text-accent-text">
            {percent}%
          </span>
          <p className="text-xs text-ink-subtle">
            {completed.length}/{path.steps.length} steps
          </p>
        </div>
      </div>

      {path.prerequisites.length > 0 && (
        <p className="mt-3 text-xs text-ink-muted">
          <strong>Prerequisites:</strong> {path.prerequisites.join(" · ")}
        </p>
      )}

      <div className="mt-3">
        <ProgressBar value={percent} />
      </div>

      <ol className="mt-5 space-y-3">
        {path.steps.map((step) => {
          const done = completed.includes(step.stepKey);
          const Icon = FORMAT_ICON[step.stepFormat] ?? BookOpen;
          return (
            <li
              key={step.stepKey}
              className="flex items-start justify-between gap-3 rounded-lg border border-edge bg-elevated p-3.5"
            >
              <button
                type="button"
                onClick={() => toggleStep(step.stepKey)}
                aria-pressed={done}
                className="flex flex-1 items-start gap-3 text-left cursor-pointer"
              >
                {done ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" aria-hidden="true" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                    <span className="text-sm font-medium text-ink">{step.title}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">{step.instructions}</p>
                </div>
              </button>

              <div className="shrink-0 text-xs">
                {step.videoSlug && (
                  <Link href={`/videos/${step.videoSlug}`} className="font-medium text-accent-text hover:underline">
                    Watch &rarr;
                  </Link>
                )}
                {step.tutorialSlug && (
                  <Link href={`/learn/${step.tutorialSlug}`} className="font-medium text-accent-text hover:underline">
                    Tutorial &rarr;
                  </Link>
                )}
                {step.toolSlug && (
                  <Link href={`/discover/${step.toolSlug}`} className="font-medium text-accent-text hover:underline">
                    Configure &rarr;
                  </Link>
                )}
                {step.externalDocUrl && (
                  <a
                    href={step.externalDocUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-accent-text hover:underline"
                  >
                    Docs <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {path.projectRecommendation && (
        <AlertBanner tone="verified" className="mt-5">
          <strong>Capstone Project:</strong> {path.projectRecommendation}
        </AlertBanner>
      )}

      {statusMsg && (
        <p className="mt-3 text-xs text-ink-muted">
          {statusMsg}{" "}
          {!isAuthenticated && (
            <Link href="/auth/signin" className="text-accent-text underline">
              Sign in
            </Link>
          )}
        </p>
      )}
    </Card>
  );
}
