import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import type { CatalogTool } from "@/lib/catalog";

interface ResourceVersionItem {
  id: string;
  version: string;
  changelog: string | null;
  releasedAt: string;
  isLatest: boolean;
}

export function ResourceMetadata({
  tool,
  versions,
}: {
  tool: CatalogTool;
  versions: ResourceVersionItem[];
}) {
  const verifiedDate = tool.verifiedAt
    ? new Date(tool.verifiedAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  return (
    <div className="space-y-4">
      <Card className="p-5">
        <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-subtle">
          <ShieldCheck className="h-3.5 w-3.5 text-verified" aria-hidden="true" />
          Provenance &amp; Metadata
        </h3>

        <dl className="mt-3 space-y-2.5 text-xs">
          {tool.sourceName && (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-ink-muted">Registry Source</dt>
              <dd className="font-medium text-ink">{tool.sourceName}</dd>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <dt className="text-ink-muted">Verification</dt>
            <dd className="capitalize font-medium text-verified">{tool.verificationStatus}</dd>
          </div>
          {verifiedDate && (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-ink-muted">Last Checked</dt>
              <dd className="font-mono-code text-ink">{verifiedDate}</dd>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <dt className="text-ink-muted">Availability</dt>
            <dd className="capitalize text-ink">{tool.availabilityStatus.replaceAll("_", " ")}</dd>
          </div>
          {tool.licenseSpdx && (
            <div className="flex items-center justify-between gap-2">
              <dt className="text-ink-muted">SPDX License</dt>
              <dd className="font-mono-code text-ink">{tool.licenseSpdx}</dd>
            </div>
          )}
        </dl>

        {tool.tags.length > 0 && (
          <div className="mt-4 border-t border-edge pt-3">
            <p className="text-[11px] font-medium text-ink-subtle">Tags</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {tool.tags.map((tg) => (
                <Link
                  key={tg}
                  href={`/discover?q=${encodeURIComponent(tg)}`}
                  className="rounded-md border border-edge bg-surface-secondary px-2 py-0.5 text-[11px] text-ink-muted transition-colors hover:border-edge-strong hover:text-ink"
                >
                  #{tg}
                </Link>
              ))}
            </div>
          </div>
        )}
      </Card>

      {versions.length > 0 && (
        <Card className="p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            Version History
          </h3>
          <ul className="mt-3 space-y-2.5 text-xs">
            {versions.map((ver) => (
              <li
                key={ver.id}
                className="rounded-lg border border-edge bg-surface-secondary p-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-code font-semibold text-ink">
                    v{ver.version}
                  </span>
                  {ver.isLatest && <Badge tone="verified">Latest</Badge>}
                </div>
                {ver.changelog && (
                  <p className="mt-1 text-ink-muted">{ver.changelog}</p>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
