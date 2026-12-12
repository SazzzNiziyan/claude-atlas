import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { accounts, roles, userRoles, users } from "@/db/schema";
import { getUserRolesAndPermissions, recordAuditLog } from "@/lib/rbac";

/** How often a signed-in session re-reads roles, permissions and isActive from the DB. */
export const SESSION_CLAIMS_REFRESH_MS = 60_000;

export type SessionClaims = {
  username: string;
  roles: string[];
  permissions: string[];
};

/**
 * Current authorization claims for a user, or null if the user no longer exists
 * or has been deactivated (which must end their session).
 */
export async function loadSessionClaims(userId: string): Promise<SessionClaims | null> {
  const [dbUser] = await db
    .select({ username: users.username, isActive: users.isActive })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!dbUser || !dbUser.isActive) return null;
  const rbac = await getUserRolesAndPermissions(userId);
  return { username: dbUser.username, roles: rbac.roles, permissions: rbac.permissions };
}

/** Whether cached claims in a JWT are old enough to be re-read from the DB. */
export function claimsAreStale(checkedAt: unknown, now = Date.now()): boolean {
  return typeof checkedAt !== "number" || now - checkedAt >= SESSION_CLAIMS_REFRESH_MS;
}

export function usernameBaseFrom(input: string | null | undefined): string {
  const cleaned = (input ?? "")
    .split("@")[0]
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 24);
  return cleaned.length >= 3 ? cleaned : "member";
}

export class OAuthLinkRefusedError extends Error {}

export type OAuthIdentity = {
  provider: string;
  providerAccountId: string;
  type: string;
  email: string | null | undefined;
  /** True only when the provider asserts the email address is verified. */
  emailVerified: boolean;
  name: string | null | undefined;
  image: string | null | undefined;
  login?: string | null;
};

/**
 * Map an OAuth sign-in to a row in `users`, creating it on first sign-in.
 *
 * Without this, OAuth sessions carry the provider's account id, which matches no
 * `users.id`, so every user-owned write fails its foreign key and RBAC falls back
 * to "member".
 *
 * An OAuth identity is only linked to a pre-existing account with the same email
 * when the provider asserts the email is verified; otherwise anyone who can set
 * an arbitrary email on a provider account could take over that local account.
 */
export async function resolveOAuthUser(identity: OAuthIdentity): Promise<string> {
  const [linked] = await db
    .select({ userId: accounts.userId })
    .from(accounts)
    .where(
      and(
        eq(accounts.provider, identity.provider),
        eq(accounts.providerAccountId, identity.providerAccountId),
      ),
    )
    .limit(1);
  if (linked) return linked.userId;

  const email = identity.email?.trim().toLowerCase();
  if (!email) {
    throw new OAuthLinkRefusedError("The provider did not return an email address.");
  }

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  let userId: string;
  if (existing) {
    if (!identity.emailVerified) {
      throw new OAuthLinkRefusedError(
        "An account with this email already exists; sign in with your password to link it.",
      );
    }
    userId = existing.id;
  } else {
    userId = await createOAuthUser(identity, email);
  }

  await db
    .insert(accounts)
    .values({
      userId,
      type: identity.type,
      provider: identity.provider,
      providerAccountId: identity.providerAccountId,
    })
    .onConflictDoNothing();

  await recordAuditLog({
    actorId: userId,
    action: existing ? "user.oauth_linked" : "user.oauth_registered",
    resourceType: "user",
    resourceId: userId,
    metadata: { provider: identity.provider },
  });
  return userId;
}

async function createOAuthUser(identity: OAuthIdentity, email: string): Promise<string> {
  const base = usernameBaseFrom(identity.login ?? email);
  for (let attempt = 0; attempt < 5; attempt++) {
    const username = attempt === 0 ? base : `${base}_${randomBytes(3).toString("hex")}`;
    const [created] = await db
      .insert(users)
      .values({
        name: identity.name?.trim() || username,
        username,
        email,
        emailVerified: identity.emailVerified ? new Date() : null,
        image: identity.image ?? null,
      })
      .onConflictDoNothing()
      .returning({ id: users.id });
    if (created) {
      const [memberRole] = await db
        .select({ id: roles.id })
        .from(roles)
        .where(eq(roles.slug, "member"))
        .limit(1);
      if (memberRole) {
        await db
          .insert(userRoles)
          .values({ userId: created.id, roleId: memberRole.id })
          .onConflictDoNothing();
      }
      return created.id;
    }
    // Conflict: either the username is taken (retry with a suffix) or a concurrent
    // sign-in just created this email — in that case use that row.
    const [raced] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    if (raced) return raced.id;
  }
  throw new Error("Could not allocate a unique username for OAuth sign-in.");
}
