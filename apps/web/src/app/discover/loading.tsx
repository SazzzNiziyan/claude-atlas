import { LoadingSkeleton } from "@/components/ui/primitives";

export default function DiscoverLoading() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">
      <LoadingSkeleton className="h-4 w-36" />
      <div className="mt-4 space-y-3 border-b border-edge pb-6">
        <LoadingSkeleton className="h-6 w-48" />
        <LoadingSkeleton className="h-10 w-2/3" />
        <LoadingSkeleton className="h-4 w-1/2" />
      </div>

      <div className="mt-8 flex flex-col gap-6 lg:flex-row">
        <LoadingSkeleton className="hidden h-[560px] w-60 shrink-0 lg:block" />
        <div className="flex-1 space-y-5">
          <LoadingSkeleton className="h-11 w-full rounded-xl" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 9 }).map((_, idx) => (
              <LoadingSkeleton key={idx} className="h-52 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
