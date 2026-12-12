import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { systemSettings } from "@/db/schema";

const payloadSchema = z.object({
  workflowKey: z.string().min(3).max(160),
  completedStepIds: z.array(z.string().max(80)).max(50),
});

export async function GET(request: Request) {
  const session = await auth().catch(() => null);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const workflowKey = searchParams.get("workflowKey");
  if (!workflowKey) {
    return NextResponse.json({ error: "workflowKey required" }, { status: 400 });
  }

  const key = `user_workflow:${session.user.id}:${workflowKey}`;
  try {
    const [row] = await db
      .select({ value: systemSettings.value })
      .from(systemSettings)
      .where(eq(systemSettings.key, key))
      .limit(1);
    const completed = Array.isArray(row?.value?.completedStepIds)
      ? row.value.completedStepIds
      : [];
    return NextResponse.json({ completedStepIds: completed });
  } catch {
    return NextResponse.json({ completedStepIds: [], dbConnected: false });
  }
}

export async function POST(request: Request) {
  const session = await auth().catch(() => null);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const parsed = payloadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid workflow progress payload" }, { status: 400 });
  }

  const key = `user_workflow:${session.user.id}:${parsed.data.workflowKey}`;
  try {
    await db
      .insert(systemSettings)
      .values({
        key,
        value: {
          completedStepIds: parsed.data.completedStepIds,
          updatedAt: new Date().toISOString(),
        },
        description: "Per-user interactive creative workflow step progress",
        updatedById: session.user.id,
      })
      .onConflictDoUpdate({
        target: systemSettings.key,
        set: {
          value: {
            completedStepIds: parsed.data.completedStepIds,
            updatedAt: new Date().toISOString(),
          },
          updatedById: session.user.id,
          updatedAt: new Date(),
        },
      });
    return NextResponse.json({ status: "saved" });
  } catch {
    return NextResponse.json({ status: "local_only" });
  }
}
