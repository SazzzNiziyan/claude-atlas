"use client";

import { useReducedMotion } from "motion/react";

export function WorkflowTopologyVisual({
  title = "Connected Claude Ecosystem Architecture",
  nodes = [
    { label: "Goal & Context", sub: "CLAUDE.md · Intent" },
    { label: "Skills & Knowledge", sub: "SKILL.md · RAG" },
    { label: "Tools & MCP", sub: "Scoped Connectors" },
    { label: "Verify & Ship", sub: "Tests · Evals · QA" },
  ],
}: {
  title?: string;
  nodes?: Array<{ label: string; sub: string }>;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <div
      aria-label={title}
      className="relative overflow-hidden rounded-2xl border border-edge bg-surface-secondary p-5 sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-accent-text">
          {title}
        </span>
        <span className="text-[11px] text-ink-subtle">Interactive Depth View</span>
      </div>

      {/* Isometric 3D Perspective Layered Nodes */}
      <div
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        style={{ perspective: "900px" }}
      >
        {nodes.map((node, idx) => (
          <div
            key={node.label}
            className="group relative rounded-xl border border-edge-strong bg-surface p-4 shadow-sm transition-transform duration-200 ease-out"
            style={
              prefersReduced
                ? undefined
                : {
                    transform: `rotateX(4deg) rotateY(${idx % 2 === 0 ? "-3deg" : "3deg"}) translateZ(0)`,
                  }
            }
          >
            <div className="flex items-center justify-between">
              <span className="font-mono-code inline-flex h-6 w-6 items-center justify-center rounded-md border border-accent-border bg-accent-soft text-[11px] font-bold text-accent-text">
                0{idx + 1}
              </span>
              <span
                aria-hidden="true"
                className="h-1.5 w-8 rounded-full bg-gradient-to-r from-accent/60 to-transparent"
              />
            </div>
            <p className="font-editorial mt-3 text-base font-semibold text-ink">
              {node.label}
            </p>
            <p className="mt-1 text-xs text-ink-muted">{node.sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
