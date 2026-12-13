import { LoadingSkeleton } from "@/components/ui/primitives";
import { ResourceCardSkeleton } from "@/components/ui/skeletons";

export default function AssistantLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <LoadingSkeleton className="h-4 w-40" />
      <div className="mt-4 rounded-2xl border border-edge bg-surface p-6 sm:p-10">
        <LoadingSkeleton className="h-5 w-44 rounded-full" />
        <LoadingSkeleton className="mt-3 h-10 w-2/3" />
        <LoadingSkeleton className="mt-3 h-4 w-1/2" />
      </div>
      <div className="mt-8 grid gap-5">
        <ResourceCardSkeleton />
      </div>
    </div>
  );
}
