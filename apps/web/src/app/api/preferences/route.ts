import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { systemSettings } from "@/db/schema";

const prefSchema = z.object({
  theme: z.enum(["light", "dark", "system"]),
});

export async function GET() {
  const session = await auth().catch(() => null);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const key = `user_preferences:${session.user.id}`;
  try {
    const [row] = await db
      .select({ value: systemSettings.value })
      .from(systemSettings)
      .where(eq(systemSettings.key, key))
      .limit(1);
    const theme = typeof row?.value?.theme === "string" ? row.value.theme : null;
    return NextResponse.json({ theme });
  } catch {
    return NextResponse.json({ theme: null, dbConnected: false });
  }
}

export async function PUT(request: Request) {
  const session = await auth().catch(() => null);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const parsed = prefSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid theme preference" }, { status: 400 });
  }

  const key = `user_preferences:${session.user.id}`;
  try {
    await db
      .insert(systemSettings)
      .values({
        key,
        value: { theme: parsed.data.theme },
        description: "Per-user UI color theme preference",
        updatedById: session.user.id,
      })
      .onConflictDoUpdate({
        target: systemSettings.key,
        set: {
          value: { theme: parsed.data.theme },
          updatedById: session.user.id,
          updatedAt: new Date(),
        },
      });
    return NextResponse.json({ status: "saved", theme: parsed.data.theme });
  } catch {
    return NextResponse.json({ status: "local_only", theme: parsed.data.theme });
  }
}
