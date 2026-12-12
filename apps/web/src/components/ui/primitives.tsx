import Link from "next/link";
import * as React from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  variant?: "default" | "elevated" | "interactive";
}) {
  const styles = {
    default: "border-edge bg-surface shadow-[var(--shadow-card)]",
    elevated: "border-edge bg-elevated shadow-[var(--shadow-elevated)]",
    interactive:
      "border-edge bg-surface shadow-[var(--shadow-card)] transition-colors hover:border-accent-brand/60",
  };
  return (
    <div
      className={cn("rounded-xl border text-ink", styles[variant], className)}
      {...props}
    />
  );
}

export function Badge({
  className,
  tone = "neutral",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: "neutral" | "terracotta" | "verified" | "warning" | "danger";
}) {
  const tones = {
    neutral: "bg-muted text-ink-muted border-edge",
    terracotta: "bg-accent-soft text-accent-text border-accent-border",
    verified: "bg-verified-soft text-verified border-verified-border",
    warning: "bg-warning-soft text-warning border-warning-border",
    danger: "bg-danger-soft text-danger border-danger-border",
  };
  return (
    <span
      className={cn(
        "inline-flex max-w-full flex-wrap items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-lg border border-edge-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25",
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "min-h-24 w-full rounded-lg border border-edge-strong bg-surface p-3 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25",
        className,
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-10 rounded-lg border border-edge-strong bg-surface px-3 text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25",
        className,
      )}
      {...props}
    />
  );
}

export function AlertBanner({
  className,
  tone = "warning",
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  tone?: "info" | "warning" | "danger" | "verified";
}) {
  const tones = {
    info: "border-edge bg-elevated text-ink-muted",
    warning: "border-warning-border bg-warning-soft text-warning",
    danger: "border-danger-border bg-danger-soft text-danger",
    verified: "border-verified-border bg-verified-soft text-verified",
  };
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("break-words rounded-lg border px-4 py-3 text-xs leading-relaxed", tones[tone], className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function Breadcrumbs({
  items,
}: {
  items: Array<{ label: string; href?: string }>;
}) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
            {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />}
            {item.href && !isLast ? (
              <Link href={item.href} className="font-medium text-accent-text hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current={isLast ? "page" : undefined} className="font-medium text-ink">
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function ProgressBar({
  value,
  label,
}: {
  value: number;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      {label && (
        <div className="mb-1.5 flex items-center justify-between text-xs text-ink-muted">
          <span>{label}</span>
          <span className="font-mono-code font-medium text-ink">{clamped}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "Progress"}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-300"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="p-10 text-center">
      {icon && (
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent-text">
          {icon}
        </div>
      )}
      <h2 className="font-editorial text-2xl font-semibold text-ink">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </Card>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-lg bg-surface-secondary", className)}
    />
  );
}

export const LoadingSkeleton = Skeleton;
