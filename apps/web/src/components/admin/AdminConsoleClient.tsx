"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Play, ShieldAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Card, Input } from "@/components/ui/primitives";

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

export function AdminConsoleClient({
  queueItems,
  usersList,
  videosList = [],
  tutorialsOptions = [],
  initialDailyBudget = 25,
  initialMaxOutputTokens = 2048,
}: {
  queueItems: QueueItem[];
  usersList: UserRow[];
  videosList?: AdminVideoRow[];
  tutorialsOptions?: AdminTutorialOption[];
  initialDailyBudget?: number;
  initialMaxOutputTokens?: number;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("Model Context Protocol servers");
  const [candidateUrl, setCandidateUrl] = useState("https://github.com/modelcontextprotocol/servers");
  const [videoQuery, setVideoQuery] = useState("Claude Code MCP");
  const [videoUrl, setVideoUrl] = useState("");
  const [dailyBudget, setDailyBudget] = useState(initialDailyBudget);
  const [maxOutputTokens, setMaxOutputTokens] = useState(initialMaxOutputTokens);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
      {statusMsg && (
        <Card className="border-[#E8C5BB] bg-[#F7EAE6] p-4 text-sm text-[#7D2B17]">
          {statusMsg}
        </Card>
      )}

      {/* Automated Discovery Trigger */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
              LangGraph Discovery &amp; Evaluation Controls
            </h2>
            <p className="mt-1 text-xs text-[#5E5A54]">
              Discoveries enforce SSRF allowlists and always pause at the Human Approval queue.
            </p>
          </div>
          <Button type="button" variant="secondary" onClick={runEvals} disabled={busy}>
            <Play className="h-4 w-4" />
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

      {/* Human Approval Review Queue */}
      <Card className="p-6">
        <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
          Human-in-the-Loop Review Queue ({queueItems.length})
        </h2>
        {queueItems.length === 0 ? (
          <p className="mt-3 text-sm text-[#5E5A54]">No items awaiting review.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {queueItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-lg border border-[#E5DEC9] bg-[#FAF8F4] p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone="warning">{item.queueType}</Badge>
                    <Badge tone="neutral">{item.status}</Badge>
                  </div>
                  <p className="mt-2 font-medium text-[#1A1918]">{item.candidateTitle}</p>
                  <p className="font-mono-code mt-1 text-xs text-[#5E5A54]">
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
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="danger"
                      onClick={() => decideQueue(item.id, "rejected")}
                      disabled={busy}
                    >
                      <X className="h-3.5 w-3.5" />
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
        <h2 className="font-editorial flex items-center gap-2 text-2xl font-semibold text-[#1A1918]">
          <ShieldAlert className="h-5 w-5 text-[#C2593F]" />
          User &amp; Role Management
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5DEC9] text-xs text-[#767067]">
              <tr>
                <th className="py-2">User</th>
                <th className="py-2">Email</th>
                <th className="py-2">Current Role</th>
                <th className="py-2">Assign Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE7D9]">
              {usersList.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 font-medium">{u.name} (@{u.username})</td>
                  <td className="py-2.5 text-[#5E5A54]">{u.email}</td>
                  <td className="py-2.5">
                    <Badge tone="neutral">{u.roleSlug}</Badge>
                  </td>
                  <td className="py-2.5">
                    <select
                      defaultValue={u.roleSlug}
                      onChange={(e) => void updateUserRole(u.id, e.target.value)}
                      className="rounded border border-[#D8D0BE] bg-[#FFFDF9] px-2 py-1 text-xs"
                    >
                      <option value="member">member</option>
                      <option value="contributor">contributor</option>
                      <option value="moderator">moderator</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* YouTube Discovery & Video Catalog Management */}
      <Card className="p-6">
        <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
          YouTube Video Discovery &amp; Catalog Governance
        </h2>
        <p className="mt-1 text-xs text-[#5E5A54]">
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
            <thead className="border-b border-[#E5DEC9] text-[#767067]">
              <tr>
                <th className="py-2">Video</th>
                <th className="py-2">Availability</th>
                <th className="py-2">Review / Status</th>
                <th className="py-2">Difficulty</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE7D9]">
              {videosList.map((v) => (
                <tr key={v.id}>
                  <td className="py-2.5 font-medium text-[#1A1918]">
                    {v.title}
                    <span className="font-mono-code ml-2 text-[11px] text-[#767067]">
                      ({v.youtubeVideoId})
                    </span>
                  </td>
                  <td className="py-2.5">
                    <Badge tone={v.availabilityStatus === "available" ? "verified" : "warning"}>
                      {v.availabilityStatus}
                    </Badge>
                  </td>
                  <td className="py-2.5">
                    {v.reviewStatus} / {v.publicationStatus}
                  </td>
                  <td className="py-2.5">
                    <select
                      defaultValue={v.difficulty}
                      onChange={(e) =>
                        void manageVideo({ action: "update", videoId: v.id, difficulty: e.target.value })
                      }
                      className="rounded border border-[#D8D0BE] bg-[#FFFDF9] px-2 py-1"
                    >
                      <option value="beginner">beginner</option>
                      <option value="intermediate">intermediate</option>
                      <option value="advanced">advanced</option>
                    </select>
                  </td>
                  <td className="flex flex-wrap gap-1.5 py-2.5">
                    {tutorialsOptions.length > 0 && (
                      <select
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
                        className="rounded border border-[#D8D0BE] bg-[#FFFDF9] px-1.5 py-1 text-[11px]"
                      >
                        <option value="">Link Tutorial...</option>
                        {tutorialsOptions.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.title}
                          </option>
                        ))}
                      </select>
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
        <h2 className="font-editorial text-2xl font-semibold text-[#1A1918]">
          System Configuration &amp; Cost Guardrails
        </h2>
        <form onSubmit={saveBudgetSettings} className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="block text-xs font-medium text-[#5E5A54]">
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
          <label className="block text-xs font-medium text-[#5E5A54]">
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
