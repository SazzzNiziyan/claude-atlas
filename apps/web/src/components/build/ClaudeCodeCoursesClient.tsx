"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  GraduationCap,
} from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import type { ClaudeCodeCourse } from "@/lib/build-disciplines";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "atlas-cc-lessons-v1";

export function ClaudeCodeCoursesClient({ courses }: { courses: ClaudeCodeCourse[] }) {
  const [openCourseId, setOpenCourseId] = useState<string>(courses[0]?.id ?? "");
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCompletedLessons(parsed.filter((x) => typeof x === "string"));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function toggleLesson(lessonKey: string) {
    setCompletedLessons((prev) => {
      const next = prev.includes(lessonKey)
        ? prev.filter((k) => k !== lessonKey)
        : [...prev, lessonKey];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  async function copyCommand(cmd: string) {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      setTimeout(() => setCopiedCmd(null), 1600);
    } catch {
      // ignore clipboard restrictions
    }
  }

  return (
    <div className="space-y-4">
      {courses.map((course) => {
        const isOpen = openCourseId === course.id;
        const doneCount = course.lessons.filter((_, i) =>
          completedLessons.includes(`${course.id}:${i}`),
        ).length;

        return (
          <Card key={course.id} className="overflow-hidden p-0">
            <button
              type="button"
              onClick={() => setOpenCourseId(isOpen ? "" : course.id)}
              aria-expanded={isOpen}
              className="flex w-full items-start justify-between gap-4 p-5 text-left transition hover:bg-surface-muted/40 sm:p-6"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    tone={
                      course.level === "beginner"
                        ? "verified"
                        : course.level === "intermediate"
                          ? "terracotta"
                          : "neutral"
                    }
                  >
                    {course.level}
                  </Badge>
                  <span className="font-mono-code text-[11px] text-ink-muted">
                    {doneCount}/{course.lessons.length} lessons completed
                  </span>
                </div>
                <h3 className="font-editorial mt-2 text-xl font-semibold text-ink">
                  {course.title}
                </h3>
                <p className="mt-1 text-sm text-ink-muted">{course.summary}</p>
              </div>
              <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-edge bg-surface text-ink-muted">
                {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </span>
            </button>

            {isOpen && (
              <div className="border-t border-edge bg-surface-muted/20 p-5 sm:p-6">
                <div className="grid gap-3 md:grid-cols-2">
                  {course.lessons.map((lesson, idx) => {
                    const key = `${course.id}:${idx}`;
                    const done = completedLessons.includes(key);
                    return (
                      <div
                        key={key}
                        className={cn(
                          "rounded-xl border p-4 transition",
                          done
                            ? "border-terracotta/40 bg-terracotta-soft/15"
                            : "border-edge bg-surface",
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => toggleLesson(key)}
                            className="flex items-start gap-2.5 text-left"
                          >
                            <span
                              className={cn(
                                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition",
                                done
                                  ? "border-terracotta bg-terracotta text-white"
                                  : "border-edge bg-surface-muted text-transparent",
                              )}
                            >
                              <Check className="h-3 w-3" />
                            </span>
                            <span className="text-sm font-semibold text-ink">{lesson.title}</span>
                          </button>
                        </div>
                        <p className="mt-2 pl-7 text-xs leading-relaxed text-ink-muted">
                          {lesson.detail}
                        </p>
                        {lesson.commandOrTip && (
                          <div className="mt-3 pl-7">
                            <div className="flex items-center justify-between gap-2 rounded-lg border border-edge bg-surface-muted px-3 py-1.5">
                              <code className="overflow-x-auto text-[11px] text-ink">
                                {lesson.commandOrTip}
                              </code>
                              <button
                                type="button"
                                onClick={() => copyCommand(lesson.commandOrTip!)}
                                className="shrink-0 text-ink-muted hover:text-terracotta"
                                aria-label="Copy command"
                              >
                                {copiedCmd === lesson.commandOrTip ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-terracotta" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-edge pt-4">
                  <span className="flex items-center gap-1.5 text-xs text-ink-muted">
                    <GraduationCap className="h-4 w-4 text-terracotta" />
                    Click any lesson title to mark it complete in your browser.
                  </span>
                  <Link
                    href={course.relatedPathHref}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta hover:underline"
                  >
                    Continue related path <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
