import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { systemSettings } from "@/db/schema";
import { hasPermission, recordAuditLog } from "@/lib/rbac";

const settingSchema = z.object({
  key: z.string().min(2).max(80),
  value: z.record(z.unknown()),
  description: z.string().max(300).optional(),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (!hasPermission(session.user.permissions, "admin:config")) {
    return NextResponse.json({ error: "Forbidden: missing admin:config" }, { status: 403 });
  }

  const parsed = settingSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid setting payload" }, { status: 400 });
  }

  try {
    await db
      .insert(systemSettings)
      .values({
        key: parsed.data.key,
        value: parsed.data.value,
        description: parsed.data.description ?? null,
        updatedById: session.user.id,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: systemSettings.key,
        set: {
          value: parsed.data.value,
          description: parsed.data.description ?? null,
          updatedById: session.user.id,
          updatedAt: new Date(),
        },
      });

    await recordAuditLog({
      actorId: session.user.id,
      action: "system_setting.updated",
      resourceType: "system_settings",
      resourceId: parsed.data.key,
      metadata: parsed.data.value,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database unavailable" },
      { status: 503 },
    );
  }
}
