import { LoadingSkeleton } from "@/components/ui/primitives";
import { WorkflowGraphSkeleton } from "@/components/ui/skeletons";

export default function CreativeWorkflowLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <LoadingSkeleton className="h-4 w-56" />
      <div className="mt-4 space-y-3 border-b border-edge pb-8">
        <LoadingSkeleton className="h-5 w-32 rounded-full" />
        <LoadingSkeleton className="h-10 w-2/3" />
        <LoadingSkeleton className="h-4 w-1/2" />
      </div>
      <div className="mt-8">
        <WorkflowGraphSkeleton />
      </div>
    </div>
  );
}
