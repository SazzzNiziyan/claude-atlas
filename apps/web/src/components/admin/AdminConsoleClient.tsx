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

export function AdminConsoleClient({
  queueItems,
  usersList,
}: {
  queueItems: QueueItem[];
  usersList: UserRow[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("Model Context Protocol servers");
  const [candidateUrl, setCandidateUrl] = useState("https://github.com/modelcontextprotocol/servers");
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
    </div>
  );
}
