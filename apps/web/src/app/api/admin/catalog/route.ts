import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { pgClient } from "@/db";
import { errorResponse } from "@/lib/api-errors";
import { GENAI_TIMEOUT_MS } from "@/lib/internal-service";
import { usableInternalToken } from "@/lib/internal-auth";
import { clearMarketlyCache } from "@/lib/marketly/directory";
import { reindexMarketly } from "@/lib/marketly/reindex";
import { hasPermission, recordAuditLog } from "@/lib/rbac";

const SOURCES = ["mcp-registry", "smithery", "skills-sh", "plugin-marketplaces", "github-enrich", "all"] as const;

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("sync"), source: z.enum(SOURCES), maxItems: z.number().int().min(1).max(100_000).optional() }),
  z.object({ action: z.literal("reindex"), all: z.boolean().optional() }),
]);

/** Admin: trigger a catalogue sync (queued on the GenAI worker) or a Marketly reindex. */
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  if (!hasPermission(session.user.permissions, "admin:config")) {
    return NextResponse.json({ error: "Forbidden: missing admin:config" }, { status: 403 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid catalogue action" }, { status: 400 });

  try {
    if (parsed.data.action === "reindex") {
      const stats = await reindexMarketly(pgClient, { all: parsed.data.all });
      await clearMarketlyCache();
      await recordAuditLog({ actorId: session.user.id, action: "catalog.reindex", resourceType: "catalog", resourceId: "marketly", metadata: { ...stats } });
      return NextResponse.json({ ok: true, ...stats });
    }

    const token = usableInternalToken();
    if (!token) return NextResponse.json({ error: "INTERNAL_SERVICE_TOKEN is not configured." }, { status: 503 });
    const genaiUrl = process.env.GENAI_SERVICE_URL ?? "http://localhost:8000";
    const upstream = await fetch(`${genaiUrl}/v1/catalog/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ source: parsed.data.source, max_items: parsed.data.maxItems ?? null, triggered_by_id: session.user.id }),
      signal: AbortSignal.timeout(GENAI_TIMEOUT_MS.interactive),
    });
    const data = await upstream.json().catch(() => ({}));
    await recordAuditLog({ actorId: session.user.id, action: "catalog.sync_requested", resourceType: "catalog", resourceId: parsed.data.source, metadata: { status: upstream.status } });
    return NextResponse.json(upstream.ok ? data : { error: "Catalogue sync could not be queued." }, { status: upstream.ok ? 202 : 502 });
  } catch (err) {
    return errorResponse(err, "admin/catalog");
  }
}
