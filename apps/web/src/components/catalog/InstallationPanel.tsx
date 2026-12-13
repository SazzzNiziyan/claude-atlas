"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  GraduationCap,
  ShieldAlert,
  Terminal,
} from "lucide-react";
import { Card } from "@/components/ui/primitives";
import type { CatalogTool } from "@/lib/catalog";
import { resolveResourceLinks, safeExternalHref, safeInstallCommand } from "@/lib/resource-links";

function CopyActionButton({
  value,
  label,
}: {
  value: string;
  label: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={label}
      className="inline-flex h-7 items-center gap-1 rounded-md border border-edge bg-surface px-2 text-[11px] font-medium text-ink-muted transition-colors hover:border-edge-strong hover:text-ink cursor-pointer"
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-verified" aria-hidden="true" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" aria-hidden="true" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

export function InstallationPanel({ tool }: { tool: CatalogTool }) {
  const installCommand = safeInstallCommand(tool.installCommand);
  const isEducational =
    tool.toolType === "course" || tool.toolType === "documentation";
  const configText = tool.configSnippet
    ? JSON.stringify(tool.configSnippet, null, 2)
    : null;
  const links = resolveResourceLinks(tool);
  const educationalHref =
    links.documentation ?? links.officialResource ?? links.projectWebsite ?? safeExternalHref(tool.officialUrl);
  const fallbackUpstreamHref =
    links.documentation ??
    links.sourceRepository ??
    links.projectWebsite ??
    links.officialResource ??
    safeExternalHref(tool.officialUrl);

  return (
    <aside className="space-y-4 lg:sticky lg:top-24">
      <Card className="p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-editorial flex items-center gap-2 text-lg font-semibold text-ink">
            {isEducational ? (
              <>
                <GraduationCap className="h-4 w-4 text-accent-text" aria-hidden="true" />
                Learning Resource
              </>
            ) : (
              <>
                <Terminal className="h-4 w-4 text-accent-text" aria-hidden="true" />
                Setup &amp; Installation
              </>
            )}
          </h2>
          <span className="rounded-md border border-edge bg-surface-secondary px-2 py-0.5 text-[11px] font-medium capitalize text-ink-muted">
            {tool.pricingModel.replaceAll("_", " ")}
          </span>
        </div>

        {/* Educational Primary Action */}
        {isEducational && educationalHref && (
          <div className="mt-4 space-y-3">
            <p className="text-xs leading-relaxed text-ink-muted">
              Access the original material directly on the official host while tracking
              concepts inside Claude Atlas.
            </p>
            <a
              href={educationalHref ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
            >
              Start Learning
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        )}

        {/* Developer Install Command */}
        {installCommand && (
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-ink-muted">Install Command</span>
              <CopyActionButton value={installCommand} label="Copy install command" />
            </div>
            <pre className="overflow-x-auto rounded-lg border border-edge bg-code p-3 font-mono-code text-xs text-code-ink">
              <code>{installCommand}</code>
            </pre>
          </div>
        )}

        {/* JSON Config Snippet */}
        {configText && (
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-ink-muted">Configuration (.mcp.json)</span>
              <CopyActionButton value={configText} label="Copy JSON configuration" />
            </div>
            <pre className="max-h-56 overflow-auto rounded-lg border border-edge bg-code p-3 font-mono-code text-[11px] leading-relaxed text-code-ink">
              <code>{configText}</code>
            </pre>
          </div>
        )}

        {/* Fallback Direct Source CTA when developer tool has neither CLI nor JSON */}
        {!isEducational && !installCommand && !configText && fallbackUpstreamHref && (
          <div className="mt-4 space-y-3">
            <p className="text-xs leading-relaxed text-ink-muted">
              Installation and configuration instructions are hosted in the upstream
              repository and official documentation.
            </p>
            <a
              href={fallbackUpstreamHref ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover"
            >
              View Upstream Instructions
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        )}

        {/* Permissions Note */}
        {tool.permissionsNotes && (
          <div className="mt-4 rounded-lg border border-warning-border bg-warning-soft p-3 text-xs leading-relaxed text-warning">
            <p className="flex items-center gap-1.5 font-semibold">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Permissions &amp; Security
            </p>
            <p className="mt-1">{tool.permissionsNotes}</p>
          </div>
        )}
      </Card>

      {/* Surface Compatibility Matrix */}
      {tool.compatibility.length > 0 && (
        <Card className="p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            Surface Compatibility
          </h3>
          <ul className="mt-3 space-y-2 text-xs">
            {tool.compatibility.map((c) => (
              <li
                key={c.surface}
                className="flex items-center justify-between rounded-lg border border-edge bg-surface-secondary px-3 py-2"
              >
                <span className="font-medium capitalize text-ink">
                  {c.surface.replaceAll("_", " ")}
                </span>
                <span className="inline-flex items-center gap-1 capitalize text-verified">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  {c.status}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </aside>
  );
}
