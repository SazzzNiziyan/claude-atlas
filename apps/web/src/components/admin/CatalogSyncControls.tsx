"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

/** Admin: queue a catalogue sync on the worker or rebuild Marketly's SQL index. */
export function CatalogSyncControls() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function act(body: Record<string, unknown>, label: string) {
    setBusy(label);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      setMessage(
        res.ok
          ? body.action === "reindex"
            ? `Reindexed ${String(data.processed ?? 0)} resources.`
            : `Sync queued (${String(data.job_id ?? "job")}).`
          : String(data.error ?? `Request failed (${res.status}).`),
      );
      if (res.ok) router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <Button type="button" size="sm" disabled={busy !== null} onClick={() => act({ action: "sync", source: "all" }, "sync")}>
        {busy === "sync" ? "Queuing..." : "Sync all sources"}
      </Button>
      <Button type="button" size="sm" variant="secondary" disabled={busy !== null} onClick={() => act({ action: "reindex" }, "reindex")}>
        {busy === "reindex" ? "Reindexing..." : "Reindex Marketly"}
      </Button>
      {message && <span className="text-xs text-ink-muted" role="status">{message}</span>}
    </div>
  );
}
