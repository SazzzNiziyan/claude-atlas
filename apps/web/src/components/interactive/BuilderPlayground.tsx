"use client";

import { useState } from "react";
import { Code2, Plug, ShieldAlert, Sparkles } from "lucide-react";
import { TokenCostCalculator } from "@/components/mastery/TokenCostCalculator";
import { CodeBlock } from "@/components/ui/code-block";
import { AlertBanner, Badge, Card, Input, Select, Textarea } from "@/components/ui/primitives";

type TabId = "mcp" | "skill" | "api";

export function BuilderPlayground() {
  const [activeTab, setActiveTab] = useState<TabId>("mcp");

  // MCP Generator State
  const [serverName, setServerName] = useState("postgres-readonly");
  const [transport, setTransport] = useState<"stdio" | "http">("stdio");
  const [command, setCommand] = useState("npx");
  const [argsText, setArgsText] = useState("-y @modelcontextprotocol/server-postgres");
  const [remoteUrl, setRemoteUrl] = useState("https://mcp.example.com/mcp");
  const [envKey, setEnvKey] = useState("READONLY_DB_URL");

  // Skill Generator State
  const [skillName, setSkillName] = useState("repo-security-audit");
  const [skillDesc, setSkillDesc] = useState(
    "Audit SQL queries, auth boundaries, and SSRF controls before merging pull requests.",
  );
  const [allowedTools, setAllowedTools] = useState("Read, Grep, Glob");
  const [skillStep, setSkillStep] = useState(
    "1. Inspect database queries and verify parameterized bindings.\n2. Confirm route handlers validate inputs with Zod.\n3. Run lint and unit tests before reporting completion.",
  );

  // API Playground Request State
  const [apiModel, setApiModel] = useState("claude-sonnet-4-5");
  const [systemPrefix, setSystemPrefix] = useState(
    "You are a concise code reviewer. Return JSON matching the review schema.",
  );
  const [userPrompt, setUserPrompt] = useState(
    "Audit this Next.js route handler for SSRF and authentication boundaries.",
  );
  const [usePromptCache, setUsePromptCache] = useState(true);

  const safeServerSlug = serverName.trim().replace(/[^a-zA-Z0-9_-]/g, "-") || "custom-mcp";
  const mcpConfigObj =
    transport === "stdio"
      ? {
          mcpServers: {
            [safeServerSlug]: {
              command: command.trim() || "npx",
              args: argsText.split(/\s+/).filter(Boolean),
              ...(envKey.trim()
                ? { env: { [envKey.trim()]: "${" + envKey.trim() + "}" } }
                : {}),
            },
          },
        }
      : {
          mcpServers: {
            [safeServerSlug]: {
              type: "http",
              url: remoteUrl.trim(),
            },
          },
        };

  const skillMarkdown = `---
name: ${skillName.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-") || "custom-skill"}
description: ${skillDesc.trim()}
allowed-tools: ${allowedTools.trim()}
---

# ${skillName.trim()}

## Procedure
${skillStep.trim()}
`;

  const apiPayload = {
    model: apiModel,
    max_tokens: 1024,
    temperature: 0.2,
    system: usePromptCache
      ? [
          {
            type: "text",
            text: systemPrefix,
            cache_control: { type: "ephemeral" },
          },
        ]
      : systemPrefix,
    messages: [{ role: "user", content: userPrompt }],
  };

  return (
    <div className="space-y-6">
      <AlertBanner tone="info">
        <strong>Client-Side Utility Only:</strong> Generates copy-ready configurations,{" "}
        <code>SKILL.md</code> scaffolds, and official Messages API request snippets without
        making live billed API calls.
      </AlertBanner>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Builder utilities">
        {[
          { id: "mcp" as const, label: "MCP Config Generator", icon: Plug },
          { id: "skill" as const, label: "SKILL.md Structure Explorer", icon: Sparkles },
          { id: "api" as const, label: "API Snippet & Cost Estimator", icon: Code2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "border-accent bg-accent text-on-accent"
                  : "border-edge bg-surface text-ink-muted hover:text-ink"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "mcp" && (
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <Badge tone="terracotta">MCP Schema Builder</Badge>
              <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink">
                Generate `.mcp.json` / Claude Desktop Server Config
              </h2>
            </div>
            <Badge tone="verified">
              <ShieldAlert className="h-3 w-3" aria-hidden="true" />
              Env Vars Stay Referenced via ${"{VAR}"}
            </Badge>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="text-xs font-medium text-ink-muted">
              Server Key Name
              <Input
                value={serverName}
                onChange={(e) => setServerName(e.target.value)}
                className="mt-1"
              />
            </label>
            <label className="text-xs font-medium text-ink-muted">
              Transport Type
              <Select
                value={transport}
                onChange={(e) => setTransport(e.target.value as "stdio" | "http")}
                className="mt-1 w-full"
              >
                <option value="stdio">stdio (local subprocess)</option>
                <option value="http">http (Streamable HTTP remote server)</option>
              </Select>
            </label>

            {transport === "stdio" ? (
              <>
                <label className="text-xs font-medium text-ink-muted">
                  Executable Command
                  <Input
                    value={command}
                    onChange={(e) => setCommand(e.target.value)}
                    className="mt-1"
                  />
                </label>
                <label className="text-xs font-medium text-ink-muted">
                  Arguments (space-separated)
                  <Input
                    value={argsText}
                    onChange={(e) => setArgsText(e.target.value)}
                    className="mt-1"
                  />
                </label>
                <label className="text-xs font-medium text-ink-muted md:col-span-2">
                  Secret Environment Variable Reference (never paste raw keys)
                  <Input
                    value={envKey}
                    onChange={(e) => setEnvKey(e.target.value)}
                    className="mt-1"
                  />
                </label>
              </>
            ) : (
              <label className="text-xs font-medium text-ink-muted md:col-span-2">
                HTTPS Endpoint URL
                <Input
                  value={remoteUrl}
                  onChange={(e) => setRemoteUrl(e.target.value)}
                  className="mt-1"
                />
              </label>
            )}
          </div>

          <div className="mt-5">
            <CodeBlock
              code={JSON.stringify(mcpConfigObj, null, 2)}
              label=".mcp.json"
            />
          </div>
        </Card>
      )}

      {activeTab === "skill" && (
        <Card className="p-6">
          <Badge tone="terracotta">Agent Skills Standard</Badge>
          <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink">
            Interactive `SKILL.md` Anatomy &amp; Frontmatter Explorer
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Agent Skills load YAML frontmatter first for discovery (~100 tokens) and only pull
            full Markdown procedures when relevant.
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="text-xs font-medium text-ink-muted">
              Skill Slug (`name`)
              <Input
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                className="mt-1"
              />
            </label>
            <label className="text-xs font-medium text-ink-muted">
              Scoped Tools (`allowed-tools`)
              <Input
                value={skillAllowedOrFallback(allowedTools)}
                onChange={(e) => setAllowedTools(e.target.value)}
                className="mt-1"
              />
            </label>
            <label className="text-xs font-medium text-ink-muted md:col-span-2">
              Trigger Description
              <Input
                value={skillDesc}
                onChange={(e) => setSkillDesc(e.target.value)}
                className="mt-1"
              />
            </label>
            <label className="text-xs font-medium text-ink-muted md:col-span-2">
              Deterministic Procedure Steps
              <Textarea
                rows={4}
                value={skillStep}
                onChange={(e) => setSkillStep(e.target.value)}
                className="mt-1"
              />
            </label>
          </div>

          <div className="mt-5">
            <CodeBlock code={skillMarkdown} label="SKILL.md" />
          </div>
        </Card>
      )}

      {activeTab === "api" && (
        <div className="space-y-6">
          <Card className="p-6">
            <Badge tone="terracotta">Messages API Request Builder</Badge>
            <h2 className="font-editorial mt-2 text-2xl font-semibold text-ink">
              Structured Request &amp; Prompt Caching Preview
            </h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <label className="text-xs font-medium text-ink-muted">
                Model ID
                <Select
                  value={apiModel}
                  onChange={(e) => setApiModel(e.target.value)}
                  className="mt-1 w-full"
                >
                  <option value="claude-sonnet-4-5">claude-sonnet-4-5</option>
                  <option value="claude-haiku-4-5">claude-haiku-4-5</option>
                  <option value="claude-opus-4-1">claude-opus-4-1</option>
                </Select>
              </label>
              <label className="flex items-center gap-2 pt-5 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={usePromptCache}
                  onChange={(e) => setUsePromptCache(e.target.checked)}
                  className="accent-[var(--accent-solid)]"
                />
                Add `cache_control: {`type: "ephemeral"`}` breakpoint
              </label>
              <label className="text-xs font-medium text-ink-muted md:col-span-2">
                Static System Prefix
                <Textarea
                  rows={2}
                  value={systemPrefix}
                  onChange={(e) => setSystemPrefix(e.target.value)}
                  className="mt-1"
                />
              </label>
              <label className="text-xs font-medium text-ink-muted md:col-span-2">
                Dynamic User Prompt
                <Textarea
                  rows={2}
                  value={userPrompt}
                  onChange={(e) => setUserPrompt(e.target.value)}
                  className="mt-1"
                />
              </label>
            </div>
            <div className="mt-5">
              <CodeBlock code={JSON.stringify(apiPayload, null, 2)} label="POST /v1/messages JSON" />
            </div>
          </Card>

          <TokenCostCalculator />
        </div>
      )}
    </div>
  );
}

function skillAllowedOrFallback(val: string): string {
  return val;
}
