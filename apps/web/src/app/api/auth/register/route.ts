import { NextResponse } from "next/server";
import { eq, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { roles, userRoles, users } from "@/db/schema";
import { getClientIp } from "@/lib/client-ip";
import { hashPasswordAsync } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import { recordAuditLog } from "@/lib/rbac";
import { errorResponse } from "@/lib/api-errors";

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
  const limited = await rateLimit(`register:${getClientIp(request.headers)}`, 5, 60 * 60);
  if (!limited.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSeconds) } },
    );
  }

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
        passwordHash: await hashPasswordAsync(parsed.data.password),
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
    return errorResponse(err, "auth/register");
  }
}
