"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Play, RefreshCw, Search, ShieldAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertBanner, Badge, Card, Input, Select } from "@/components/ui/primitives";
import type { CatalogSource } from "@/lib/catalog";

interface QueueItem {
  id: string;
  queueType: string;
  candidateTitle: string;
  status: string;
  evidence: Record<string, unknown>;
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  username: string;
  roleSlug: string;
}

interface AdminVideoRow {
  id: string;
  youtubeVideoId: string;
  title: string;
  difficulty: string;
  availabilityStatus: string;
  reviewStatus: string;
  publicationStatus: string;
}

interface AdminTutorialOption {
  id: string;
  title: string;
}

interface AdminToolMergeOption {
  id: string;
  name: string;
  slug: string;
}

export function AdminConsoleClient({
  queueItems,
  usersList,
  videosList = [],
  tutorialsOptions = [],
  sourcesList = [],
  toolMergeOptions = [],
  initialDailyBudget = 25,
  initialMaxOutputTokens = 2048,
}: {
  queueItems: QueueItem[];
  usersList: UserRow[];
  videosList?: AdminVideoRow[];
  tutorialsOptions?: AdminTutorialOption[];
  sourcesList?: CatalogSource[];
  toolMergeOptions?: AdminToolMergeOption[];
  initialDailyBudget?: number;
  initialMaxOutputTokens?: number;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("Model Context Protocol servers");
  const [candidateUrl, setCandidateUrl] = useState("https://github.com/modelcontextprotocol/servers");
  const [videoQuery, setVideoQuery] = useState("Claude Code MCP");
  const [videoUrl, setVideoUrl] = useState("");
  const [newSourceName, setNewSourceName] = useState("");
  const [newSourceUrl, setNewSourceUrl] = useState("");
  const [newSourceType, setNewSourceType] = useState("registry");
  const [newSourceFreq, setNewSourceFreq] = useState("weekly");
  const [dupToolId, setDupToolId] = useState("");
  const [primaryToolId, setPrimaryToolId] = useState("");
  const [sourceSearch, setSourceSearch] = useState("");
  const [queueFilter, setQueueFilter] = useState("all");
  const [dailyBudget, setDailyBudget] = useState(initialDailyBudget);
  const [maxOutputTokens, setMaxOutputTokens] = useState(initialMaxOutputTokens);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const filteredSources = sourceSearch.trim()
    ? sourcesList.filter(
        (s) =>
          s.name.toLowerCase().includes(sourceSearch.toLowerCase()) ||
          s.baseUrl.toLowerCase().includes(sourceSearch.toLowerCase()),
      )
    : sourcesList;

  const filteredQueue =
    queueFilter === "all"
      ? queueItems
      : queueItems.filter((item) => item.status === queueFilter);

  async function triggerDiscovery(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    const res = await fetch("/api/admin/discovery", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, candidateUrl }),
    });
    const data = await res.json();
    setBusy(false);
    setStatusMsg(
      res.ok
        ? `Discovery run ${data.thread_id}: status=${data.status}`
        : `Discovery error: ${data.error ?? JSON.stringify(data)}`,
    );
    router.refresh();
  }

  async function decideQueue(queueId: string, decision: "approved" | "rejected") {
    setBusy(true);
    const res = await fetch("/api/admin/review-queue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        queueId,
        decision,
        notes: `Admin decision: ${decision}`,
      }),
    });
    const data = await res.json();
    setBusy(false);
    setStatusMsg(res.ok ? `Queue item ${decision}.` : `Failed: ${data.error}`);
    router.refresh();
  }

  async function runEvals() {
    setBusy(true);
    const res = await fetch("/api/admin/evals", { method: "POST" });
    const data = await res.json();
    setBusy(false);
    setStatusMsg(
      res.ok
        ? `Evaluation baseline completed: ${data.passed}/${data.total} metrics passed.`
        : `Evals error: ${data.error}`,
    );
    router.refresh();
  }

  async function updateUserRole(userId: string, roleSlug: string) {
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, roleSlug }),
    });
    setStatusMsg(res.ok ? "Updated user role." : "Role update failed.");
    router.refresh();
  }

  async function discoverVideos(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/admin/videos/discover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: videoQuery, youtubeUrl: videoUrl }),
    });
    const data = await res.json();
    setBusy(false);
    setStatusMsg(
      res.ok
        ? `YouTube discovery (${data.provider}): ${data.discovered_count} new pending review, ${data.duplicate_count} duplicates skipped.`
        : `Video discovery error: ${data.error ?? "failed"}`,
    );
    router.refresh();
  }

  async function manageVideo(payload: Record<string, unknown>) {
    setBusy(true);
    const res = await fetch("/api/admin/videos/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    setBusy(false);
    setStatusMsg(
      res.ok
        ? `Video action '${String(payload.action)}' completed.`
        : `Video action error: ${data.error ?? "failed"}`,
    );
    router.refresh();
  }

  async function manageSource(payload: Record<string, unknown>) {
    setBusy(true);
    const res = await fetch("/api/admin/sources", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    setBusy(false);
    setStatusMsg(
      res.ok
        ? `Source action '${String(payload.action)}' completed (${JSON.stringify(data).slice(0, 120)}).`
        : `Source error: ${data.error ?? "failed"}`,
    );
    router.refresh();
  }

  async function addExternalSource(e: React.FormEvent) {
    e.preventDefault();
    await manageSource({
      action: "add_source",
      name: newSourceName,
      baseUrl: newSourceUrl,
      sourceType: newSourceType,
      discoveryFrequency: newSourceFreq,
    });
    setNewSourceName("");
    setNewSourceUrl("");
  }

  async function saveBudgetSettings(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key: "ai_budget_controls",
        value: {
          dailyBudgetUsd: dailyBudget,
          maxOutputTokens,
          maxContextTokens: 12000,
          semanticCacheTtlSeconds: 3600,
        },
        description: "Global daily spend ceiling and output token limits.",
      }),
    });
    setBusy(false);
    setStatusMsg(res.ok ? "Saved system AI budget settings." : "Failed to save settings.");
    router.refresh();
  }

  return (
    <div className="space-y-8">
      {statusMsg && <AlertBanner tone="info">{statusMsg}</AlertBanner>}

      {/* Automated Discovery Trigger */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-ink">
              LangGraph Discovery &amp; Evaluation Controls
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Discoveries enforce SSRF allowlists and always pause at the Human Approval queue.
            </p>
          </div>
          <Button type="button" variant="secondary" onClick={runEvals} disabled={busy}>
            <Play className="h-4 w-4" aria-hidden="true" />
            Run Reproducible Evals
          </Button>
        </div>

        <form onSubmit={triggerDiscovery} className="mt-4 grid gap-3 md:grid-cols-5">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Discovery query"
            className="md:col-span-2"
            required
          />
          <Input
            type="url"
            value={candidateUrl}
            onChange={(e) => setCandidateUrl(e.target.value)}
            placeholder="https://github.com/..."
            className="md:col-span-2"
            required
          />
          <Button type="submit" disabled={busy}>
            Run Discovery
          </Button>
        </form>
      </Card>

      {/* External Ecosystem Sources & Coverage */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-ink">
              External Ecosystem Sources &amp; Coverage ({filteredSources.length}/{sourcesList.length})
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Robots.txt-compliant discovery coverage across official Anthropic sources and community registries.
              AI-discovered items queue for human approval and never auto-publish.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
              <Input
                value={sourceSearch}
                onChange={(e) => setSourceSearch(e.target.value)}
                placeholder="Filter sources..."
                aria-label="Filter external sources"
                className="h-9 w-48 pl-8 text-xs"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void manageSource({ action: "refresh_scheduled", force: false })}
              disabled={busy}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Run Scheduled Refresh
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void manageSource({ action: "verify_links", limit: 25, staleDays: 30 })}
              disabled={busy}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Verify Published Links
            </Button>
          </div>
        </div>

        <form onSubmit={addExternalSource} className="mt-4 grid gap-3 md:grid-cols-6">
          <Input
            value={newSourceName}
            onChange={(e) => setNewSourceName(e.target.value)}
            placeholder="Source Name (e.g. Official Docs)"
            required
          />
          <Input
            type="url"
            value={newSourceUrl}
            onChange={(e) => setNewSourceUrl(e.target.value)}
            placeholder="https://..."
            className="md:col-span-2"
            required
          />
          <Select
            value={newSourceType}
            onChange={(e) => setNewSourceType(e.target.value)}
            aria-label="Source type"
          >
            <option value="registry">Registry</option>
            <option value="github">GitHub</option>
            <option value="docs">Documentation</option>
            <option value="npm">npm</option>
            <option value="pypi">PyPI</option>
          </Select>
          <Select
            value={newSourceFreq}
            onChange={(e) => setNewSourceFreq(e.target.value)}
            aria-label="Discovery frequency"
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="manual">Manual</option>
          </Select>
          <Button type="submit" disabled={busy}>
            Add Source
          </Button>
        </form>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-edge text-ink-subtle">
              <tr>
                <th className="py-2 pr-3">Source</th>
                <th className="py-2 pr-3">Pipeline Counts</th>
                <th className="py-2 pr-3">Link Health &amp; Quota</th>
                <th className="py-2 pr-3">Status &amp; Restrictions</th>
                <th className="py-2 pr-3">Last Sync</th>
                <th className="py-2">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-edge">
              {filteredSources.map((src) => {
                const isUuid = /^[0-9a-f-]{36}$/i.test(src.id);
                return (
                  <tr key={src.id}>
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-ink">{src.name}</p>
                      <p className="font-mono-code text-[11px] text-ink-subtle">{src.baseUrl}</p>
                    </td>
                    <td className="py-2.5 pr-3 font-mono-code text-ink">
                      <div>
                        disc {src.discoveredCount} · val {src.validatedCount} · imp {src.importedCount}
                      </div>
                      <div className="text-[11px] text-ink-subtle">
                        rej {src.rejectedCount}
                        {src.totalAvailableEstimate ? ` · est ~${src.totalAvailableEstimate}` : ""}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono-code text-ink-muted">
                      <div>
                        broken {src.brokenLinksCount} · stale {src.outdatedCount} · fail {src.failedCount}
                      </div>
                      {src.apiQuotaNote && (
                        <div className="text-[11px] text-ink-subtle">{src.apiQuotaNote}</div>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge
                        tone={
                          src.accessStatus === "complete"
                            ? "verified"
                            : src.accessStatus === "partial"
                              ? "warning"
                              : "neutral"
                        }
                      >
                        {src.accessStatus}
                      </Badge>
                      {src.inaccessibleSections.length > 0 && (
                        <p className="mt-1 text-[11px] text-ink-subtle">
                          Restricted: {src.inaccessibleSections.slice(0, 3).join(", ")}
                          {src.inaccessibleSections.length > 3
                            ? ` (+${src.inaccessibleSections.length - 3})`
                            : ""}
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-ink-muted">
                      {src.lastSuccessfulSyncAt ? src.lastSuccessfulSyncAt.slice(0, 10) : "Never"}
                    </td>
                    <td className="flex flex-wrap items-center gap-1.5 py-2.5">
                      {isUuid && (
                        <>
                          <Select
                            defaultValue={src.discoveryFrequency}
                            aria-label={`Frequency for ${src.name}`}
                            onChange={(e) =>
                              void manageSource({
                                action: "set_frequency",
                                sourceId: src.id,
                                discoveryFrequency: e.target.value,
                              })
                            }
                            className="h-8 px-1.5 py-1 text-[11px]"
                          >
                            <option value="daily">daily</option>
                            <option value="weekly">weekly</option>
                            <option value="monthly">monthly</option>
                            <option value="manual">manual</option>
                          </Select>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void manageSource({
                                action: "toggle_source",
                                sourceId: src.id,
                                isEnabled: !src.isEnabled,
                              })
                            }
                            disabled={busy}
                          >
                            {src.isEnabled ? "Disable" : "Enable"}
                          </Button>
                        </>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          void manageSource({
                            action: "sync_source",
                            sourceId: src.id,
                            baseUrl: src.baseUrl,
                          })
                        }
                        disabled={busy || !src.isEnabled}
                      >
                        Sync
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {toolMergeOptions.length > 1 && (
          <div className="mt-6 border-t border-edge pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
              Merge Duplicate Resource Listing
            </h3>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              <Select
                value={dupToolId}
                onChange={(e) => setDupToolId(e.target.value)}
                aria-label="Duplicate listing"
                className="h-9 text-xs"
              >
                <option value="">Select duplicate resource...</option>
                {toolMergeOptions.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.slug})
                  </option>
                ))}
              </Select>
              <Select
                value={primaryToolId}
                onChange={(e) => setPrimaryToolId(e.target.value)}
                aria-label="Canonical target listing"
                className="h-9 text-xs"
              >
                <option value="">Select canonical target...</option>
                {toolMergeOptions.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.slug})
                  </option>
                ))}
              </Select>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy || !dupToolId || !primaryToolId || dupToolId === primaryToolId}
                onClick={() =>
                  void manageSource({
                    action: "merge_duplicate",
                    duplicateToolId: dupToolId,
                    primaryToolId,
                  })
                }
              >
                Merge Provenance &amp; Archive Duplicate
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Human Approval Review Queue */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            Human-in-the-Loop Review Queue ({filteredQueue.length})
          </h2>
          <Select
            value={queueFilter}
            onChange={(e) => setQueueFilter(e.target.value)}
            aria-label="Filter review queue by status"
            className="h-9 text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Only</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </Select>
        </div>
        {filteredQueue.length === 0 ? (
          <p className="mt-3 text-sm text-ink-muted">No items matching filter.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {filteredQueue.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-lg border border-edge bg-elevated p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone="warning">{item.queueType}</Badge>
                    <Badge tone="neutral">{item.status}</Badge>
                  </div>
                  <p className="mt-2 font-medium text-ink">{item.candidateTitle}</p>
                  <p className="font-mono-code mt-1 text-xs text-ink-muted">
                    {JSON.stringify(item.evidence).slice(0, 140)}
                  </p>
                </div>

                {item.status === "pending" && (
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => decideQueue(item.id, "approved")}
                      disabled={busy}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Approve
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="danger"
                      onClick={() => decideQueue(item.id, "rejected")}
                      disabled={busy}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* RBAC User Management */}
      <Card className="p-6">
        <h2 className="font-editorial flex items-center gap-2 text-2xl font-semibold text-ink">
          <ShieldAlert className="h-5 w-5 text-accent-text" aria-hidden="true" />
          User &amp; Role Management
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-edge text-xs text-ink-subtle">
              <tr>
                <th className="py-2">User</th>
                <th className="py-2">Email</th>
                <th className="py-2">Current Role</th>
                <th className="py-2">Assign Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-edge">
              {usersList.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 font-medium text-ink">{u.name} (@{u.username})</td>
                  <td className="py-2.5 text-ink-muted">{u.email}</td>
                  <td className="py-2.5">
                    <Badge tone="neutral">{u.roleSlug}</Badge>
                  </td>
                  <td className="py-2.5">
                    <Select
                      defaultValue={u.roleSlug}
                      aria-label={`Role for ${u.username}`}
                      onChange={(e) => void updateUserRole(u.id, e.target.value)}
                      className="h-8 px-2 py-1 text-xs"
                    >
                      <option value="member">member</option>
                      <option value="contributor">contributor</option>
                      <option value="moderator">moderator</option>
                      <option value="admin">admin</option>
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* YouTube Discovery & Video Catalog Management */}
      <Card className="p-6">
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          YouTube Video Discovery &amp; Catalog Governance
        </h2>
        <p className="mt-1 text-xs text-ink-muted">
          Discover via official YouTube Data API or permitted public oEmbed/Atom feeds, or submit a canonical YouTube URL. All discoveries require human approval before publication.
        </p>

        <form onSubmit={discoverVideos} className="mt-4 grid gap-3 md:grid-cols-5">
          <Input
            value={videoQuery}
            onChange={(e) => setVideoQuery(e.target.value)}
            placeholder="Keyword search (e.g. Claude Code MCP)"
            className="md:col-span-2"
          />
          <Input
            type="url"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="Or direct https://www.youtube.com/watch?v=..."
            className="md:col-span-2"
          />
          <Button type="submit" disabled={busy}>
            Discover Videos
          </Button>
        </form>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-edge text-ink-subtle">
              <tr>
                <th className="py-2">Video</th>
                <th className="py-2">Availability</th>
                <th className="py-2">Review / Status</th>
                <th className="py-2">Difficulty</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-edge">
              {videosList.map((v) => (
                <tr key={v.id}>
                  <td className="py-2.5 font-medium text-ink">
                    {v.title}
                    <span className="font-mono-code ml-2 text-[11px] text-ink-subtle">
                      ({v.youtubeVideoId})
                    </span>
                  </td>
                  <td className="py-2.5">
                    <Badge tone={v.availabilityStatus === "available" ? "verified" : "warning"}>
                      {v.availabilityStatus}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-ink-muted">
                    {v.reviewStatus} / {v.publicationStatus}
                  </td>
                  <td className="py-2.5">
                    <Select
                      defaultValue={v.difficulty}
                      aria-label={`Difficulty for ${v.title}`}
                      onChange={(e) =>
                        void manageVideo({ action: "update", videoId: v.id, difficulty: e.target.value })
                      }
                      className="h-8 px-2 py-1 text-xs"
                    >
                      <option value="beginner">beginner</option>
                      <option value="intermediate">intermediate</option>
                      <option value="advanced">advanced</option>
                    </Select>
                  </td>
                  <td className="flex flex-wrap gap-1.5 py-2.5">
                    {tutorialsOptions.length > 0 && (
                      <Select
                        defaultValue=""
                        aria-label={`Link tutorial to ${v.title}`}
                        onChange={(e) => {
                          if (e.target.value) {
                            void manageVideo({
                              action: "link_tutorial",
                              videoId: v.id,
                              tutorialMetadataId: e.target.value,
                            });
                          }
                        }}
                        className="h-8 px-1.5 py-1 text-[11px]"
                      >
                        <option value="">Link Tutorial...</option>
                        {tutorialsOptions.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.title}
                          </option>
                        ))}
                      </Select>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        void manageVideo({ action: "recheck", youtubeVideoId: v.youtubeVideoId })
                      }
                      disabled={busy}
                    >
                      Recheck
                    </Button>
                    {v.publicationStatus !== "published" && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => void manageVideo({ action: "approve", videoId: v.id })}
                        disabled={busy}
                      >
                        Approve
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="danger"
                      onClick={() => void manageVideo({ action: "archive", videoId: v.id })}
                      disabled={busy}
                    >
                      Archive
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* System Configuration */}
      <Card className="p-6">
        <h2 className="font-editorial text-2xl font-semibold text-ink">
          System Configuration &amp; Cost Guardrails
        </h2>
        <form onSubmit={saveBudgetSettings} className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="block text-xs font-medium text-ink-muted">
            Daily AI Budget (USD)
            <Input
              type="number"
              step="0.5"
              min={1}
              max={1000}
              value={dailyBudget}
              onChange={(e) => setDailyBudget(Number(e.target.value))}
              className="mt-1"
            />
          </label>
          <label className="block text-xs font-medium text-ink-muted">
            Max Output Tokens
            <Input
              type="number"
              step={128}
              min={256}
              max={8192}
              value={maxOutputTokens}
              onChange={(e) => setMaxOutputTokens(Number(e.target.value))}
              className="mt-1"
            />
          </label>
          <div className="flex items-end">
            <Button type="submit" disabled={busy}>
              Save Settings
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
