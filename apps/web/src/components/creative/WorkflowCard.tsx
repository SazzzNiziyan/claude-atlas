import Link from "next/link";
import { ArrowRight, Clock, Layers } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";

export function WorkflowCard({
  href,
  level,
  title,
  summary,
  deliverable,
  stepCount,
  estimatedMinutes,
}: {
  href: string;
  level: "beginner" | "intermediate" | "advanced";
  title: string;
  summary: string;
  deliverable: string;
  stepCount: number;
  estimatedMinutes: number;
}) {
  return (
    <Link
      href={href}
      className="group block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta"
    >
      <Card
        variant="interactive"
        className="flex h-full min-w-0 flex-col justify-between p-5 transition-colors group-hover:border-terracotta"
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge
              tone={
                level === "beginner"
                  ? "verified"
                  : level === "intermediate"
                    ? "terracotta"
                    : "neutral"
              }
              className="capitalize"
            >
              {level}
            </Badge>
            <div className="flex items-center gap-2.5 text-[11px] text-ink-subtle">
              <span className="inline-flex items-center gap-1">
                <Layers className="h-3 w-3" aria-hidden="true" />
                {stepCount} steps
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" aria-hidden="true" />
                ~{estimatedMinutes}m
              </span>
            </div>
          </div>

          <h3 className="font-editorial mt-3 text-lg font-semibold text-ink transition-colors group-hover:text-accent-text">
            {title}
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-ink-muted">{summary}</p>
        </div>

        <div className="mt-4 space-y-3 border-t border-edge pt-3">
          <p className="text-[11px] text-ink">
            <strong>Deliverable:</strong> {deliverable}
          </p>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text">
            Open interactive workflow
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </Card>
    </Link>
  );
}
