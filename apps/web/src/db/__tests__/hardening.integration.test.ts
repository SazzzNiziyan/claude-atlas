import { randomUUID } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

/**
 * DB-backed behavioural tests for the security/data-integrity fixes. Like
 * live-schema.integration.test.ts they run only with RUN_DB_INTEGRATION=1 against
 * a migrated + seeded database (the `db-integration` CI job). Every row they
 * create uses a random suffix and is removed in afterAll.
 */
const enabled = process.env.RUN_DB_INTEGRATION === "1" && !!process.env.DATABASE_URL;

const authMock = vi.fn();
vi.mock("@/auth", () => ({ auth: () => authMock() }));

import { POST as adminReviewPost } from "@/app/api/admin/review-queue/route";
import { POST as adminUsersPost } from "@/app/api/admin/users/route";
import { db, pgClient } from "@/db";
import {
  comments,
  reviewQueues,
  roles,
  submissions,
  tools,
  userRoles,
  users,
} from "@/db/schema";
import { loadSessionClaims, OAuthLinkRefusedError, resolveOAuthUser } from "@/lib/auth-users";
import { REPORTS_TO_AUTO_FLAG, reportComment } from "@/lib/comment-reports";

const run = randomUUID().slice(0, 8);
const createdUserIds: string[] = [];

async function makeUser(label: string, opts: { isActive?: boolean } = {}): Promise<string> {
  const [u] = await db
    .insert(users)
    .values({
      name: `Test ${label}`,
      username: `t_${label}_${run}`,
      email: `${label}.${run}@test.invalid`,
      isActive: opts.isActive ?? true,
    })
    .returning({ id: users.id });
  createdUserIds.push(u.id);
  return u.id;
}

