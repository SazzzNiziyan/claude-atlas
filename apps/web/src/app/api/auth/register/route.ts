import { NextResponse } from "next/server";
import { eq, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { roles, userRoles, users } from "@/db/schema";
import { hashPassword } from "@/lib/password";
import { recordAuditLog } from "@/lib/rbac";

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  username: z
    .string()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_]+$/, "Username may only contain letters, numbers, and underscores."),
  email: z.string().email().max(180),
  password: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const email = parsed.data.email.toLowerCase();
    const username = parsed.data.username.toLowerCase();

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(or(eq(users.email, email), eq(users.username, username)))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "An account with that email or username already exists." },
        { status: 409 },
      );
    }

    const [created] = await db
      .insert(users)
      .values({
        name: parsed.data.name.trim(),
        username,
        email,
        passwordHash: hashPassword(parsed.data.password),
      })
      .returning({ id: users.id, name: users.name, username: users.username, email: users.email });

    const [memberRole] = await db
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.slug, "member"))
      .limit(1);

    if (memberRole && created) {
      await db.insert(userRoles).values({ userId: created.id, roleId: memberRole.id }).onConflictDoNothing();
    }

    await recordAuditLog({
      actorId: created.id,
      action: "user.registered",
      resourceType: "user",
      resourceId: created.id,
      metadata: { username },
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database unavailable";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
