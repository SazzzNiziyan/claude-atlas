"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, CheckCircle2, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, ProgressBar } from "@/components/ui/primitives";

export function TutorialProgressTracker({
  tutorialMetadataId,
  steps,
  initialCompletedSteps,
  initialBookmarked,
  isAuthenticated,
}: {
  tutorialMetadataId: string;
  steps: Array<{ stepKey: string; heading: string; instructions?: string }>;
  initialCompletedSteps: string[];
  initialBookmarked: boolean;
  isAuthenticated: boolean;
}) {
  const [completed, setCompleted] = useState<string[]>(initialCompletedSteps);
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [feedback, setFeedback] = useState<string | null>(null);

  const percent =
    steps.length > 0 ? Math.round((completed.length / steps.length) * 100) : 0;

  async function toggleStep(stepKey: string) {
    if (!isAuthenticated) {
      setFeedback("Sign in to track personal learning progress.");
      return;
    }
    const next = completed.includes(stepKey)
      ? completed.filter((k) => k !== stepKey)
      : [...completed, stepKey];
    setCompleted(next);
    const nextPercent =
      steps.length > 0 ? Math.round((next.length / steps.length) * 100) : 100;

    const res = await fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tutorialMetadataId,
        completedSteps: next,
        progressPercent: nextPercent,
      }),
    });
    if (!res.ok) {
      setFeedback("Could not persist progress to database.");
    } else {
      setFeedback(`Saved progress (${nextPercent}%).`);
    }
  }

  async function toggleBookmark() {
    if (!isAuthenticated) {
      setFeedback("Sign in to bookmark tutorials.");
      return;
    }
    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType: "tutorial", tutorialMetadataId }),
    });
    if (res.ok) {
      const data = await res.json();
      setBookmarked(Boolean(data.bookmarked));
    }
  }

  return (
    <Card className="p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-editorial text-lg font-semibold text-ink">
            Project Checklist &amp; Progress
          </h3>
          <p className="text-xs text-ink-muted">
            {completed.length} of {steps.length} steps completed
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant={bookmarked ? "primary" : "outline"}
          onClick={toggleBookmark}
        >
          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
          {bookmarked ? "Saved" : "Save"}
        </Button>
      </div>

      <ProgressBar value={percent} label="Completion progress" />

      <ul className="mt-5 space-y-3">
        {steps.map((step) => {
          const done = completed.includes(step.stepKey);
          return (
            <li key={step.stepKey} id={`milestone-${step.stepKey}`}>
              <button
                type="button"
                onClick={() => toggleStep(step.stepKey)}
                aria-pressed={done}
                className="flex w-full items-start gap-3 rounded-lg border border-edge bg-elevated p-3.5 text-left transition-colors hover:border-accent-brand/60 cursor-pointer"
              >
                {done ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" aria-hidden="true" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                )}
                <div>
                  <span className="block text-sm font-medium text-ink">
                    {step.heading}
                  </span>
                  {step.instructions && (
                    <span className="mt-1 block text-xs leading-relaxed text-ink-muted">
                      {step.instructions}
                    </span>
                  )}
                </div>
              </button>
            </li>
          );
        })}
      </ul>

      {feedback && (
        <p className="mt-3 text-xs text-ink-muted">
          {feedback}{" "}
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
