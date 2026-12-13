import type { CatalogTool, ToolType } from "@/lib/catalog";
import { resolveResourceLinks } from "@/lib/resource-links";

export type CompatibilityStatus =
  | "supported"
  | "partially_supported"
  | "experimental"
  | "unsupported"
  | "unknown";

export interface CompatibilityRow {
  platform: string;
  status: CompatibilityStatus;
  testedVersion: string | null;
  minimumRequirements: string | null;
  configMethod: string;
  limitations: string | null;
  docReference: string | null;
  verifiedDate: string | null;
}

export interface ResourceDocumentation {
  overview: {
    whatItIs: string;
    whatProblemItSolves: string;
    whoShouldUseIt: string;
    howItWorks: string;
  };
  capabilities: string[];
  architecture?: string;
  technicalDetails?: {
    runtime?: string;
    dependencies: string[];
    protocols: string[];
    authentication?: string;
    performanceNotes?: string;
  };
  useCases: string[];
  limitations: string[];
  permissionsAndSecurity: {
    filesystemAccess: string;
    networkAccess: string;
    apiAccess: string;
    shellExecution: string;
    credentials: string;
    recommendedPractices: string[];
  };
  troubleshooting: Array<{ issue: string; fix: string }>;
  documentationReferences: Array<{ label: string; url: string }>;
}

const TYPE_ARCHITECTURE_NOTES: Partial<Record<ToolType, string>> = {
  mcp: "Runs as an isolated Model Context Protocol (MCP) server communicating with compatible AI clients (such as Claude Code or Claude Desktop) over stdio or Streamable HTTP JSON-RPC.",
  skill: "Packaged as a progressive-disclosure SKILL.md instruction module: concise metadata loads upfront while full domain instructions load only when invoked.",
  plugin: "Extends the host Claude surface with bundled commands, Skills, hooks, or MCP server definitions governed by explicit host permissions.",
  connector: "Bridges external SaaS APIs and data stores into Claude workflows using scoped OAuth or token authentication.",
  agent: "Executes multi-step reasoning and tool-calling loops with explicit state transitions, retries, and boundary checks.",
  framework: "Provides structured orchestration primitives, state management, and runtime abstractions for building AI applications.",
  sdk: "Exposes typed client bindings, request builders, and streaming helpers for programmatic API integration.",
};

const CORE_PLATFORMS: Array<{ key: string; label: string; aliases: string[] }> = [
  { key: "claude_code", label: "Claude Code", aliases: ["claude code", "claude_code", "cli"] },
  { key: "claude_desktop", label: "Claude Desktop", aliases: ["claude desktop", "claude_desktop", "desktop"] },
  { key: "claude_web", label: "Claude Web / API", aliases: ["claude.ai", "claude web", "claude_web", "api", "messages api"] },
  { key: "cursor", label: "Cursor", aliases: ["cursor"] },
  { key: "mcp_clients", label: "Standard MCP Clients", aliases: ["mcp", "windsurf", "zed"] },
];

export function normalizeCompatibilityStatus(raw: string): CompatibilityStatus {
  const s = raw.trim().toLowerCase();
  if (s === "supported" || s === "verified" || s === "compatible") return "supported";
  if (s === "partial" || s === "partially_supported") return "partially_supported";
  if (s === "experimental" || s === "beta") return "experimental";
  if (s === "unsupported" || s === "incompatible") return "unsupported";
  return "unknown";
}

/**
 * Build a transparent compatibility matrix.
 * Never infers "supported" or "unsupported" when source evidence is absent—
 * unverified platforms remain explicitly marked as "unknown" ("Unknown / Not verified").
 */
