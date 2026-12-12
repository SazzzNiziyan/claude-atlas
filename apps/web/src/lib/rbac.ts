import { eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, permissions, rolePermissions, roles, userRoles } from "@/db/schema";

export async function getUserRolesAndPermissions(userId: string): Promise<{
  roles: string[];
  permissions: string[];
}> {
  try {
    const roleRows = await db
      .select({
        roleId: roles.id,
        roleSlug: roles.slug,
      })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(userRoles.userId, userId));

    if (roleRows.length === 0) {
      return { roles: ["member"], permissions: ["tool:submit"] };
    }

    const permRows = await db
      .select({ permKey: permissions.key })
      .from(userRoles)
      .innerJoin(rolePermissions, eq(userRoles.roleId, rolePermissions.roleId))
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(userRoles.userId, userId));

    return {
      roles: Array.from(new Set(roleRows.map((r) => r.roleSlug))),
      permissions: Array.from(new Set(permRows.map((p) => p.permKey))),
    };
  } catch {
    return { roles: ["member"], permissions: [] };
  }
}

export function hasPermission(
  userPermissions: string[] | undefined,
  required: string,
): boolean {
  if (!userPermissions) return false;
  return userPermissions.includes(required);
}

export function hasAnyRole(
  userRolesList: string[] | undefined,
  allowedRoles: string[],
): boolean {
  if (!userRolesList) return false;
  return allowedRoles.some((r) => userRolesList.includes(r));
}

export async function recordAuditLog(params: {
  actorId?: string | null;
  action: string;
  resourceType: string;
  resourceId: string;
  ipAddress?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      actorId: params.actorId ?? null,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      ipAddress: params.ipAddress ?? null,
      metadata: params.metadata ?? {},
    });
  } catch {
    // Do not crash caller if audit DB connection is offline in unit test context
  }
}
