"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Code2,
  Compass,
  Film,
  Globe,
  Plug,
  Sparkles,
  Terminal,
  Workflow,
} from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

type ExperienceLevel = "total-beginner" | "some-tech" | "software-dev" | "experienced-ai";

interface OnboardingGoal {
  id: string;
  label: string;
  description: string;
  icon: typeof Terminal;
  routeHref: string;
  routeLabel: string;
  marketlyHref: string;
  stepsByLevel: Record<ExperienceLevel, Array<{ id: string; title: string; detail: string }>>;
}

const ONBOARDING_GOALS: OnboardingGoal[] = [
  {
    id: "learn-claude-code",
    label: "Learn Claude Code",
    description: "Use Claude directly in your terminal to inspect repos, edit safely, and run tests.",
    icon: Terminal,
    routeHref: "/build/claude-code",
    routeLabel: "Open Claude Code Studio",
    marketlyHref: "/marketly?q=claude+code",
    stepsByLevel: {
      "total-beginner": [
        { id: "st-1", title: "Understand what Claude Code is", detail: "Learn how Claude reads files and asks permission before editing or running commands." },
        { id: "st-2", title: "Install CLI & run your first session", detail: "Run `npm install -g @anthropic-ai/claude-code && claude` inside a test folder." },
        { id: "st-3", title: "Create a simple CLAUDE.md note", detail: "Tell Claude your preferred language and how to run checks." },
        { id: "st-4", title: "Complete Course 1: Fundamentals", detail: "Follow the 8 beginner lessons in Claude Code Studio." },
      ],
      "some-tech": [
        { id: "st-1", title: "Configure CLAUDE.md & permissions", detail: "Set clear project rules and read-only vs edit permissions." },
        { id: "st-2", title: "Practice safe diff inspection", detail: "Ask Claude to plan edits first, then verify with `git diff`." },
        { id: "st-3", title: "Add your first MCP server", detail: "Connect PostgreSQL or GitHub via `.mcp.json`." },
      ],
      "software-dev": [
        { id: "st-1", title: "Wire Hooks & custom SKILL.md", detail: "Enforce deterministic lint/test gates with `PostToolUse` hooks." },
        { id: "st-2", title: "Run Workflow A: Build a Web App", detail: "Follow the 10-stage engineering blueprint end-to-end." },
        { id: "st-3", title: "Isolate research in subagents", detail: "Keep parent context sharp by delegating exploration." },
      ],
      "experienced-ai": [
        { id: "st-1", title: "Optimize prompt caching & subagent routing", detail: "Keep static instructions >= 1,024 tokens in prefix cache." },
        { id: "st-2", title: "Run headless CI/CD & Claude Code Review", detail: "Automate PR checks and security audits in GitHub Actions." },
        { id: "st-3", title: "Evaluate outputs with LangSmith", detail: "Track cost, latency, and guardrail pass rates." },
      ],
    },
  },
  {
    id: "build-websites-apps",
    label: "Build Websites / Apps",
    description: "Ship Next.js, React, TypeScript, and PostgreSQL web apps with guided stages.",
    icon: Globe,
    routeHref: "/build/app-web-development",
    routeLabel: "Open App & Web Studio",
    marketlyHref: "/marketly?q=nextjs",
    stepsByLevel: {
      "total-beginner": [
        { id: "wa-b1", title: "Define what your page does", detail: "Write a 3-sentence summary of who uses it and what problem it solves." },
        { id: "wa-b2", title: "Scaffold Next.js with Claude Code", detail: "Let Claude initialize the project and explain each folder." },
        { id: "wa-b3", title: "Test on mobile and desktop", detail: "Open localhost and verify no text overlaps or overflows." },
      ],
      "some-tech": [
        { id: "wa-s1", title: "Design database & routes together", detail: "Map your pages and API endpoints before writing UI." },
        { id: "wa-s2", title: "Use accessible shadcn/ui & Tailwind tokens", detail: "Keep light/dark contrast and keyboard focus visible." },
        { id: "wa-s3", title: "Verify with Playwright smoke tests", detail: "Check critical user flows automatically." },
      ],
      "software-dev": [
        { id: "wa-d1", title: "Implement Drizzle schema & Zod validation", detail: "Validate every API request on the server." },
        { id: "wa-d2", title: "Enforce Auth.js RBAC on protected routes", detail: "Return 401/403 cleanly for unauthorized requests." },
        { id: "wa-d3", title: "Run full production `next build`", detail: "Ensure zero TypeScript or lint errors." },
      ],
      "experienced-ai": [
        { id: "wa-e1", title: "Add hybrid pgvector + FTS search", detail: "Combine semantic embeddings with deterministic PostgreSQL FTS." },
        { id: "wa-e2", title: "Stream grounded AI responses with citations", detail: "Validate citation IDs against retrieved chunks." },
        { id: "wa-e3", title: "Instrument telemetry & rate limits", detail: "Protect endpoints with Redis-backed throttling." },
      ],
    },
  },
  {
    id: "build-ai-agents",
    label: "Build AI Agents",
    description: "Design stateful tool-calling agents, LangGraph workflows, and guardrails.",
    icon: Bot,
    routeHref: "/build/ai-agent-development",
    routeLabel: "Open AI Agent Studio",
    marketlyHref: "/discover?type=agent",
    stepsByLevel: {
      "total-beginner": [
        { id: "ag-b1", title: "Learn how agents differ from single prompts", detail: "Agents loop: observe -> plan -> call tool -> verify." },
        { id: "ag-b2", title: "Explore Beginner Agent Learning Path", detail: "Follow curated guides in Learn before writing code." },
        { id: "ag-b3", title: "Inspect a 4-stage agent graph", detail: "See how inputs, tools, and human approval connect." },
      ],
      "some-tech": [
        { id: "ag-s1", title: "Define typed agent state", detail: "Keep track of messages, retrieved docs, and step status." },
        { id: "ag-s2", title: "Add read-only MCP tools first", detail: "Start with safe read tools before granting write permissions." },
        { id: "ag-s3", title: "Add Human-in-the-Loop approval", detail: "Require explicit confirmation before external side effects." },
      ],
      "software-dev": [
        { id: "ag-d1", title: "Implement LangGraph state machine", detail: "Use explicit transitions, retries, and checkpointing." },
        { id: "ag-d2", title: "Enforce hard host-side guardrails", detail: "Validate URLs (SSRF) and tool allowlists in Python/TS." },
        { id: "ag-d3", title: "Trace runs in LangSmith", detail: "Inspect token usage, tool selection, and failures." },
      ],
      "experienced-ai": [
        { id: "ag-e1", title: "Separate LangGraph from A2A interoperability", detail: "Expose typed agent cards for cross-service delegation." },
        { id: "ag-e2", title: "Run reproducible evaluation datasets", detail: "Measure task completion, citation accuracy, and latency." },
        { id: "ag-e3", title: "Optimize model routing", detail: "Use Haiku for classification and Sonnet for synthesis." },
      ],
    },
  },
  {
    id: "create-videos-media",
    label: "Create Videos / Media",
    description: "Produce AI videos, 3D Blender scenes, storyboards, motion graphics, and audio.",
    icon: Film,
    routeHref: "/creative-studio",
    routeLabel: "Open Creative Studio",
    marketlyHref: "/marketly?q=blender",
    stepsByLevel: {
      "total-beginner": [
        { id: "cr-b1", title: "Pick a discipline in Creative Studio", detail: "Start with AI Video Generation, Filmmaking, or 3D & Blender." },
        { id: "cr-b2", title: "Turn a 1-paragraph idea into a shot list", detail: "Use Claude to structure scenes, camera framing, and narration." },
        { id: "cr-b3", title: "Follow the step-by-step stage checklist", detail: "Generate, review, and export cleanly." },
      ],
      "some-tech": [
        { id: "cr-s1", title: "Connect Blender MCP or FFmpeg workflows", detail: "Automate repetitive scene setup and audio normalization." },
        { id: "cr-s2", title: "Build reusable prompt & style guides", detail: "Keep visual continuity across shots." },
        { id: "cr-s3", title: "Review exported pacing & loudness", detail: "Verify frame rate and audio levels before publishing." },
      ],
      "software-dev": [
        { id: "cr-d1", title: "Script programmatic motion graphics with Remotion", detail: "Render React-driven animations from structured JSON." },
        { id: "cr-d2", title: "Drive Blender 3D scenes via Blender MCP", detail: "Generate procedural geometry, lighting, and camera keyframes." },
        { id: "cr-d3", title: "Automate multi-aspect social exports", detail: "Batch 16:9, 9:16, and captioned variants." },
      ],
      "experienced-ai": [
        { id: "cr-e1", title: "Build an end-to-end A/V production pipeline", detail: "Combine Claude planning, TTS, B-roll generation, and FFmpeg." },
        { id: "cr-e2", title: "Add asset verification & provenance tags", detail: "Mark AI-generated demonstrations transparently." },
        { id: "cr-e3", title: "Cache repeatable style prompts & templates", detail: "Minimize iteration cost across series." },
      ],
    },
  },
  {
    id: "automate-workflows",
    label: "Automate Workflows",
    description: "Connect n8n, webhooks, email triage, and browser QA with human approval.",
    icon: Workflow,
    routeHref: "/build/automation",
    routeLabel: "Open Automation Studio",
    marketlyHref: "/marketly?q=n8n",
    stepsByLevel: {
      "total-beginner": [
        { id: "au-b1", title: "Identify one repetitive weekly task", detail: "Pick email triage, intake forms, or report summaries." },
        { id: "au-b2", title: "Inspect the n8n Customer Support blueprint", detail: "See how triggers, Claude classification, and drafts connect." },
        { id: "au-b3", title: "Keep human review before sending", detail: "Start with draft-only mode to build confidence." },
      ],
      "some-tech": [
        { id: "au-s1", title: "Set up webhook & JSON schema validation", detail: "Ensure malformed payloads fail safely." },
        { id: "au-s2", title: "Connect Slack or email notifications", detail: "Route urgent items with clear source links." },
        { id: "au-s3", title: "Test idempotency on duplicate events", detail: "Prevent sending the same reply twice." },
      ],
      "software-dev": [
        { id: "au-d1", title: "Verify HMAC signatures on incoming webhooks", detail: "Reject unauthenticated requests immediately." },
        { id: "au-d2", title: "Add Redis retry queues & dead-letter alerts", detail: "Recover gracefully from transient API errors." },
        { id: "au-d3", title: "Audit every automated action", detail: "Store trace IDs and timestamps in PostgreSQL." },
      ],
      "experienced-ai": [
        { id: "au-e1", title: "Orchestrate multi-agent SLA escalation", detail: "Combine RAG policy lookup with HITL approval." },
        { id: "au-e2", title: "Benchmark Haiku triage vs Sonnet drafting", detail: "Measure cost per ticket and escalation accuracy." },
        { id: "au-e3", title: "Run automated Playwright QA gates", detail: "Verify downstream UI workflows end-to-end." },
      ],
    },
  },
  {
    id: "integrate-apis-mcp",
    label: "Integrate APIs / MCP",
    description: "Connect Claude safely to databases, GitHub, and internal APIs using MCP.",
    icon: Plug,
    routeHref: "/build/mcp-development",
    routeLabel: "Open MCP Studio",
    marketlyHref: "/discover?type=mcp",
    stepsByLevel: {
      "total-beginner": [
        { id: "mc-b1", title: "Learn what MCP (Model Context Protocol) is", detail: "Think of MCP as a standardized USB-C port for AI tools." },
        { id: "mc-b2", title: "Browse verified MCP servers in Marketly", detail: "Inspect official filesystem, GitHub, and Postgres servers." },
        { id: "mc-b3", title: "Add one read-only MCP server", detail: "Test querying live data safely." },
      ],
      "some-tech": [
        { id: "mc-s1", title: "Generate `.mcp.json` in Builder Utilities", detail: "Configure command, args, and env var placeholders." },
        { id: "mc-s2", title: "Test tool calls with MCP Inspector", detail: "Verify inputs and outputs before connecting Claude." },
        { id: "mc-s3", title: "Keep write tools disabled by default", detail: "Follow least-privilege access principles." },
      ],
      "software-dev": [
        { id: "mc-d1", title: "Build a custom FastMCP server", detail: "Define typed Pydantic/Zod input schemas for every tool." },
        { id: "mc-d2", title: "Add SSRF & read-only SQL guards", detail: "Validate external URLs and enforce transaction read-only." },
        { id: "mc-d3", title: "Write automated pytest/vitest tool tests", detail: "Verify error responses and timeout handling." },
      ],
      "experienced-ai": [
        { id: "mc-e1", title: "Expose Streamable HTTP MCP in production", detail: "Add bearer auth, rate limiting, and structured audit logs." },
        { id: "mc-e2", title: "Implement dynamic resource subscriptions", detail: "Stream live schema or doc updates cleanly." },
        { id: "mc-e3", title: "Evaluate tool selection accuracy", detail: "Ensure tool descriptions disambiguate cleanly." },
      ],
    },
  },
  {
    id: "understand-ai-prompting",
    label: "Understand AI & Prompting",
    description: "Master prompt structure, context engineering, model selection, and cost control.",
    icon: Sparkles,
    routeHref: "/mastery",
    routeLabel: "Open Mastery Hub",
    marketlyHref: "/learn",
    stepsByLevel: {
      "total-beginner": [
        { id: "pr-b1", title: "Learn Role + Context + Task + Output format", detail: "Give Claude clear examples instead of vague one-liners." },
        { id: "pr-b2", title: "Take a beginner Learn course", detail: "Use Goal Search in Learn to pick your best match." },
        { id: "pr-b3", title: "Practice verifying Claude's output", detail: "Ask for sources and check edge cases." },
      ],
      "some-tech": [
        { id: "pr-s1", title: "Structure prompts with XML tags", detail: "Separate instructions, context, and examples cleanly." },
        { id: "pr-s2", title: "Choose between Haiku, Sonnet, and Opus", detail: "Match model capability to task complexity." },
        { id: "pr-s3", title: "Avoid context overload", detail: "Keep only relevant files and specs in the conversation." },
      ],
      "software-dev": [
        { id: "pr-d1", title: "Implement Prompt Caching breakpoints", detail: "Cache static system prompts >= 1,024 tokens for 90% input savings." },
        { id: "pr-d2", title: "Enforce structured JSON outputs", detail: "Validate responses with Zod or Pydantic." },
        { id: "pr-d3", title: "Build soft & hard guardrails", detail: "Block prompt injection and unsupported claims." },
      ],
      "experienced-ai": [
        { id: "pr-e1", title: "Design evaluation datasets for regressions", detail: "Measure correctness, citation grounding, and token budgets." },
        { id: "pr-e2", title: "Implement semantic caching & dedup", detail: "Avoid paying twice for identical classification work." },
        { id: "pr-e3", title: "Audit per-feature AI unit economics", detail: "Track spend in PostgreSQL and LangSmith." },
      ],
    },
  },
  {
    id: "custom-objective",
    label: "Custom Objective",
    description: "Describe your own project or learning goal and get a tailored starting route.",
    icon: Code2,
    routeHref: "/learn",
    routeLabel: "Open Goal-Based Recommender",
    marketlyHref: "/marketly",
    stepsByLevel: {
      "total-beginner": [
        { id: "cu-b1", title: "Write your goal in plain language", detail: "Focus on the outcome you want rather than technical jargon." },
        { id: "cu-b2", title: "Run the Learn Goal Recommender", detail: "Get matched courses, tutorials, and starter paths." },
        { id: "cu-b3", title: "Start with one small verifiable milestone", detail: "Ship a minimal working piece before expanding." },
      ],
      "some-tech": [
        { id: "cu-s1", title: "Break your objective into 3 concrete stages", detail: "Input/context -> Claude processing -> Verification." },
        { id: "cu-s2", title: "Check Marketly for existing Skills or MCPs", detail: "Reuse verified building blocks first." },
        { id: "cu-s3", title: "Test with real data early", detail: "Validate assumptions against actual inputs." },
      ],
      "software-dev": [
        { id: "cu-d1", title: "Select the closest Build Studio", detail: "Pick Claude Code, Agent, RAG, API, or Automation." },
        { id: "cu-d2", title: "Write schema & test invariants first", detail: "Lock down contracts before generating implementation." },
        { id: "cu-d3", title: "Verify security & edge cases", detail: "Run typecheck, unit tests, and E2E checks." },
      ],
      "experienced-ai": [
        { id: "cu-e1", title: "Architect hybrid deterministic + LLM flow", detail: "Keep routing/validation deterministic and reasoning scoped." },
        { id: "cu-e2", title: "Instrument LangSmith & cost tracking", detail: "Measure latency, token spend, and grounding." },
        { id: "cu-e3", title: "Publish reusable Skill or MCP package", detail: "Share verified tooling back with your team." },
      ],
    },
  },
];

