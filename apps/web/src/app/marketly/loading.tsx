import { LoadingSkeleton } from "@/components/ui/primitives";
import { ResourceCardSkeleton } from "@/components/ui/skeletons";

export default function MarketlyLoading() {
  return (
    <div>
      <div className="border-b border-edge bg-canvas px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto flex max-w-3xl flex-col items-center space-y-5">
          <LoadingSkeleton className="h-6 w-52 rounded-full" />
          <LoadingSkeleton className="h-12 w-3/4" />
          <LoadingSkeleton className="h-12 w-56 rounded-2xl" />
          <LoadingSkeleton className="h-14 w-full max-w-2xl rounded-2xl" />
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <LoadingSkeleton className="h-7 w-48" />
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <ResourceCardSkeleton key={idx} />
          ))}
        </div>
      </div>
    </div>
  );
}
