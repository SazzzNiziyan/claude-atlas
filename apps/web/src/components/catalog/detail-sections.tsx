import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  ExternalLink,
  HelpCircle,
  Layers,
  Lock,
  ShieldAlert,
  Wrench,
} from "lucide-react";
import { AlertBanner, Badge, Card } from "@/components/ui/primitives";
import { CodeBlock } from "@/components/ui/code-block";
import type {
  CompatibilityRow,
  CompatibilityStatus,
  ResourceDocumentation,
} from "@/lib/resource-documentation";

const STATUS_BADGE: Record<
  CompatibilityStatus,
  { label: string; tone: "verified" | "terracotta" | "warning" | "danger" | "neutral" }
> = {
  supported: { label: "Supported", tone: "verified" },
  partially_supported: { label: "Partially Supported", tone: "terracotta" },
  experimental: { label: "Experimental", tone: "warning" },
  unsupported: { label: "Unsupported", tone: "danger" },
  unknown: { label: "Unknown / Not verified", tone: "neutral" },
};

export function ResourceOverview({
  doc,
  description,
  evidenceSummary,
}: {
  doc: ResourceDocumentation;
  description: string;
  evidenceSummary: string | null;
}) {
  return (
    <Card className="p-6">
      <h2 className="font-editorial text-2xl font-semibold text-ink">Overview</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-edge bg-surface-secondary/50 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-text">
            What It Is
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{doc.overview.whatItIs}</p>
        </div>
        <div className="rounded-xl border border-edge bg-surface-secondary/50 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-text">
            What Problem It Solves
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
            {doc.overview.whatProblemItSolves}
          </p>
        </div>
        <div className="rounded-xl border border-edge bg-surface-secondary/50 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-text">
            Who Should Use It
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
            {doc.overview.whoShouldUseIt}
          </p>
        </div>
        <div className="rounded-xl border border-edge bg-surface-secondary/50 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-text">
            How It Works
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{doc.overview.howItWorks}</p>
        </div>
      </div>

      {description && (
        <div className="mt-5 border-t border-edge pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            Upstream Summary
          </h3>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-muted">
            {description}
          </p>
        </div>
      )}

      {evidenceSummary && (
        <AlertBanner tone="info" className="mt-5">
          <strong className="font-semibold">Verification Evidence:</strong> {evidenceSummary}
        </AlertBanner>
      )}
    </Card>
  );
}