export function buildCompatibilityMatrix(tool: CatalogTool): CompatibilityRow[] {
  const links = resolveResourceLinks(tool);
  const docRef = links.documentation ?? links.sourceRepository ?? links.projectWebsite ?? null;
  const verifiedDate = tool.verifiedAt
    ? new Date(tool.verifiedAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  const configMethod = tool.configSnippet
    ? ".mcp.json / JSON manifest"
    : tool.installCommand
      ? "CLI installation"
      : "See upstream documentation";

  const rows: CompatibilityRow[] = [];
  const seen = new Set<string>();

  for (const entry of tool.compatibility) {
    const label = entry.surface.replace(/_/g, " ").trim();
    if (!label) continue;
    seen.add(label.toLowerCase());
    rows.push({
      platform: label.replace(/\b\w/g, (c) => c.toUpperCase()),
      status: normalizeCompatibilityStatus(entry.status),
      testedVersion: tool.latestVersion ?? null,
      minimumRequirements: tool.prerequisites[0] ?? null,
      configMethod,
      limitations: entry.notes ?? null,
      docReference: docRef,
      verifiedDate,
    });
  }

  for (const core of CORE_PLATFORMS) {
    if (seen.has(core.label.toLowerCase()) || seen.has(core.key.replace(/_/g, " "))) {
      continue;
    }
    rows.push({
      platform: core.label,
      status: "unknown",
      testedVersion: null,
      minimumRequirements: tool.prerequisites[0] ?? null,
      configMethod,
      limitations: "Not explicitly verified in current source metadata.",
      docReference: docRef,
      verifiedDate: null,
    });
  }

  return rows;
}

/**
 * Build structured technical documentation from verified CatalogTool fields
 * without inventing unsupported claims or fake benchmarks.
 */
export function buildStructuredDocumentation(tool: CatalogTool): ResourceDocumentation {
  const links = resolveResourceLinks(tool);
  const originLabel = tool.isOfficial
    ? "Official Anthropic ecosystem resource"
    : tool.originKind === "open_source"
      ? "Open-source community project"
      : "Third-party / community resource";

  const problemSolved =
    tool.tagline && tool.tagline !== tool.description
      ? tool.tagline
      : `Provides ${tool.toolType} capabilities in the ${tool.categoryName} domain.`;

  const whoShouldUse =
    tool.difficulty === "beginner"
      ? "Accessible to beginners and builders exploring Claude workflows for the first time."
      : tool.difficulty === "advanced"
        ? "Best suited for experienced engineers configuring production tooling, security boundaries, or multi-step pipelines."
        : "Designed for developers and practitioners comfortable with CLI or configuration-based setup.";

  const typeNote = TYPE_ARCHITECTURE_NOTES[tool.toolType];
  const generalTypeNote = typeNote
    ? `General ${tool.toolType.toUpperCase()} pattern (not verified for this listing): ${typeNote}`
    : undefined;
  const howItWorks =
    generalTypeNote ??
    `Integrates into Claude workflows via ${tool.installCommand ? "local CLI setup" : "documented configuration"}.`;

  const capabilities: string[] = [];
  if (tool.tagline) capabilities.push(tool.tagline);
  if (tool.tags.length > 0) {
    capabilities.push(`Supports workflows across: ${tool.tags.slice(0, 6).join(", ")}`);
  }
  if (tool.installCommand) {
    capabilities.push("Includes CLI installation command for local setup");
  }
  if (tool.configSnippet) {
    capabilities.push("Provides structured JSON configuration manifest");
  }

  const dependencies: string[] = [...tool.prerequisites];
  if (tool.installCommand?.startsWith("npx ") || tool.installCommand?.startsWith("npm ")) {
    if (!dependencies.some((d) => /node/i.test(d))) dependencies.push("Node.js 18+ and npm/npx");
  } else if (
    tool.installCommand?.startsWith("uvx ") ||
    tool.installCommand?.startsWith("pip ") ||
    tool.installCommand?.startsWith("python")
  ) {
    if (!dependencies.some((d) => /python/i.test(d))) dependencies.push("Python 3.10+ (uvx / pip)");
  }

  const protocols: string[] = [];
  if (tool.toolType === "mcp") protocols.push("Model Context Protocol (JSON-RPC 2.0)");
  if (tool.toolType === "connector" || tool.toolType === "sdk") protocols.push("HTTPS REST / JSON");

  const permLower = (tool.permissionsNotes ?? "").toLowerCase();
  const isMcpOrCli = tool.toolType === "mcp" || tool.toolType === "plugin" || Boolean(tool.installCommand);

  const refs: Array<{ label: string; url: string }> = [];
  if (links.projectWebsite) refs.push({ label: "Project Website", url: links.projectWebsite });
  if (links.documentation) refs.push({ label: "Official Documentation", url: links.documentation });
  if (links.sourceRepository) refs.push({ label: "Source Repository", url: links.sourceRepository });
  if (links.officialResource) refs.push({ label: "Registry Listing", url: links.officialResource });

  return {
    overview: {
      whatItIs: `${tool.name} is a ${originLabel} categorized as ${tool.toolType.toUpperCase()} under ${tool.categoryName}.`,
      whatProblemItSolves: problemSolved,
      whoShouldUseIt: whoShouldUse,
      howItWorks,
    },
    capabilities,
    architecture: generalTypeNote,
    technicalDetails: {
      runtime: dependencies[0] ?? "See upstream documentation",
      dependencies,
      protocols,
      authentication: tool.configSnippet
        ? "Environment variables / API credentials configured locally (verify upstream docs)."
        : "Not verified in current metadata.",
      performanceNotes:
        "Latency and token usage depend on host machine resources and payload size; no synthetic benchmarks are claimed.",
    },
    useCases:
      tool.examples.length > 0
        ? tool.examples
        : [`Integrate ${tool.name} into ${tool.categoryName} workflows.`],
    limitations: [
      tool.verificationStatus === "verified"
        ? "Source provenance is verified, but runtime behavior depends on your local environment and upstream maintenance."
        : "Verification metadata is incomplete; inspect the upstream repository before production use.",
      "Compatibility entries marked 'Unknown / Not verified' have not been independently tested.",
    ],
    permissionsAndSecurity: {
      filesystemAccess: permLower.includes("file") || permLower.includes("read")
        ? tool.permissionsNotes!
        : isMcpOrCli
          ? "Check upstream configuration for local directory or file read/write scope."
          : "Not specified in current metadata.",
      networkAccess:
        tool.toolType === "connector" || tool.toolType === "mcp" || tool.toolType === "sdk"
          ? "Not specified by the source. Resources of this type commonly make outbound requests to upstream APIs; check the upstream documentation."
          : "Not specified in current metadata.",
      apiAccess:
        tool.toolType === "connector" || tool.toolType === "sdk" || tool.toolType === "mcp"
          ? "Not specified by the source. Resources of this type often need API tokens or OAuth credentials; check the upstream documentation."
          : "Not specified in current metadata.",
      shellExecution: isMcpOrCli
        ? "Local stdio servers or CLI tools run in your user process; inspect source code before execution."
        : "None verified.",
      credentials:
        "Never commit API keys or secrets into `.mcp.json` or Git repositories; inject them via environment variables.",
      recommendedPractices: [
        "Inspect the upstream source repository and license before enabling write permissions.",
        "Start with read-only credentials or sandboxed test directories.",
        "Do not treat a verified directory listing as a guarantee of runtime safety.",
      ],
    },
    troubleshooting: [
      {
        issue: "Server or command fails to start in Claude Code / Claude Desktop",
        fix: "Verify runtime prerequisites (Node.js/Python/uvx), check PATH availability, and validate `.mcp.json` JSON syntax.",
      },
      {
        issue: "Authentication or permission errors on tool call",
        fix: "Confirm required environment variables are exported in the host process and scoped with least-privilege permissions.",
      },
    ],
    documentationReferences: refs,
  };
}
