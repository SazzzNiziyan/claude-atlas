import { ArrowRight } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import type { CreativeCategoryEntry } from "@/lib/creative-studio";

export function CreativeDiagram({ category }: { category: CreativeCategoryEntry }) {
  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="min-w-0 p-6 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="terracotta">Architecture &amp; Pipeline Topology</Badge>
          <span className="font-mono-code text-[11px] text-ink-subtle">
            {category.accentLabel}
          </span>
        </div>
        <h3 className="font-editorial mt-2 text-xl font-semibold text-ink">
          {category.name} System Flow
        </h3>
        <p className="mt-1 text-xs text-ink-muted">{category.architectureSummary}</p>

        <div className="mt-5 flex flex-wrap items-stretch gap-2">
          {category.architectureNodes.map((node, idx) => (
            <div key={node.label} className="flex items-center gap-2">
              <div className="min-w-[120px] rounded-lg border border-edge bg-elevated px-3.5 py-3">
                <span className="font-mono-code text-[10px] font-semibold uppercase tracking-wider text-accent-text">
                  Step {idx + 1}
                </span>
                <p className="mt-0.5 text-xs font-semibold text-ink">{node.label}</p>
                <p className="mt-0.5 text-[11px] text-ink-muted">{node.sublabel}</p>
              </div>
              {idx < category.architectureNodes.length - 1 && (
                <ArrowRight className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
              )}
            </div>
          ))}
        </div>

        {/* Accessible inline vector signal flow visual */}
        <div className="mt-5 overflow-hidden rounded-lg border border-edge bg-elevated p-3">
          <svg
            viewBox="0 0 680 96"
            className="h-auto w-full"
            role="img"
            aria-label={`${category.name} workflow signal diagram`}
          >
            <line
              x1="40"
              y1="48"
              x2="640"
              y2="48"
              stroke="currentColor"
              className="text-edge-strong"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            {category.architectureNodes.map((node, idx) => {
              const cx = 85 + idx * 170;
              return (
                <g key={node.label}>
                  <circle
                    cx={cx}
                    cy={48}
                    r={18}
                    className="fill-[var(--accent-soft)] stroke-[var(--accent-solid)]"
                    strokeWidth="2"
                  />
                  <text
                    x={cx}
                    y={52}
                    textAnchor="middle"
                    className="fill-[var(--accent-text)] font-mono text-[11px] font-bold"
                  >
                    {idx + 1}
                  </text>
                  <text
                    x={cx}
                    y={84}
                    textAnchor="middle"
                    className="fill-[var(--text-primary)] text-[11px] font-medium"
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </Card>

      <Card className="flex flex-col justify-between p-6 lg:col-span-5">
        {category.demoImage ? (
          <div>
            <div className="flex items-center justify-between gap-2">
              <Badge tone="neutral">Generated Demonstration</Badge>
              <span className="text-[11px] text-ink-subtle">Visual Asset Study</span>
            </div>
            <div className="mt-3 overflow-hidden rounded-lg border border-edge bg-code">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={category.demoImage.src}
                alt={category.demoImage.alt}
                className="aspect-video w-full object-cover"
              />
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-ink-muted">
              {category.demoImage.caption}
            </p>
          </div>
        ) : (
          <div className="flex h-full flex-col justify-between">
            <div>
              <Badge tone="neutral">Pipeline Inspection</Badge>
              <h3 className="font-editorial mt-2 text-xl font-semibold text-ink">
                {category.completeProject.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                {category.completeProject.objective}
              </p>
            </div>
            <ul className="mt-4 space-y-1.5 border-t border-edge pt-4 text-xs text-ink-muted">
              {category.completeProject.deliverables.map((d) => (
                <li key={d}>• {d}</li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </div>
  );
}
