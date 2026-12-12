import { LoadingSkeleton } from "@/components/ui/primitives";
import { ResourceCardSkeleton } from "@/components/ui/skeletons";

export default function ResourceDetailLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <LoadingSkeleton className="h-4 w-48" />
      <div className="mt-5 space-y-3 border-b border-edge pb-8">
        <div className="flex gap-2">
          <LoadingSkeleton className="h-5 w-20 rounded-full" />
          <LoadingSkeleton className="h-5 w-24 rounded-full" />
        </div>
        <LoadingSkeleton className="h-10 w-2/3" />
        <LoadingSkeleton className="h-4 w-3/4" />
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <LoadingSkeleton className="h-48 w-full rounded-xl" />
          <LoadingSkeleton className="h-48 w-full rounded-xl" />
        </div>
        <ResourceCardSkeleton />
      </div>
    </div>
  );
}
