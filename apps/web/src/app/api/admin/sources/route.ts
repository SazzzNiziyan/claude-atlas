import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { sources, toolSourceProvenance, tools } from "@/db/schema";
import { listEcosystemSources } from "@/lib/catalog";
import { hasPermission, recordAuditLog } from "@/lib/rbac";
import { GENAI_TIMEOUT_MS, internalServiceToken } from "@/lib/internal-service";
import { errorResponse } from "@/lib/api-errors";

function isSafeExternalHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === "localhost" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      host === "::1" ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("169.254.") ||
      host.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

const sourceActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add_source"),
    name: z.string().min(2).max(120),
    baseUrl: z
      .string()
      .url()
      .refine(isSafeExternalHttpsUrl, {
        message: "Source URL must use HTTPS and point to a public host.",
      }),
    sourceType: z.enum(["github", "npm", "pypi", "registry", "docs"]),
    discoveryFrequency: z.enum(["daily", "weekly", "monthly", "manual"]).default("weekly"),
    providerKind: z.string().min(2).max(60).default("sitemap_xml"),
  }),
  z.object({
    action: z.literal("toggle_source"),
    sourceId: z.string().uuid(),
    isEnabled: z.boolean(),
  }),
  z.object({
    action: z.literal("set_frequency"),
    sourceId: z.string().uuid(),
    discoveryFrequency: z.enum(["daily", "weekly", "monthly", "manual"]),
  }),
  z.object({
    action: z.literal("sync_source"),
    sourceId: z.string().min(1),
    baseUrl: z
      .string()
      .url()
      .refine(isSafeExternalHttpsUrl, {
        message: "Source URL must use HTTPS and point to a public host.",
      }),
  }),
  z.object({
    action: z.literal("verify_links"),
    limit: z.number().int().min(1).max(200).default(25),
    staleDays: z.number().int().min(1).max(365).default(30),
  }),
  z.object({
    action: z.literal("refresh_scheduled"),
    force: z.boolean().default(false),
  }),
  z.object({
    action: z.literal("update_tool_metadata"),
    toolId: z.string().uuid(),
    description: z.string().min(10).max(5000).optional(),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
    permissionsNotes: z.string().max(1500).optional(),
  }),
  z.object({
    action: z.literal("merge_duplicate"),
    duplicateToolId: z.string().uuid(),
    primaryToolId: z.string().uuid(),
  }),
]);

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (
    !hasPermission(session.user.permissions, "discovery:trigger") &&
    !hasPermission(session.user.permissions, "admin:config")
  ) {
    return NextResponse.json({ error: "Forbidden: admin permissions required" }, { status: 403 });
  }
  const { sources: list, dbConnected } = await listEcosystemSources();
  return NextResponse.json({ sources: list, dbConnected });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const canManage =
    hasPermission(session.user.permissions, "discovery:trigger") ||
    hasPermission(session.user.permissions, "discovery:approve") ||
    hasPermission(session.user.permissions, "admin:config");
  if (!canManage) {
    return NextResponse.json({ error: "Forbidden: missing source management permissions" }, { status: 403 });
  }

  const parsed = sourceActionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid source management payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const genaiUrl = process.env.GENAI_SERVICE_URL ?? "http://localhost:8000";
  const internalToken = internalServiceToken();

  try {
    const payload = parsed.data;

    if (payload.action === "add_source") {
      const [created] = await db
        .insert(sources)
        .values({
          name: payload.name,
          baseUrl: payload.baseUrl,
          sourceType: payload.sourceType,
          discoveryFrequency: payload.discoveryFrequency,
          providerKind: payload.providerKind,
          isApproved: true,
          isEnabled: true,
        })
        .returning({ id: sources.id, name: sources.name, baseUrl: sources.baseUrl });

      await recordAuditLog({
        actorId: session.user.id,
        action: "source.added",
        resourceType: "source",
        resourceId: created?.id ?? payload.baseUrl,
        metadata: { baseUrl: payload.baseUrl, frequency: payload.discoveryFrequency },
      });
      return NextResponse.json({ status: "created", source: created }, { status: 201 });
    }

    if (payload.action === "toggle_source") {
      await db
        .update(sources)
        .set({ isEnabled: payload.isEnabled })
        .where(eq(sources.id, payload.sourceId));
      await recordAuditLog({
        actorId: session.user.id,
        action: payload.isEnabled ? "source.enabled" : "source.disabled",
        resourceType: "source",
        resourceId: payload.sourceId,
      });
      return NextResponse.json({ status: "updated", isEnabled: payload.isEnabled });
    }

    if (payload.action === "set_frequency") {
      await db
        .update(sources)
        .set({ discoveryFrequency: payload.discoveryFrequency })
        .where(eq(sources.id, payload.sourceId));
      await recordAuditLog({
        actorId: session.user.id,
        action: "source.frequency_updated",
        resourceType: "source",
        resourceId: payload.sourceId,
        metadata: { discoveryFrequency: payload.discoveryFrequency },
      });
      return NextResponse.json({ status: "updated", discoveryFrequency: payload.discoveryFrequency });
    }

    if (payload.action === "update_tool_metadata") {
      await db
        .update(tools)
        .set({
          ...(payload.description ? { description: payload.description } : {}),
          ...(payload.difficulty ? { difficulty: payload.difficulty } : {}),
          ...(payload.permissionsNotes !== undefined
            ? { permissionsNotes: payload.permissionsNotes }
            : {}),
          updatedAt: new Date(),
        })
        .where(eq(tools.id, payload.toolId));
      await recordAuditLog({
        actorId: session.user.id,
        action: "tool.metadata_corrected",
        resourceType: "tool",
        resourceId: payload.toolId,
      });
      return NextResponse.json({ status: "updated" });
    }

    if (payload.action === "merge_duplicate") {
      if (payload.duplicateToolId === payload.primaryToolId) {
        return NextResponse.json({ error: "Cannot merge a tool with itself" }, { status: 400 });
      }
      const [dup] = await db
        .select({ officialUrl: tools.officialUrl, sourceId: tools.sourceId, externalId: tools.externalId })
        .from(tools)
        .where(eq(tools.id, payload.duplicateToolId))
        .limit(1);

      if (dup?.sourceId) {
        await db
          .insert(toolSourceProvenance)
          .values({
            toolId: payload.primaryToolId,
            sourceId: dup.sourceId,
            externalUrl: dup.officialUrl,
            externalId: dup.externalId,
          })
          .onConflictDoNothing();
      }
      await db
        .update(tools)
        .set({ publicationStatus: "archived", verificationStatus: "archived", updatedAt: new Date() })
        .where(eq(tools.id, payload.duplicateToolId));

      await recordAuditLog({
        actorId: session.user.id,
        action: "tool.duplicate_merged",
        resourceType: "tool",
        resourceId: payload.primaryToolId,
        metadata: { archivedDuplicateId: payload.duplicateToolId },
      });
      return NextResponse.json({ status: "merged", primaryToolId: payload.primaryToolId });
    }

    if (payload.action === "sync_source") {
      const upstream = await fetch(`${genaiUrl}/v1/sources/sync`, {
      signal: AbortSignal.timeout(GENAI_TIMEOUT_MS.admin),
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${internalToken}`,
        },
        body: JSON.stringify({
          base_url: payload.baseUrl,
          source_id: /^[0-9a-f-]{36}$/i.test(payload.sourceId) ? payload.sourceId : null,
          triggered_by_id: session.user.id,
          persist: true,
        }),
      });
      const data = await upstream.json();
      await recordAuditLog({
        actorId: session.user.id,
        action: "source.sync_triggered",
        resourceType: "source",
        resourceId: payload.sourceId,
        metadata: { baseUrl: payload.baseUrl, upstreamStatus: upstream.status },
      });
      return NextResponse.json(data, { status: upstream.status });
    }

    if (payload.action === "refresh_scheduled") {
      const upstream = await fetch(`${genaiUrl}/v1/sources/refresh-all`, {
        signal: AbortSignal.timeout(GENAI_TIMEOUT_MS.admin),
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${internalToken}`,
        },
        body: JSON.stringify({
          force: payload.force,
          triggered_by_id: session.user.id,
        }),
      });
      const data = await upstream.json();
      await recordAuditLog({
        actorId: session.user.id,
        action: "source.scheduled_refresh_triggered",
        resourceType: "source",
        resourceId: "scheduled",
        metadata: { force: payload.force, upstreamStatus: upstream.status },
      });
      return NextResponse.json(data, { status: upstream.status });
    }

    const upstream = await fetch(`${genaiUrl}/v1/sources/verify-links`, {
      signal: AbortSignal.timeout(GENAI_TIMEOUT_MS.admin),
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${internalToken}`,
      },
      body: JSON.stringify({ limit: payload.limit, stale_days: payload.staleDays }),
    });
    const data = await upstream.json();
    await recordAuditLog({
      actorId: session.user.id,
      action: "source.links_verified",
      resourceType: "tool",
      resourceId: "batch",
      metadata: { limit: payload.limit, checked: data.checked ?? 0 },
    });
    return NextResponse.json(data, { status: upstream.status });
  } catch (err) {
    return errorResponse(err, "admin/sources");
  }
}
