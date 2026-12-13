import { LoadingSkeleton } from "@/components/ui/primitives";
import { ResourceCardSkeleton, WorkflowGraphSkeleton } from "@/components/ui/skeletons";

export default function AutomationBlueprintLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <LoadingSkeleton className="h-4 w-64" />
      <div className="mt-4 rounded-2xl border border-edge bg-surface p-6 sm:p-10">
        <div className="flex flex-wrap gap-2">
          <LoadingSkeleton className="h-5 w-28 rounded-full" />
          <LoadingSkeleton className="h-5 w-24 rounded-full" />
        </div>
        <LoadingSkeleton className="mt-3 h-10 w-1/2" />
        <LoadingSkeleton className="mt-3 h-4 w-3/4" />
        <LoadingSkeleton className="mt-6 h-24 w-full rounded-xl" />
      </div>
      <div className="mt-8">
        <WorkflowGraphSkeleton />
      </div>
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <ResourceCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
