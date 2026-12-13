"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Copy,
  Info,
  Send,
  Sparkles,
  Terminal,
} from "lucide-react";
import { AlertBanner, Badge, Card } from "@/components/ui/primitives";
import {
  buildClaudeAutomationPrompt,
  type AutomationBlueprint,
} from "@/lib/automation-blueprints-types";

const GUIDED_WORKFLOW_STEPS = [
  { step: 1, title: "Understand Requirements", desc: "Confirm trigger frequency, throughput, and SLA." },
  { step: 2, title: "Generate Architecture", desc: "Lay out nodes, state transitions, and queues." },
  { step: 3, title: "Select Integrations", desc: "Wire verified Marketly tools, connectors, & MCPs." },
  { step: 4, title: "Generate Code", desc: "Produce typed handlers, schemas, and node configs." },
  { step: 5, title: "Secure Credentials", desc: "Isolate keys in env vars or secret vaults." },
  { step: 6, title: "Test the Workflow", desc: "Verify idempotency, retries, and edge cases." },
  { step: 7, title: "Debug Errors", desc: "Inspect failed payloads and trace logs." },
  { step: 8, title: "Deploy Automation", desc: "Ship with healthchecks and audit logging." },
];

export function BuildWithClaudeSection({
  blueprint,
}: {
  blueprint: AutomationBlueprint;
}) {
  const [targetStack, setTargetStack] = useState(
    blueprint.claudeBuildConfig.recommendedModels,
  );
  const [environmentNotes, setEnvironmentNotes] = useState("");
  const [generatedPrompt, setGeneratedPrompt] = useState<string>(() =>
    buildClaudeAutomationPrompt(blueprint),
  );
  const [showPromptPanel, setShowPromptPanel] = useState(false);
  const [copied, setCopied] = useState(false);

  const [assistantLoading, setAssistantLoading] = useState(false);
  const [assistantAnswer, setAssistantAnswer] = useState<string | null>(null);
  const [assistantError, setAssistantError] = useState<string | null>(null);

  function handleGeneratePrompt() {
    const prompt = buildClaudeAutomationPrompt(blueprint, {
      targetStack,
      environmentNotes,
    });
    setGeneratedPrompt(prompt);
    setShowPromptPanel(true);
    setCopied(false);
  }

  async function handleCopyPrompt() {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  async function handleAskAtlasAssistant() {
    setAssistantLoading(true);
    setAssistantError(null);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `Help me build the "${blueprint.title}" automation (${blueprint.tagline}). Summarize the key architecture boundaries, required tools (${blueprint.requiredTools.map((t) => t.name).join(", ")}), security controls, and first implementation step for stack: ${targetStack}.`,
          source_type_filter: null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAssistantError(
          data?.detail?.message ??
            data?.error ??
            `GenAI Assistant returned HTTP ${res.status}. Copy the generated prompt above to run directly in Claude Code or Claude.ai.`,
        );
        setAssistantAnswer(null);
        return;
      }
      setAssistantAnswer(data.answer ?? "No response returned.");
    } catch {
      setAssistantError(
        "The live RAG Assistant backend is currently offline in this environment. Copy the generated build prompt above to use directly in Claude Code, Claude Desktop, or Claude.ai.",
      );
    } finally {
      setAssistantLoading(false);
    }
  }

  return (
    <Card className="border-accent-border/70 p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <Badge tone="terracotta">
            <Sparkles className="mr-1 inline h-3 w-3" aria-hidden="true" />
            Claude Automation Builder
          </Badge>
          <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink sm:text-3xl">
            Build This Automation with Claude
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            {blueprint.claudeBuildConfig.howClaudeHelps}
          </p>
        </div>

        <button
          type="button"
          onClick={handleGeneratePrompt}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover cursor-pointer"
        >
          <Terminal className="h-4 w-4" aria-hidden="true" />
          Generate Build Instructions with Claude
        </button>
      </div>

      {/* 8-Step Guided Build Lifecycle */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {GUIDED_WORKFLOW_STEPS.map((item) => (
          <div
            key={item.step}
            className="rounded-xl border border-edge bg-surface-secondary p-3.5"
          >
            <span className="font-mono-code text-[11px] font-semibold text-accent-text">
              Step 0{item.step}
            </span>
            <p className="mt-1 text-xs font-semibold text-ink">{item.title}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">{item.desc}</p>
          </div>
        ))}
      </div>

      {/* Explicit Capability Boundary Callout */}
      <div className="mt-5 rounded-xl border border-edge bg-surface-secondary/70 p-4 text-xs leading-relaxed text-ink-muted">
        <p className="flex items-center gap-1.5 font-semibold text-ink">
          <Info className="h-4 w-4 text-accent-text" aria-hidden="true" />
          What Claude Atlas Does vs. Your Runtime Infrastructure
        </p>
        <div className="mt-2 grid gap-3 md:grid-cols-3">
          <div className="rounded-lg border border-edge bg-surface p-3">
            <p className="font-semibold text-ink">1. Instruction Generation</p>
            <p className="mt-1">
              Assembles an automation-specific blueprint prompt covering prerequisites, security
              boundaries, and step-by-step setup.
            </p>
          </div>
          <div className="rounded-lg border border-edge bg-surface p-3">
            <p className="font-semibold text-ink">2. Code &amp; Schema Generation</p>
            <p className="mt-1">
              Paste the generated prompt into Claude Code or Claude.ai to generate tailored handlers,
              Zod/Pydantic schemas, and tests.
            </p>
          </div>
          <div className="rounded-lg border border-edge bg-surface p-3">
            <p className="font-semibold text-ink">3. Live Execution</p>
            <p className="mt-1">
              Actual runtime execution happens in your own n8n, Node/Python server, or Redis
              worker using your secured API credentials—never blindly inside the browser.
            </p>
          </div>
        </div>
      </div>

      {/* Optional Customization Controls */}
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div>
          <label
            htmlFor="claude-target-stack"
            className="block text-xs font-semibold text-ink"
          >
            Target Stack / Model Preference
          </label>
          <select
            id="claude-target-stack"
            value={targetStack}
            onChange={(e) => setTargetStack(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-edge bg-surface px-3 text-xs text-ink focus:border-accent focus:outline-none"
          >
            <option value={blueprint.claudeBuildConfig.recommendedModels}>
              Recommended: {blueprint.claudeBuildConfig.recommendedModels}
            </option>
            <option value="TypeScript + Next.js App Router + Drizzle + Redis">
              TypeScript + Next.js App Router + Drizzle + Redis
            </option>
            <option value="Python 3.11 + FastAPI + Pydantic v2 + PostgreSQL">
              Python 3.11 + FastAPI + Pydantic v2 + PostgreSQL
            </option>
            <option value="n8n Self-Hosted + HTTP Nodes + PostgreSQL">
              n8n Self-Hosted + HTTP Nodes + PostgreSQL
            </option>
          </select>
        </div>

        <div>
          <label
            htmlFor="claude-env-notes"
            className="block text-xs font-semibold text-ink"
          >
            Your Environment / Hosting Notes (Optional)
          </label>
          <input
            id="claude-env-notes"
            type="text"
            value={environmentNotes}
            onChange={(e) => setEnvironmentNotes(e.target.value)}
            placeholder="e.g., Deploying on Railway with Neon Postgres and Slack notifications"
            className="mt-1.5 h-10 w-full rounded-lg border border-edge bg-surface px-3 text-xs text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {/* Generated Prompt Workspace */}
      {showPromptPanel && (
        <div className="mt-5 space-y-3 rounded-xl border border-edge bg-code p-4 text-code-ink">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <p className="text-xs font-semibold text-[#F5F5F2]">
                Tailored Claude Build Prompt — {blueprint.title}
              </p>
              <p className="text-[11px] text-[#B5B3AD]">
                Copy this prompt into Claude Code, Claude Desktop, or Claude.ai to generate your
                implementation.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 text-xs font-semibold text-on-accent hover:bg-accent-hover cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Copied Prompt
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy Prompt
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={assistantLoading}
                onClick={handleAskAtlasAssistant}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 text-xs font-medium text-[#F5F5F2] hover:bg-white/10 disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                {assistantLoading ? "Querying Assistant..." : "Ask Atlas Assistant"}
              </button>
            </div>
          </div>

          <pre className="font-mono-code max-h-96 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed text-code-ink">
            <code>{generatedPrompt}</code>
          </pre>

          {assistantError && (
            <AlertBanner tone="warning" className="p-3 text-xs">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p>{assistantError}</p>
                  <Link href="/assistant" className="mt-1 inline-block font-semibold underline">
                    Open full RAG Assistant workspace &rarr;
                  </Link>
                </div>
              </div>
            </AlertBanner>
          )}

          {assistantAnswer && (
            <div className="rounded-lg border border-white/15 bg-white/5 p-4 text-xs leading-relaxed text-[#F5F5F2]">
              <p className="mb-2 font-semibold text-[#E68B6A]">
                Claude Atlas RAG Assistant Guidance
              </p>
              <div className="whitespace-pre-wrap">{assistantAnswer}</div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
