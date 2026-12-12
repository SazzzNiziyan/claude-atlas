import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { roles, userRoles } from "@/db/schema";
import { hasPermission, recordAuditLog } from "@/lib/rbac";

const roleUpdateSchema = z.object({
  userId: z.string().uuid(),
  roleSlug: z.enum(["member", "contributor", "moderator", "admin"]),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (!hasPermission(session.user.permissions, "admin:users")) {
    return NextResponse.json({ error: "Forbidden: missing admin:users" }, { status: 403 });
  }

  const parsed = roleUpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid role assignment payload" }, { status: 400 });
  }

  try {
    const [role] = await db
      .select()
      .from(roles)
      .where(eq(roles.slug, parsed.data.roleSlug))
      .limit(1);

    if (!role) {
      return NextResponse.json({ error: "Role not found" }, { status: 404 });
    }

    await db.transaction(async (tx) => {
      await tx.delete(userRoles).where(eq(userRoles.userId, parsed.data.userId));
      await tx.insert(userRoles).values({
        userId: parsed.data.userId,
        roleId: role.id,
        assignedBy: session.user.id,
      });
    });

    await recordAuditLog({
      actorId: session.user.id,
      action: "user.role_updated",
      resourceType: "user",
      resourceId: parsed.data.userId,
      metadata: { roleSlug: parsed.data.roleSlug },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Database unavailable" },
      { status: 503 },
    );
  }
}
