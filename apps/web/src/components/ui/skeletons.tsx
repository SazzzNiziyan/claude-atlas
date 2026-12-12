import { LoadingSkeleton } from "@/components/ui/primitives";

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
