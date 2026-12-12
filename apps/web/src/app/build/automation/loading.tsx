import { LoadingSkeleton } from "@/components/ui/primitives";
import { ResourceCardSkeleton, WorkflowGraphSkeleton } from "@/components/ui/skeletons";

export default function AutomationLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <LoadingSkeleton className="h-4 w-44" />
      <div className="mt-4 space-y-3 border-b border-edge pb-7">
        <LoadingSkeleton className="h-5 w-32 rounded-full" />
        <LoadingSkeleton className="h-10 w-2/3" />
      </div>
      <div className="mt-8">
        <WorkflowGraphSkeleton />
      </div>
      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <ResourceCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
