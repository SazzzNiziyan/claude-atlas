import { LoadingSkeleton } from "@/components/ui/primitives";
import type { ReactNode } from "react";

export function ResourceCardSkeleton() {
  return (
    <div className="rounded-xl border border-edge bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <LoadingSkeleton className="h-9 w-9 rounded-lg" />
          <div className="space-y-1.5">
            <LoadingSkeleton className="h-4 w-32" />
            <LoadingSkeleton className="h-3 w-20" />
          </div>
        </div>
        <LoadingSkeleton className="h-5 w-14 rounded-full" />
      </div>
      <div className="mt-3 space-y-1.5">
        <LoadingSkeleton className="h-3.5 w-full" />
        <LoadingSkeleton className="h-3.5 w-4/5" />
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-edge pt-3">
        <LoadingSkeleton className="h-3 w-20" />
        <LoadingSkeleton className="h-3 w-14" />
      </div>
    </div>
  );
}

export function ResourceRowSkeleton() {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-edge bg-surface p-4">
      <div className="flex items-center gap-3">
        <LoadingSkeleton className="h-9 w-9 rounded-lg" />
        <div className="space-y-1.5">
          <LoadingSkeleton className="h-4 w-40" />
          <LoadingSkeleton className="h-3 w-64" />
        </div>
      </div>
      <LoadingSkeleton className="h-6 w-20 rounded-md" />
    </div>
  );
}

export function CourseCardSkeleton() {
  return (
    <div className="rounded-xl border border-edge bg-surface p-5">
      <div className="flex items-center justify-between">
        <LoadingSkeleton className="h-5 w-20 rounded-full" />
        <LoadingSkeleton className="h-3 w-16" />
      </div>
      <LoadingSkeleton className="mt-3 h-5 w-3/4" />
      <LoadingSkeleton className="mt-2 h-3.5 w-full" />
      <LoadingSkeleton className="mt-1.5 h-3.5 w-2/3" />
      <LoadingSkeleton className="mt-4 h-4 w-28" />
    </div>
  );
}

export function VideoCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-edge bg-surface">
      <LoadingSkeleton className="aspect-video w-full rounded-none" />
      <div className="p-4">
        <div className="flex items-center justify-between gap-2">
          <LoadingSkeleton className="h-4 w-20 rounded-full" />
          <LoadingSkeleton className="h-3 w-12" />
        </div>
        <LoadingSkeleton className="mt-2.5 h-4 w-5/6" />
        <LoadingSkeleton className="mt-1.5 h-3 w-1/2" />
      </div>
    </div>
  );
}

export function ArticleCardSkeleton() {
  return (
    <div className="rounded-xl border border-edge bg-surface p-5">
      <div className="flex items-center gap-2">
        <LoadingSkeleton className="h-5 w-24 rounded-full" />
        <LoadingSkeleton className="h-3 w-20" />
      </div>
      <LoadingSkeleton className="mt-3 h-6 w-4/5" />
      <LoadingSkeleton className="mt-2 h-3.5 w-full" />
      <LoadingSkeleton className="mt-1.5 h-3.5 w-3/4" />
      <div className="mt-4 flex items-center justify-between border-t border-edge pt-3">
        <LoadingSkeleton className="h-3 w-24" />
        <LoadingSkeleton className="h-3 w-16" />
      </div>
    </div>
  );
}

export function BlogArticleDetailSkeleton() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <LoadingSkeleton className="h-4 w-48" />
      <div className="mt-5 space-y-3 border-b border-edge pb-8">
        <LoadingSkeleton className="h-5 w-28 rounded-full" />
        <LoadingSkeleton className="h-10 w-5/6" />
        <LoadingSkeleton className="h-4 w-2/3" />
      </div>
      <div className="mt-8 space-y-4">
        <LoadingSkeleton className="h-4 w-full" />
        <LoadingSkeleton className="h-4 w-11/12" />
        <LoadingSkeleton className="h-4 w-4/5" />
        <LoadingSkeleton className="h-44 w-full rounded-xl" />
        <LoadingSkeleton className="h-4 w-full" />
        <LoadingSkeleton className="h-4 w-3/4" />
      </div>
    </div>
  );
}

export function SearchResultSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <ResourceRowSkeleton key={i} />
      ))}
    </div>
  );
}

