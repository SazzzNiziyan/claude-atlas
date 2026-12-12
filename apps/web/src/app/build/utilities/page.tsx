import { auth } from "@/auth";
import { BuilderPlayground } from "@/components/interactive/BuilderPlayground";
import { WorkflowVisualizer, type WorkflowStage } from "@/components/interactive/WorkflowVisualizer";
import { SectionNav } from "@/components/layout/SectionNav";
import { Badge, Breadcrumbs } from "@/components/ui/primitives";
import { RelatedVideosSection } from "@/components/videos/RelatedVideosSection";
import { getRelatedVideosForTopic } from "@/lib/videos";

export const dynamic = "force-dynamic";

const AGENT_ARCHITECTURE_STAGES: WorkflowStage[] = [
  {
    id: "ingest",
    title: "1. Scoped Context",
    role: "Loads CLAUDE.md conventions, active `SKILL.md` frontmatter (~100 tokens), and user request.",
    modelRecommendation: "Prefix Cache (static)",
    toolsAndSkills: ["CLAUDE.md", "SKILL.md", "MCP Resources"],
    promptFocus: "Keep stable instructions in cached system blocks so dynamic turns pay minimum input cost.",
    qualityGate: "Input payload size, charset, and secret redaction checks run prior to dispatch.",
  },
  {
    id: "route",
    title: "2. Routing & Subagents",
    role: "Routes read-only research or planning into isolated subagents to protect parent context hygiene.",
    modelRecommendation: "Claude Haiku / Sonnet",
    toolsAndSkills: ["Subagents", "MCP Read Tools", "Hybrid Retrieval"],
    promptFocus: "Give subagents explicit return contracts instead of dumping raw intermediate logs back upstream.",
    qualityGate: "Allowlist enforces read-only tools inside research phases.",
  },
  {
    id: "guard",
    title: "3. Deterministic Hooks",
    role: "Executes `PreToolUse` / `PostToolUse` policies, Zod schemas, and SSRF allowlists in host code.",
    modelRecommendation: "Deterministic Host Code",
    toolsAndSkills: ["Claude Code Hooks", "Pydantic / Zod", "SSRF Guard"],
    promptFocus: "Never delegate critical security or database constraints to LLM prompt instructions alone.",
    qualityGate: "Non-zero hook exit codes block unsafe tool execution unconditionally.",
  },
  {
    id: "verify",
    title: "4. Evals & Human Approval",
    role: "Runs typecheck/tests, logs token spend + LangSmith trace ID, and pauses at HITL approval if publishing.",
    modelRecommendation: "Deterministic Suite + HITL",
    toolsAndSkills: ["LangSmith", "Pytest / Vitest", "Review Queue"],
    promptFocus: "Distinguish unverified drafts from human-approved records cleanly.",
    qualityGate: "Moderator/admin RBAC token required before state changes become public.",
  },
];

export default async function BuildUtilitiesPage() {
  const [session, relatedVideos] = await Promise.all([
    auth().catch(() => null),
    getRelatedVideosForTopic(["mcp", "skill", "claude code", "agent"], { limit: 3 }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Build", href: "/build" },
          { label: "Builder Utilities" },
        ]}
      />

      <div className="border-b border-edge pb-8">
        <Badge tone="terracotta">Practical Builder Utilities</Badge>
        <h1 className="font-editorial mt-3 text-4xl font-semibold text-ink">
          MCP Config Generator, Skill Explorer, Request Builder &amp; Workflow Visualizer
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-muted">
          Build copy-ready `.mcp.json` manifests, scaffold progressive-disclosure `SKILL.md`
          files, structure cache-friendly Messages API requests, and inspect multi-stage Claude
          agent architectures interactively.
        </p>
        <SectionNav section="build" />
      </div>

      <div className="mt-8">
        <BuilderPlayground />
      </div>

      <div className="mt-10">
        <WorkflowVisualizer
          title="Production Claude Agent Architecture Visualizer"
          subtitle="Click each architectural stage to inspect model routing, Skills/Hooks/MCP bindings, and deterministic verification gates."
          stages={AGENT_ARCHITECTURE_STAGES}
        />
      </div>

      <div className="mt-12">
        <RelatedVideosSection
          title="Watch Related Building & Architecture Sessions"
          videos={relatedVideos}
          isAuthenticated={Boolean(session?.user?.id)}
        />
      </div>
    </div>
  );
}
