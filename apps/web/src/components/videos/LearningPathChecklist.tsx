"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, CheckCircle2, Circle, Code2, ExternalLink, PlayCircle, Wrench } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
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
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EDE7D9] pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="terracotta" className="capitalize">
              {path.difficulty}
            </Badge>
            <Badge tone="neutral">{path.estimatedMinutes} min</Badge>
          </div>
          <h2 className="font-editorial mt-3 text-2xl font-semibold text-[#1A1918]">
            {path.title}
          </h2>
          <p className="mt-2 text-sm text-[#5E5A54]">{path.summary}</p>
        </div>
        <div className="text-right">
          <span className="font-mono-code text-2xl font-semibold text-[#C2593F]">
            {percent}%
          </span>
          <p className="text-xs text-[#767067]">
            {completed.length}/{path.steps.length} steps
          </p>
        </div>
      </div>

      {path.prerequisites.length > 0 && (
        <p className="mt-3 text-xs text-[#5E5A54]">
          <strong>Prerequisites:</strong> {path.prerequisites.join(" · ")}
        </p>
      )}

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EDE7D9]">
        <div className="h-full bg-[#C2593F] transition-all" style={{ width: `${percent}%` }} />
      </div>

      <ol className="mt-5 space-y-3">
        {path.steps.map((step) => {
          const done = completed.includes(step.stepKey);
          const Icon = FORMAT_ICON[step.stepFormat] ?? BookOpen;
          return (
            <li
              key={step.stepKey}
              className="flex items-start justify-between gap-3 rounded-lg border border-[#E5DEC9] bg-[#FAF8F4] p-3.5"
            >
              <button
                type="button"
                onClick={() => toggleStep(step.stepKey)}
                className="flex flex-1 items-start gap-3 text-left cursor-pointer"
              >
                {done ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2F6F4E]" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#8A8378]" />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5 text-[#C2593F]" />
                    <span className="text-sm font-medium text-[#1A1918]">{step.title}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#5E5A54]">{step.instructions}</p>
                </div>
              </button>

              <div className="shrink-0 text-xs">
                {step.videoSlug && (
                  <Link href={`/videos/${step.videoSlug}`} className="font-medium text-[#C2593F] hover:underline">
                    Watch &rarr;
                  </Link>
                )}
                {step.tutorialSlug && (
                  <Link href={`/learn/${step.tutorialSlug}`} className="font-medium text-[#C2593F] hover:underline">
                    Tutorial &rarr;
                  </Link>
                )}
                {step.toolSlug && (
                  <Link href={`/discover/${step.toolSlug}`} className="font-medium text-[#C2593F] hover:underline">
                    Configure &rarr;
                  </Link>
                )}
                {step.externalDocUrl && (
                  <a
                    href={step.externalDocUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-[#C2593F] hover:underline"
                  >
                    Docs <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {path.projectRecommendation && (
        <div className="mt-5 rounded-lg border border-[#C5E0CF] bg-[#EAF4EE] p-3.5 text-xs text-[#265B3F]">
          <strong>Capstone Project:</strong> {path.projectRecommendation}
        </div>
      )}

      {statusMsg && (
        <p className="mt-3 text-xs text-[#5E5A54]">
          {statusMsg}{" "}
          {!isAuthenticated && (
            <Link href="/auth/signin" className="text-[#C2593F] underline">
              Sign in
            </Link>
          )}
        </p>
      )}
    </Card>
  );
}