export function CommunityPostSkeleton() {
  return (
    <div className="rounded-xl border border-edge bg-surface p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <LoadingSkeleton className="h-8 w-8 rounded-full" />
          <div className="space-y-1">
            <LoadingSkeleton className="h-3.5 w-28" />
            <LoadingSkeleton className="h-3 w-20" />
          </div>
        </div>
        <LoadingSkeleton className="h-5 w-16 rounded-full" />
      </div>
      <LoadingSkeleton className="mt-3 h-3.5 w-full" />
      <LoadingSkeleton className="mt-1.5 h-3.5 w-5/6" />
      <LoadingSkeleton className="mt-4 h-3 w-36" />
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="rounded-xl border border-edge bg-surface p-6">
      <div className="flex items-center gap-4">
        <LoadingSkeleton className="h-14 w-14 rounded-full" />
        <div className="space-y-2">
          <LoadingSkeleton className="h-5 w-40" />
          <LoadingSkeleton className="h-3.5 w-56" />
        </div>
      </div>
    </div>
  );
}

export function WorkflowGraphSkeleton() {
  return (
    <div className="rounded-xl border border-edge bg-surface p-6">
      <LoadingSkeleton className="h-5 w-48" />
      <LoadingSkeleton className="mt-2 h-3.5 w-80" />
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <LoadingSkeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export function GridPageSkeleton({
  variant = "resource",
  cards = 6,
}: {
  variant?: "resource" | "video" | "article" | "course" | "community";
  cards?: number;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <LoadingSkeleton className="h-4 w-36" />
      <div className="mt-4 space-y-3 border-b border-edge pb-7">
        <LoadingSkeleton className="h-5 w-32 rounded-full" />
        <LoadingSkeleton className="h-10 w-2/3" />
        <LoadingSkeleton className="h-4 w-1/2" />
      </div>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }).map((_, i) => {
          if (variant === "video") return <VideoCardSkeleton key={i} />;
          if (variant === "article") return <ArticleCardSkeleton key={i} />;
          if (variant === "course") return <CourseCardSkeleton key={i} />;
          if (variant === "community") return <CommunityPostSkeleton key={i} />;
          return <ResourceCardSkeleton key={i} />;
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page-level skeletons for the Home (/) and Marketly (/marketly) routes */
/* ------------------------------------------------------------------ */

function SectionHeadingSkeleton({ size = "lg" }: { size?: "lg" | "md" }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="space-y-2">
        <LoadingSkeleton className={size === "lg" ? "h-9 w-64" : "h-8 w-52"} />
        <LoadingSkeleton className="h-3.5 w-72 max-w-full" />
      </div>
      <LoadingSkeleton className="h-4 w-28" />
    </div>
  );
}

function FeatureCardSkeleton({ tall = false }: { tall?: boolean }) {
  return (
    <div className={`rounded-xl border border-edge bg-surface ${tall ? "p-6" : "p-5"}`}>
      <LoadingSkeleton className="h-10 w-10 rounded-lg" />
      <LoadingSkeleton className="mt-4 h-6 w-3/5" />
      <LoadingSkeleton className="mt-3 h-3.5 w-full" />
      <LoadingSkeleton className="mt-1.5 h-3.5 w-4/5" />
      {tall && <LoadingSkeleton className="mt-1.5 h-3.5 w-2/3" />}
    </div>
  );
}

function SkeletonGrid({
  count,
  className,
  render,
}: {
  count: number;
  className: string;
  render: (i: number) => ReactNode;
}) {
  return <div className={className}>{Array.from({ length: count }).map((_, i) => render(i))}</div>;
}

export function HomePageSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
    >
      <span className="sr-only">Loading Claude Atlas…</span>

      {/* 1. Hero: eyebrow, heading, intro, search, topics, CTAs + preview card */}
      <section className="relative overflow-hidden rounded-2xl border border-edge bg-surface p-6 shadow-(--shadow-card) sm:p-10 lg:p-12">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <LoadingSkeleton className="h-3.5 w-80 max-w-full" />
            <LoadingSkeleton className="mt-4 h-10 w-full sm:h-12 lg:h-15" />
            <LoadingSkeleton className="mt-2 h-10 w-2/3 sm:h-12 lg:hidden" />
            <div className="mt-5 space-y-2">
              <LoadingSkeleton className="h-4 w-full max-w-2xl" />
              <LoadingSkeleton className="h-4 w-11/12 max-w-2xl" />
              <LoadingSkeleton className="h-4 w-2/3 max-w-2xl" />
            </div>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <LoadingSkeleton className="h-11 flex-1" />
              <LoadingSkeleton className="h-11 w-full sm:w-36" />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <LoadingSkeleton className="h-3 w-24" />
              {["w-20", "w-24", "w-16", "w-28", "w-20"].map((w, i) => (
                <LoadingSkeleton key={i} className={`h-6.5 ${w} rounded-full`} />
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <LoadingSkeleton className="h-10 w-48" />
              <LoadingSkeleton className="h-10 w-44" />
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="space-y-3 rounded-xl border border-edge bg-elevated p-5">
              <LoadingSkeleton className="h-3 w-40" />
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-start gap-3 rounded-lg border border-edge bg-surface p-3.5">
                  <LoadingSkeleton className="h-8 w-8 shrink-0 rounded-md" />
                  <div className="flex-1 space-y-1.5">
                    <LoadingSkeleton className="h-4.5 w-1/2" />
                    <LoadingSkeleton className="h-3 w-full" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Ecosystem pillars */}
      <section className="mt-16">
        <SectionHeadingSkeleton />
        <SkeletonGrid
          count={6}
          className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          render={(i) => <FeatureCardSkeleton key={i} tall />}
        />
      </section>

      {/* 3. Featured tools */}
      <section className="mt-16">
        <SectionHeadingSkeleton />
        <SkeletonGrid
          count={3}
          className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3"
          render={(i) => <ResourceCardSkeleton key={i} />}
        />
      </section>

      {/* 4. Claude products */}
      <section className="mt-16">
        <SectionHeadingSkeleton />
        <SkeletonGrid
          count={6}
          className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          render={(i) => <FeatureCardSkeleton key={i} />}
        />
      </section>

      {/* 5. Tutorials + learning paths */}
      <section className="mt-16">
        <SectionHeadingSkeleton />
        <SkeletonGrid
          count={3}
          className="mt-6 grid gap-6 md:grid-cols-3"
          render={(i) => <CourseCardSkeleton key={i} />}
        />
        <SkeletonGrid
          count={2}
          className="mt-5 grid gap-4 md:grid-cols-2"
          render={(i) => (
            <div key={i} className="flex items-center justify-between gap-4 rounded-xl border border-edge bg-surface p-5">
              <div className="flex-1 space-y-2">
                <LoadingSkeleton className="h-4 w-24 rounded-full" />
                <LoadingSkeleton className="h-5 w-3/5" />
                <LoadingSkeleton className="h-3 w-4/5" />
              </div>
              <LoadingSkeleton className="h-4 w-4 shrink-0" />
            </div>
          )}
        />
      </section>

      {/* 6. Videos */}
      <section className="mt-16">
        <SectionHeadingSkeleton size="md" />
        <SkeletonGrid
          count={3}
          className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          render={(i) => <VideoCardSkeleton key={i} />}
        />
      </section>

      {/* 7. Builder utilities + Creative Studio */}
      <section className="mt-16 grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-edge bg-surface p-7">
            <LoadingSkeleton className="h-5 w-28 rounded-full" />
            <LoadingSkeleton className="mt-4 h-7 w-3/4" />
            <LoadingSkeleton className="mt-3 h-3.5 w-full" />
            <LoadingSkeleton className="mt-1.5 h-3.5 w-5/6" />
            <div className="mt-6 flex gap-3">
              <LoadingSkeleton className="h-10 w-36" />
              <LoadingSkeleton className="h-10 w-28" />
            </div>
          </div>
        ))}
      </section>

      {/* 8. Cookbook + official resources */}
      <section className="mt-16 grid gap-6 lg:grid-cols-12">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-edge bg-surface p-6 lg:col-span-6">
            <LoadingSkeleton className="h-3 w-32" />
            <LoadingSkeleton className="mt-3 h-7 w-2/3" />
            <div className="mt-5 space-y-3">
              {Array.from({ length: 4 }).map((__, j) => (
                <LoadingSkeleton key={j} className="h-12 w-full" />
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* 9. Closing CTA */}
      <section className="mt-16 rounded-2xl border border-edge bg-elevated p-8">
        <LoadingSkeleton className="h-3 w-28" />
        <LoadingSkeleton className="mt-3 h-7 w-80 max-w-full" />
        <LoadingSkeleton className="mt-3 h-4 w-full max-w-2xl" />
      </section>
    </div>
  );
}

function MarketlyRowSkeleton() {
  return (
    <div className="flex min-w-0 flex-col justify-between rounded-xl border border-edge bg-surface p-4">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <LoadingSkeleton className="h-9 w-9 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <LoadingSkeleton className="h-4 w-3/5" />
              <LoadingSkeleton className="h-3 w-2/5" />
            </div>
          </div>
          <LoadingSkeleton className="h-4 w-4 shrink-0 rounded-full" />
        </div>
        <div className="mt-2.5 space-y-1.5">
          <LoadingSkeleton className="h-3 w-full" />
          <LoadingSkeleton className="h-3 w-4/5" />
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-edge pt-2.5">
        <div className="flex gap-1">
          <LoadingSkeleton className="h-4.5 w-12 rounded" />
          <LoadingSkeleton className="h-4.5 w-14 rounded" />
        </div>
        <LoadingSkeleton className="h-3.5 w-14" />
      </div>
    </div>
  );
}

function MarketlySectionSkeleton({ extra }: { extra?: ReactNode }) {
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <LoadingSkeleton className="h-7 w-52" />
          <LoadingSkeleton className="h-3 w-72 max-w-full" />
        </div>
        {extra ?? <LoadingSkeleton className="h-3.5 w-32" />}
      </div>
      <SkeletonGrid
        count={6}
        className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        render={(i) => <MarketlyRowSkeleton key={i} />}
      />
    </section>
  );
}

export function MarketlyPageSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading Marketly…</span>

      {/* Hero: badge, heading, intro, search, suggestions, 3 highlight cards */}
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-edge bg-surface p-6 shadow-(--shadow-card) sm:p-10">
          <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
            <LoadingSkeleton className="h-6.5 w-64 max-w-full rounded-full" />
            <LoadingSkeleton className="mt-5 h-9 w-full max-w-3xl sm:h-12" />
            <LoadingSkeleton className="mt-2 h-9 w-3/4 max-w-2xl sm:h-12" />
            <div className="mt-4 w-full max-w-2xl space-y-2">
              <LoadingSkeleton className="mx-auto h-4 w-full" />
              <LoadingSkeleton className="mx-auto h-4 w-4/5" />
            </div>
            <LoadingSkeleton className="mt-7 h-14 w-full max-w-2xl rounded-2xl" />
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <LoadingSkeleton className="h-3 w-12" />
              {["w-24", "w-16", "w-28", "w-24", "w-20", "w-32"].map((w, i) => (
                <LoadingSkeleton key={i} className={`h-6.5 ${w} rounded-full`} />
              ))}
            </div>
            <div className="mt-8 grid w-full max-w-5xl gap-4 text-left md:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="rounded-xl border border-edge bg-surface p-5">
                  <LoadingSkeleton className="h-4 w-32" />
                  <LoadingSkeleton className="mt-3 h-3 w-full" />
                  <LoadingSkeleton className="mt-1.5 h-3 w-4/5" />
                  <LoadingSkeleton className="mt-3 h-3.5 w-28" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Section tabs + catalogue counts */}
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className="flex gap-1 overflow-hidden border-b border-edge pb-2.5">
          {["w-24", "w-32", "w-24", "w-24"].map((w, i) => (
            <LoadingSkeleton key={i} className={`h-7 ${w} shrink-0`} />
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5 rounded-xl border border-edge bg-surface px-3 py-2.5">
              <LoadingSkeleton className="h-3 w-16" />
              <LoadingSkeleton className="h-5.5 w-12" />
            </div>
          ))}
        </div>
        <LoadingSkeleton className="mt-2 h-3 w-full max-w-3xl" />
      </div>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
        {/* Featured + Popular resources */}
        <MarketlySectionSkeleton />
        <MarketlySectionSkeleton />

        {/* Recently added, with type filter tabs */}
        <MarketlySectionSkeleton
          extra={
            <div className="flex flex-wrap gap-1.5">
              {["w-10", "w-14", "w-12", "w-16", "w-14"].map((w, i) => (
                <LoadingSkeleton key={i} className={`h-7 ${w} rounded-full`} />
              ))}
            </div>
          }
        />

        {/* Popular categories */}
        <section>
          <div className="space-y-2">
            <LoadingSkeleton className="h-7 w-52" />
            <LoadingSkeleton className="h-3 w-72 max-w-full" />
          </div>
          <SkeletonGrid
            count={10}
            className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
            render={(i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl border border-edge bg-surface p-3.5">
                <LoadingSkeleton className="h-9 w-9 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <LoadingSkeleton className="h-3.5 w-4/5" />
                  <LoadingSkeleton className="h-3 w-3/5" />
                </div>
              </div>
            )}
          />
        </section>

        {/* Continue exploring */}
        <section className="border-t border-edge pt-10">
          <LoadingSkeleton className="h-7 w-72 max-w-full" />
          <LoadingSkeleton className="mt-2 h-3 w-96 max-w-full" />
          <SkeletonGrid
            count={4}
            className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            render={(i) => <FeatureCardSkeleton key={i} />}
          />
        </section>
      </div>
    </div>
  );
}
