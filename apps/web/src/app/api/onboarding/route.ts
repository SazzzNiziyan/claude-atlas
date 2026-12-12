import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { systemSettings } from "@/db/schema";

const onboardingSchema = z.object({
  goalId: z.string().min(1).max(64),
  customObjective: z.string().max(400).optional().default(""),
  experienceLevel: z.enum([
    "total-beginner",
    "some-tech",
    "software-dev",
    "experienced-ai",
  ]),
  completedSteps: z.array(z.string().max(80)).max(30).default([]),
});

export async function GET() {
  const session = await auth().catch(() => null);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const key = `user_onboarding:${session.user.id}`;
  try {
    const [row] = await db
      .select({ value: systemSettings.value })
      .from(systemSettings)
      .where(eq(systemSettings.key, key))
      .limit(1);
    return NextResponse.json({ onboarding: row?.value ?? null });
  } catch {
    return NextResponse.json({ onboarding: null, dbConnected: false });
  }
}

export async function POST(request: Request) {
  const session = await auth().catch(() => null);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const parsed = onboardingSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid onboarding state" }, { status: 400 });
  }

  const key = `user_onboarding:${session.user.id}`;
  const payload = {
    ...parsed.data,
    updatedAt: new Date().toISOString(),
  };

  try {
    await db
      .insert(systemSettings)
      .values({
        key,
        value: payload,
        description: "Per-user New to Claude onboarding path and step progress",
        updatedById: session.user.id,
      })
      .onConflictDoUpdate({
        target: systemSettings.key,
        set: {
          value: payload,
          updatedById: session.user.id,
          updatedAt: new Date(),
        },
      });
    return NextResponse.json({ status: "saved", onboarding: payload });
  } catch {
    return NextResponse.json({ status: "local_only", onboarding: payload });
  }
}