function post(url: string, body: unknown): Request {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe.skipIf(!enabled)("Live database: hardening behaviour", () => {
  let adminId: string;

  beforeAll(async () => {
    const [admin] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, "admin@claudeatlas.local"))
      .limit(1);
    if (!admin) {
      throw new Error(
        'Seeded administrator "admin@claudeatlas.local" was not found. Ensure the database is migrated and seeded with SEED_DEV_FIXTURES=true (and NODE_ENV !== "production").',
      );
    }
    adminId = admin.id;
    authMock.mockResolvedValue({
      user: {
        id: adminId,
        username: "elena_admin",
        roles: ["admin"],
        permissions: ["discovery:approve", "admin:users"],
      },
    });
  });

  afterAll(async () => {
    if (createdUserIds.length > 0) {
      await db.delete(tools).where(sql`${tools.slug} LIKE ${`%-${run}`}`);
      await db.delete(users).where(inArray(users.id, createdUserIds));
    }
    await pgClient.end();
  });

  it("hides a comment only after enough distinct reporters, and ignores duplicate reports", async () => {
    const author = await makeUser("author");
    const [comment] = await db
      .insert(comments)
      .values({ userId: author, targetType: "discussion", body: "A perfectly fine comment" })
      .returning({ id: comments.id });

    const reporters = [];
    for (let i = 0; i < REPORTS_TO_AUTO_FLAG; i++) reporters.push(await makeUser(`rep${i}`));

    const first = await reportComment(reporters[0], comment.id, "spam?");
    expect(first).toMatchObject({ alreadyReported: false, flagged: false });

    const dup = await reportComment(reporters[0], comment.id, "spam again");
    expect(dup.alreadyReported).toBe(true);

    for (let i = 1; i < REPORTS_TO_AUTO_FLAG - 1; i++) {
      expect((await reportComment(reporters[i], comment.id, "spam")).flagged).toBe(false);
    }
    const [stillVisible] = await db
      .select({ s: comments.moderationStatus })
      .from(comments)
      .where(eq(comments.id, comment.id));
    expect(stillVisible.s).toBe("visible");

    const last = await reportComment(reporters[REPORTS_TO_AUTO_FLAG - 1], comment.id, "spam");
    expect(last.flagged).toBe(true);

    const queued = await db
      .select({ id: reviewQueues.id })
      .from(reviewQueues)
      .where(sql`${reviewQueues.candidatePayload}->>'commentId' = ${comment.id}`);
    expect(queued).toHaveLength(REPORTS_TO_AUTO_FLAG);
  });

  it("links OAuth identities safely and ends sessions of deactivated users", async () => {
    const provider = `test-${run}`;
    const created = await resolveOAuthUser({
      provider,
      providerAccountId: "acct-1",
      type: "oauth",
      email: `oauth.${run}@test.invalid`,
      emailVerified: false,
      name: "OAuth Person",
      image: null,
    });
    createdUserIds.push(created);
    expect(await resolveOAuthUser({
      provider,
      providerAccountId: "acct-1",
      type: "oauth",
      email: "changed@test.invalid",
      emailVerified: false,
      name: null,
      image: null,
    })).toBe(created);

    const claims = await loadSessionClaims(created);
    expect(claims?.roles).toContain("member");

    // Unverified provider email must not take over an existing local account.
    const local = await makeUser("local");
    const localEmail = `local.${run}@test.invalid`;
    await expect(
      resolveOAuthUser({
        provider,
        providerAccountId: "acct-2",
        type: "oauth",
        email: localEmail,
        emailVerified: false,
        name: null,
        image: null,
      }),
    ).rejects.toBeInstanceOf(OAuthLinkRefusedError);

    // A verified email links to the existing account.
    expect(
      await resolveOAuthUser({
        provider,
        providerAccountId: "acct-3",
        type: "oauth",
        email: localEmail,
        emailVerified: true,
        name: null,
        image: null,
      }),
    ).toBe(local);

    await db.update(users).set({ isActive: false }).where(eq(users.id, local));
    expect(await loadSessionClaims(local)).toBeNull();
  });

  it("decides a review-queue item exactly once and refuses slug collisions", async () => {
    const submitter = await makeUser("submitter");
    const [existingTool] = await db.select({ slug: tools.slug }).from(tools).limit(1);

    async function queueSubmission(slug: string) {
      const [sub] = await db
        .insert(submissions)
        .values({
          submitterId: submitter,
          submissionType: "mcp",
          title: `Submission ${slug}`,
          proposedSlug: slug,
          payload: { tagline: "t", description: "d" },
          sourceUrl: "https://example.com/tool",
        })
        .returning({ id: submissions.id });
      const [q] = await db
        .insert(reviewQueues)
        .values({
          queueType: "community_submission",
          submissionId: sub.id,
          candidateTitle: slug,
          candidatePayload: {},
          evidence: {},
          status: "pending",
        })
        .returning({ id: reviewQueues.id });
      return q.id;
    }

    // Slug collision: 409, nothing committed, item still pending, existing tool untouched.
    const collidingQueue = await queueSubmission(existingTool.slug);
    const collision = await adminReviewPost(
      post("http://localhost/api/admin/review-queue", { queueId: collidingQueue, decision: "approved" }),
    );
    expect(collision.status).toBe(409);
    const [stillPending] = await db
      .select({ status: reviewQueues.status })
      .from(reviewQueues)
      .where(eq(reviewQueues.id, collidingQueue));
    expect(stillPending.status).toBe("pending");

    // Fresh slug: first approval succeeds, the second is rejected as already decided.
    const slug = `new-tool-${run}`;
    const queueId = await queueSubmission(slug);
    const ok = await adminReviewPost(
      post("http://localhost/api/admin/review-queue", { queueId, decision: "approved" }),
    );
    expect(ok.status).toBe(200);
    const again = await adminReviewPost(
      post("http://localhost/api/admin/review-queue", { queueId, decision: "rejected" }),
    );
    expect(again.status).toBe(409);

    const [tool] = await db
      .select({ originKind: tools.originKind, status: tools.publicationStatus })
      .from(tools)
      .where(eq(tools.slug, slug));
    expect(tool).toEqual({ originKind: "user_submitted", status: "published" });
  });

  it("refuses to demote the last remaining admin", async () => {
    const admins = await db
      .select({ userId: userRoles.userId })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(roles.slug, "admin"));
    expect(admins.map((a) => a.userId)).toEqual([adminId]);

    const res = await adminUsersPost(
      post("http://localhost/api/admin/users", { userId: adminId, roleSlug: "member" }),
    );
    expect(res.status).toBe(409);

    const [stillAdmin] = await db
      .select({ userId: userRoles.userId })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(and(eq(roles.slug, "admin"), eq(userRoles.userId, adminId)));
    expect(stillAdmin).toBeDefined();
  });
});
