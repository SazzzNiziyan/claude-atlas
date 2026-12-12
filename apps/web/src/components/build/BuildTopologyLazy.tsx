"use client";

import dynamic from "next/dynamic";

const WorkflowTopologyVisual = dynamic(
  () =>
    import("@/components/visuals/WorkflowTopologyVisual").then(
      (mod) => mod.WorkflowTopologyVisual,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        className="h-[260px] w-full rounded-xl border border-edge bg-surface-muted/40 p-6"
        aria-label="Loading workflow architecture preview"
      >
        <div className="h-3 w-36 rounded bg-surface-hover" />
        <div className="mt-6 grid grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-lg border border-edge bg-surface" />
          ))}
        </div>
      </div>
    ),
  },
);

export function BuildTopologyLazy({
  title,
  nodes,
}: {
  title?: string;
  nodes?: Array<{ label: string; sub: string }>;
}) {
  return <WorkflowTopologyVisual title={title} nodes={nodes} />;
}
