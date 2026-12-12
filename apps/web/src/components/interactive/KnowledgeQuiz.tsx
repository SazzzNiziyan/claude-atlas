"use client";

import { useState } from "react";
import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/primitives";

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export function KnowledgeQuiz({
  title = "Knowledge Check",
  questions,
}: {
  title?: string;
  questions: QuizQuestion[];
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const answeredCount = Object.keys(answers).length;
  const correctCount = questions.filter((q) => answers[q.id] === q.correctIndex).length;

  function reset() {
    setAnswers({});
    setSubmitted(false);
  }

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-edge pb-4">
        <div>
          <Badge tone="terracotta">
            <HelpCircle className="h-3 w-3" aria-hidden="true" />
            Interactive Self-Assessment
          </Badge>
          <h3 className="font-editorial mt-2 text-2xl font-semibold text-ink">{title}</h3>
        </div>
        {submitted && (
          <Badge tone={correctCount === questions.length ? "verified" : "warning"}>
            Score: {correctCount} / {questions.length}
          </Badge>
        )}
      </div>

      <div className="mt-5 space-y-6">
        {questions.map((q, qIdx) => {
          const picked = answers[q.id];
          const isCorrect = picked === q.correctIndex;
          return (
            <fieldset key={q.id} className="space-y-2.5">
              <legend className="text-sm font-semibold text-ink">
                {qIdx + 1}. {q.prompt}
              </legend>
              <div className="grid gap-2">
                {q.options.map((opt, optIdx) => {
                  const chosen = picked === optIdx;
                  const showCorrectHighlight = submitted && optIdx === q.correctIndex;
                  const showWrongHighlight = submitted && chosen && optIdx !== q.correctIndex;
                  return (
                    <label
                      key={opt}
                      className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs transition-colors cursor-pointer ${
                        showCorrectHighlight
                          ? "border-verified bg-verified-soft text-ink"
                          : showWrongHighlight
                            ? "border-accent-border bg-accent-soft text-ink"
                            : chosen
                              ? "border-accent bg-elevated font-medium text-ink"
                              : "border-edge bg-surface text-ink-muted hover:bg-elevated"
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        value={optIdx}
                        checked={chosen}
                        disabled={submitted}
                        onChange={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                        }
                        className="mt-0.5 accent-[var(--accent-solid)]"
                      />
                      <span className="flex-1 leading-relaxed">{opt}</span>
                    </label>
                  );
                })}
              </div>
              {submitted && (
                <p
                  className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                    isCorrect
                      ? "border-verified/40 bg-verified-soft text-ink"
                      : "border-edge bg-elevated text-ink-muted"
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-verified" aria-hidden="true" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
                  )}
                  <span>{q.explanation}</span>
                </p>
              )}
            </fieldset>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {!submitted ? (
          <Button
            type="button"
            disabled={answeredCount < questions.length}
            onClick={() => setSubmitted(true)}
          >
            Check Answers ({answeredCount}/{questions.length})
          </Button>
        ) : (
          <Button type="button" variant="outline" onClick={reset}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry Quiz
          </Button>
        )}
      </div>
    </Card>
  );
}