export function CapabilityList({ capabilities }: { capabilities: string[] }) {
  if (capabilities.length === 0) return null;
  return (
    <Card className="p-6">
      <h2 className="font-editorial flex items-center gap-2 text-xl font-semibold text-ink">
        <Layers className="h-4 w-4 text-accent-text" aria-hidden="true" />
        Key Capabilities &amp; Features
      </h2>
      <ul className="mt-3 space-y-2 text-sm text-ink-muted">
        {capabilities.map((cap) => (
          <li key={cap} className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
            <span>{cap}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function ArchitectureSection({
  architecture,
  technicalDetails,
}: {
  architecture?: string;
  technicalDetails?: ResourceDocumentation["technicalDetails"];
}) {
  if (!architecture && !technicalDetails) return null;
  return (
    <Card className="p-6">
      <h2 className="font-editorial flex items-center gap-2 text-xl font-semibold text-ink">
        <Cpu className="h-4 w-4 text-accent-text" aria-hidden="true" />
        Architecture &amp; Technical Details
      </h2>
      {architecture && (
        <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">{architecture}</p>
      )}
      {technicalDetails && (
        <dl className="mt-4 grid gap-3 border-t border-edge pt-4 text-xs sm:grid-cols-2">
          {technicalDetails.runtime && (
            <div>
              <dt className="font-semibold text-ink">Runtime Requirements</dt>
              <dd className="mt-0.5 text-ink-muted">{technicalDetails.runtime}</dd>
            </div>
          )}
          {technicalDetails.authentication && (
            <div>
              <dt className="font-semibold text-ink">Authentication</dt>
              <dd className="mt-0.5 text-ink-muted">{technicalDetails.authentication}</dd>
            </div>
          )}
          {technicalDetails.protocols.length > 0 && (
            <div>
              <dt className="font-semibold text-ink">Supported Protocols</dt>
              <dd className="mt-0.5 text-ink-muted">{technicalDetails.protocols.join(", ")}</dd>
            </div>
          )}
          {technicalDetails.dependencies.length > 0 && (
            <div>
              <dt className="font-semibold text-ink">Dependencies</dt>
              <dd className="mt-0.5 text-ink-muted">{technicalDetails.dependencies.join(", ")}</dd>
            </div>
          )}
        </dl>
      )}
    </Card>
  );
}

export function CompatibilityMatrix({ rows }: { rows: CompatibilityRow[] }) {
  if (rows.length === 0) return null;
  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-editorial text-xl font-semibold text-ink">
          Platform Compatibility Matrix
        </h2>
        <span className="inline-flex items-center gap-1 text-[11px] text-ink-subtle">
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Unverified platforms are explicitly marked Unknown
        </span>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[540px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-edge text-[11px] uppercase tracking-wider text-ink-subtle">
              <th className="py-2 pr-3 font-semibold">Platform</th>
              <th className="py-2 pr-3 font-semibold">Status</th>
              <th className="py-2 pr-3 font-semibold">Config Method</th>
              <th className="py-2 pr-3 font-semibold">Notes &amp; Limitations</th>
              <th className="py-2 font-semibold">Verified</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-edge">
            {rows.map((row) => {
              const badge = STATUS_BADGE[row.status];
              return (
                <tr key={row.platform} className="align-top">
                  <td className="py-3 pr-3 font-medium text-ink">{row.platform}</td>
                  <td className="py-3 pr-3">
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                  </td>
                  <td className="py-3 pr-3 text-ink-muted">{row.configMethod}</td>
                  <td className="py-3 pr-3 text-ink-muted">
                    {row.limitations ?? "—"}
                    {row.testedVersion && (
                      <span className="mt-1 block font-mono-code text-[10px] text-ink-subtle">
                        Tested v{row.testedVersion}
                      </span>
                    )}
                  </td>
                  <td className="py-3 font-mono-code text-[11px] text-ink-subtle">
                    {row.verifiedDate ?? "Not verified"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function ConfigurationExamples({
  installCommand,
  configSnippet,
  useCases,
  toolType,
}: {
  installCommand: string | null;
  configSnippet: Record<string, unknown> | null;
  useCases: string[];
  toolType: string;
}) {
  return (
    <Card className="p-6">
      <h2 className="font-editorial flex items-center gap-2 text-xl font-semibold text-ink">
        <Wrench className="h-4 w-4 text-accent-text" aria-hidden="true" />
        Examples, Setup &amp; Configuration
      </h2>

      {installCommand && (
        <div className="mt-4">
          <p className="mb-1.5 text-xs font-semibold text-ink">Installation Command</p>
          <CodeBlock code={installCommand} language="bash" />
        </div>
      )}

      {configSnippet && (
        <div className="mt-4">
          <p className="mb-1.5 text-xs font-semibold text-ink">Configuration Manifest</p>
          <CodeBlock code={JSON.stringify(configSnippet, null, 2)} language="json" />
        </div>
      )}

      {useCases.length > 0 && (
        <div className="mt-5 border-t border-edge pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            {toolType === "skill" ? "When to Invoke & Example Prompts" : "Practical Use Cases"}
          </h3>
          <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-ink-muted">
            {useCases.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

export function SecuritySection({
  security,
}: {
  security: ResourceDocumentation["permissionsAndSecurity"];
}) {
  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-editorial flex items-center gap-2 text-xl font-semibold text-ink">
          <Lock className="h-4 w-4 text-accent-text" aria-hidden="true" />
          Permissions &amp; Security Considerations
        </h2>
        <Badge tone="warning">
          <ShieldAlert className="mr-1 inline h-3 w-3" /> Inspect before running
        </Badge>
      </div>

      <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
        <div className="rounded-lg border border-edge bg-surface-secondary/40 p-3">
          <dt className="font-semibold text-ink">Filesystem Access</dt>
          <dd className="mt-1 text-ink-muted">{security.filesystemAccess}</dd>
        </div>
        <div className="rounded-lg border border-edge bg-surface-secondary/40 p-3">
          <dt className="font-semibold text-ink">Network &amp; API Access</dt>
          <dd className="mt-1 text-ink-muted">{security.networkAccess}</dd>
        </div>
        <div className="rounded-lg border border-edge bg-surface-secondary/40 p-3">
          <dt className="font-semibold text-ink">Shell Execution</dt>
          <dd className="mt-1 text-ink-muted">{security.shellExecution}</dd>
        </div>
        <div className="rounded-lg border border-edge bg-surface-secondary/40 p-3">
          <dt className="font-semibold text-ink">Credentials</dt>
          <dd className="mt-1 text-ink-muted">{security.credentials}</dd>
        </div>
      </dl>

      <ul className="mt-4 space-y-1.5 text-xs text-ink-muted">
        {security.recommendedPractices.map((prac) => (
          <li key={prac} className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-terracotta" />
            <span>{prac}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function LimitationsSection({
  limitations,
  troubleshooting,
  references,
}: {
  limitations: string[];
  troubleshooting: Array<{ issue: string; fix: string }>;
  references: Array<{ label: string; url: string }>;
}) {
  return (
    <Card className="p-6">
      <h2 className="font-editorial flex items-center gap-2 text-xl font-semibold text-ink">
        <AlertTriangle className="h-4 w-4 text-accent-text" aria-hidden="true" />
        Limitations &amp; Troubleshooting
      </h2>

      {limitations.length > 0 && (
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-ink-muted">
          {limitations.map((lim) => (
            <li key={lim}>{lim}</li>
          ))}
        </ul>
      )}

      {troubleshooting.length > 0 && (
        <div className="mt-5 space-y-2.5 border-t border-edge pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
            Common Setup Issues
          </h3>
          {troubleshooting.map((item) => (
            <div key={item.issue} className="rounded-lg border border-edge bg-surface-secondary/40 p-3 text-xs">
              <p className="font-semibold text-ink">{item.issue}</p>
              <p className="mt-1 text-ink-muted">{item.fix}</p>
            </div>
          ))}
        </div>
      )}

      {references.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-3 border-t border-edge pt-4 text-xs">
          {references.map((ref) => (
            <a
              key={ref.url}
              href={ref.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-accent-text hover:underline"
            >
              {ref.label} <ExternalLink className="h-3 w-3" />
            </a>
          ))}
        </div>
      )}
    </Card>
  );
}
