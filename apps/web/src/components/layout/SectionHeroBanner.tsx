import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { SectionNav } from "@/components/layout/SectionNav";
import { Badge, Breadcrumbs } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export interface HeroBreadcrumbItem {
  label: string;
  href?: string;
}

export interface HeroBackLink {
  label: string;
  href: string;
}

export interface SectionHeroBannerProps {
  breadcrumbs?: HeroBreadcrumbItem[];
  backLink?: HeroBackLink;
  badge: ReactNode;
  extraBadges?: ReactNode;
  title: string;
  description?: string;
  actions?: ReactNode;
  belowActions?: ReactNode;
  sectionNav?: "learn" | "marketly" | "build" | "community";
  sectionNavActiveHref?: string;
  background?: ReactNode;
  centered?: boolean;
  className?: string;
}

/**
 * Reusable editorial section banner modeled on the YouTube Learning Hub hero card.
 * Keeps top-level breadcrumbs, optional parent back navigation, hero typography,
 * contextual CTAs, and section tabs consistent across Learn and Marketly routes.
 */
export function SectionHeroBanner({
  breadcrumbs,
  backLink,
  badge,
  extraBadges,
  title,
  description,
  actions,
  belowActions,
  sectionNav,
  sectionNavActiveHref,
  background,
  centered = false,
  className,
}: SectionHeroBannerProps) {
  return (
    <div>
      {(breadcrumbs || backLink) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="min-w-0 [&>nav]:mb-0">
            {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
          </div>
          {backLink && (
            <Link
              href={backLink.href}
              aria-label={backLink.label}
              className="inline-flex items-center gap-1.5 rounded-lg border border-edge bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-edge-strong hover:bg-surface-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-accent-text" aria-hidden="true" />
              <span>{backLink.label}</span>
            </Link>
          )}
        </div>
      )}

      <section
        className={cn(
          "relative overflow-hidden rounded-2xl border border-edge bg-surface p-6 shadow-[var(--shadow-card)] sm:p-10",
          className,
        )}
      >
        {background}

        <div className={cn("relative z-10 min-w-0", centered && "mx-auto max-w-4xl text-center")}>
          <div
            className={cn(
              "flex flex-wrap items-center gap-2",
              centered && "justify-center",
            )}
          >
            <Badge tone="terracotta">{badge}</Badge>
            {extraBadges}
          </div>

          <h1
            className={cn(
              "font-editorial mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-5xl",
              centered && "mx-auto",
            )}
          >
            {title}
          </h1>

          {description && (
            <p
              className={cn(
                "mt-3 max-w-3xl text-sm leading-relaxed text-ink-muted sm:text-base",
                centered && "mx-auto",
              )}
            >
              {description}
            </p>
          )}

          {actions && (
            <div
              className={cn(
                "mt-6 flex flex-wrap items-center gap-3",
                centered && "justify-center",
              )}
            >
              {actions}
            </div>
          )}

          {belowActions && <div className="mt-5">{belowActions}</div>}

          {sectionNav && (
            <SectionNav
              section={sectionNav}
              activeHrefOverride={sectionNavActiveHref}
              className={cn("mt-6 border-t border-edge/70 pt-4", centered && "justify-center")}
            />
          )}
        </div>
      </section>
    </div>
  );
}