const EXPERIENCE_LEVELS: Array<{ id: ExperienceLevel; label: string; hint: string }> = [
  { id: "total-beginner", label: "Total beginner", hint: "New to Claude & coding concepts" },
  { id: "some-tech", label: "Some technical experience", hint: "Comfortable with basic tools/web" },
  { id: "software-dev", label: "Software developer", hint: "Writes code, Git, APIs, tests" },
  { id: "experienced-ai", label: "Experienced AI builder", hint: "Production RAG, Agents, Evals" },
];

const LOCAL_STORAGE_KEY = "atlas-onboarding-v1";

export function NewToClaudeOnboarding({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [goalId, setGoalId] = useState<string>("learn-claude-code");
  const [customObjective, setCustomObjective] = useState<string>("");
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>("total-beginner");
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "local">("idle");

  useEffect(() => {
    let active = true;

    async function loadInitial() {
      try {
        const localRaw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
        if (localRaw && active) {
          const parsed = JSON.parse(localRaw);
          if (typeof parsed.goalId === "string") setGoalId(parsed.goalId);
          if (typeof parsed.customObjective === "string") setCustomObjective(parsed.customObjective);
          if (typeof parsed.experienceLevel === "string") setExperienceLevel(parsed.experienceLevel);
          if (Array.isArray(parsed.completedSteps)) setCompletedSteps(parsed.completedSteps);
        }
      } catch {
        // ignore localStorage errors
      }

      if (isAuthenticated) {
        try {
          const res = await fetch("/api/onboarding");
          if (res.ok && active) {
            const data = await res.json();
            if (data.onboarding) {
              if (typeof data.onboarding.goalId === "string") setGoalId(data.onboarding.goalId);
              if (typeof data.onboarding.customObjective === "string")
                setCustomObjective(data.onboarding.customObjective);
              if (typeof data.onboarding.experienceLevel === "string")
                setExperienceLevel(data.onboarding.experienceLevel);
              if (Array.isArray(data.onboarding.completedSteps))
                setCompletedSteps(data.onboarding.completedSteps);
              setSaveStatus("saved");
            }
          }
        } catch {
          // ignore network errors
        }
      }
    }

    loadInitial();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  async function persistState(next: {
    goalId: string;
    customObjective: string;
    experienceLevel: ExperienceLevel;
    completedSteps: string[];
  }) {
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
      setSaveStatus("local");
    } catch {
      // ignore
    }

    if (isAuthenticated) {
      setSaveStatus("saving");
      try {
        const res = await fetch("/api/onboarding", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(next),
        });
        if (res.ok) {
          const data = await res.json();
          setSaveStatus(data.status === "saved" ? "saved" : "local");
        }
      } catch {
        setSaveStatus("local");
      }
    }
  }

  const activeGoal = ONBOARDING_GOALS.find((g) => g.id === goalId) ?? ONBOARDING_GOALS[0];
  const steps = activeGoal.stepsByLevel[experienceLevel];

  function handleSelectGoal(id: string) {
    setGoalId(id);
    void persistState({ goalId: id, customObjective, experienceLevel, completedSteps });
  }

  function handleSelectLevel(lvl: ExperienceLevel) {
    setExperienceLevel(lvl);
    void persistState({ goalId, customObjective, experienceLevel: lvl, completedSteps });
  }

  function toggleStep(stepId: string) {
    const nextSteps = completedSteps.includes(stepId)
      ? completedSteps.filter((s) => s !== stepId)
      : [...completedSteps, stepId];
    setCompletedSteps(nextSteps);
    void persistState({ goalId, customObjective, experienceLevel, completedSteps: nextSteps });
  }

  const doneCount = steps.filter((s) => completedSteps.includes(s.id)).length;

  return (
    <Card id="onboarding" className="border-terracotta/30 p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-edge pb-5">
        <div>
          <Badge tone="terracotta">
            <Compass className="mr-1 inline h-3 w-3" /> Guided Starting Point
          </Badge>
          <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink sm:text-3xl">
            New to Claude? Build Your Personalized Path
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            No account required to explore. Choose your goal and experience level to get a
            progressive, step-by-step route into Claude Atlas.
          </p>
        </div>
        <div className="text-right">
          {saveStatus === "saved" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sage-soft px-3 py-1 text-xs font-medium text-sage">
              <CheckCircle2 className="h-3.5 w-3.5" /> Saved to your account
            </span>
          )}
          {saveStatus === "local" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-3 py-1 text-xs font-medium text-ink-muted">
              Progress saved in browser
            </span>
          )}
          {!isAuthenticated && (
            <p className="mt-1.5 text-[11px] text-ink-subtle">
              <Link href="/auth/signin" className="font-semibold text-terracotta hover:underline">
                Sign in
              </Link>{" "}
              to sync progress across devices.
            </p>
          )}
        </div>
      </div>

      {/* Step 1: Goal Selection */}
      <div className="mt-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-terracotta">
          Step 1 · What do you want to achieve with Claude?
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {ONBOARDING_GOALS.map((goal) => {
            const Icon = goal.icon;
            const selected = goal.id === goalId;
            return (
              <button
                key={goal.id}
                type="button"
                onClick={() => handleSelectGoal(goal.id)}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-3.5 text-left transition",
                  selected
                    ? "border-terracotta bg-terracotta-soft/25"
                    : "border-edge bg-surface hover:border-terracotta/50",
                )}
              >
                <Icon
                  className={cn(
                    "mt-0.5 h-5 w-5 shrink-0",
                    selected ? "text-terracotta" : "text-ink-muted",
                  )}
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">{goal.label}</p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-ink-muted">
                    {goal.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {goalId === "custom-objective" && (
          <div className="mt-3">
            <label htmlFor="custom-objective-input" className="sr-only">
              Describe your custom objective
            </label>
            <input
              id="custom-objective-input"
              type="text"
              value={customObjective}
              onChange={(e) => setCustomObjective(e.target.value)}
              onBlur={() =>
                void persistState({ goalId, customObjective, experienceLevel, completedSteps })
              }
              placeholder="e.g., Build a local PDF invoice parser with Claude and PostgreSQL..."
              className="w-full rounded-lg border border-edge bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-terracotta focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Step 2: Experience Level */}
      <div className="mt-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-terracotta">
          Step 2 · How much experience do you have?
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {EXPERIENCE_LEVELS.map((lvl) => {
            const selected = lvl.id === experienceLevel;
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => handleSelectLevel(lvl.id)}
                className={cn(
                  "rounded-xl border px-4 py-3 text-left transition",
                  selected
                    ? "border-terracotta bg-terracotta-soft/25"
                    : "border-edge bg-surface hover:border-terracotta/50",
                )}
              >
                <p className="text-sm font-semibold text-ink">{lvl.label}</p>
                <p className="mt-0.5 text-[11px] text-ink-muted">{lvl.hint}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 3: Personalized Progressive Route */}
      <div className="mt-6 rounded-2xl border border-edge bg-surface-muted/30 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-terracotta">
              Step 3 · Your Personalized Route ({doneCount}/{steps.length} done)
            </p>
            <h3 className="font-editorial mt-1 text-lg font-semibold text-ink">
              {activeGoal.label} —{" "}
              {EXPERIENCE_LEVELS.find((l) => l.id === experienceLevel)?.label}
            </h3>
            {goalId === "custom-objective" && customObjective.trim() && (
              <p className="mt-1 text-xs italic text-ink-muted">
                Goal: &ldquo;{customObjective.trim()}&rdquo;
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={
                goalId === "custom-objective" && customObjective.trim()
                  ? `/learn?goal=${encodeURIComponent(customObjective.trim())}`
                  : activeGoal.routeHref
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-terracotta px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-terracotta-dark"
            >
              {activeGoal.routeLabel} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href={activeGoal.marketlyHref}
              className="inline-flex items-center gap-1.5 rounded-lg border border-edge bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-terracotta"
            >
              Browse Marketly Tools
            </Link>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {steps.map((step) => {
            const done = completedSteps.includes(step.id);
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => toggleStep(step.id)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition",
                  done
                    ? "border-terracotta/40 bg-terracotta-soft/15"
                    : "border-edge bg-surface hover:border-terracotta/40",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition",
                    done
                      ? "border-terracotta bg-terracotta text-white"
                      : "border-edge bg-surface-muted text-transparent",
                  )}
                >
                  <Check className="h-3 w-3" />
                </span>
                <div>
                  <p className={cn("text-sm font-semibold text-ink", done && "line-through opacity-75")}>
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">{step.detail}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
