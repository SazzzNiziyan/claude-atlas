import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();

vi.mock("@/auth", () => ({
  auth: () => authMock(),
}));

import { POST as bookmarkPost } from "@/app/api/bookmarks/route";
import { POST as reviewPost } from "@/app/api/reviews/route";
import { POST as commentPost } from "@/app/api/comments/route";
import { POST as reportPost } from "@/app/api/reports/route";
import { POST as progressPost } from "@/app/api/progress/route";
import { POST as submissionPost } from "@/app/api/submissions/route";
import { POST as videoBookmarkPost } from "@/app/api/videos/bookmark/route";
import { POST as videoProgressPost } from "@/app/api/videos/progress/route";
import { POST as lpProgressPost } from "@/app/api/videos/learning-path-progress/route";
import { POST as adminReviewPost } from "@/app/api/admin/review-queue/route";
import { POST as adminDiscoveryPost } from "@/app/api/admin/discovery/route";
import { POST as adminEvalsPost } from "@/app/api/admin/evals/route";
import { POST as adminUsersPost } from "@/app/api/admin/users/route";
import { POST as adminSettingsPost } from "@/app/api/admin/settings/route";
import { POST as adminVideoDiscoverPost } from "@/app/api/admin/videos/discover/route";
import { POST as adminVideoManagePost } from "@/app/api/admin/videos/manage/route";
import {
  GET as adminSourcesGet,
  POST as adminSourcesPost,
} from "@/app/api/admin/sources/route";
import {
  GET as preferencesGet,
  PUT as preferencesPut,
} from "@/app/api/preferences/route";
import { POST as sanityWebhookPost } from "@/app/api/webhooks/sanity/route";
import { GET as searchGet } from "@/app/api/search/route";
import { encodeSanitySignature } from "@/lib/sanity-signature";

function makeJsonReq(url: string, body: unknown = {}): Request {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("API Authentication, RBAC & Security Boundaries", () => {
  beforeEach(() => {
    authMock.mockReset();
  });

  it("returns 401 for unauthenticated calls to all protected user and admin routes", async () => {
    authMock.mockResolvedValue(null);

    const protectedHandlers: Array<() => Promise<Response>> = [
      () => bookmarkPost(makeJsonReq("http://localhost/api/bookmarks")),
      () => reviewPost(makeJsonReq("http://localhost/api/reviews")),
      () => commentPost(makeJsonReq("http://localhost/api/comments")),
      () => reportPost(makeJsonReq("http://localhost/api/reports")),
      () => progressPost(makeJsonReq("http://localhost/api/progress")),
      () => submissionPost(makeJsonReq("http://localhost/api/submissions")),
      () => videoBookmarkPost(makeJsonReq("http://localhost/api/videos/bookmark")),
      () => videoProgressPost(makeJsonReq("http://localhost/api/videos/progress")),
      () => lpProgressPost(makeJsonReq("http://localhost/api/videos/learning-path-progress")),
      () => adminReviewPost(makeJsonReq("http://localhost/api/admin/review-queue")),
      () => adminDiscoveryPost(makeJsonReq("http://localhost/api/admin/discovery")),
      () => adminEvalsPost(),
      () => adminUsersPost(makeJsonReq("http://localhost/api/admin/users")),
      () => adminSettingsPost(makeJsonReq("http://localhost/api/admin/settings")),
      () => adminVideoDiscoverPost(makeJsonReq("http://localhost/api/admin/videos/discover")),
      () => adminVideoManagePost(makeJsonReq("http://localhost/api/admin/videos/manage")),
      () => adminSourcesGet(),
      () => adminSourcesPost(makeJsonReq("http://localhost/api/admin/sources")),
      () => preferencesGet(),
      () =>
        preferencesPut(
          new Request("http://localhost/api/preferences", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ theme: "dark" }),
          }),
        ),
    ];

    for (const call of protectedHandlers) {
      const res = await call();
      expect(res.status).toBe(401);
    }
  });

  it("returns 403 when a standard member calls admin endpoints", async () => {
    authMock.mockResolvedValue({
      user: {
        id: "00000000-0000-0000-0000-000000000001",
        username: "member_user",
        roles: ["member"],
        permissions: ["tool:submit"],
      },
    });

    const adminHandlers: Array<() => Promise<Response>> = [
      () => adminReviewPost(makeJsonReq("http://localhost/api/admin/review-queue")),
      () => adminDiscoveryPost(makeJsonReq("http://localhost/api/admin/discovery")),
      () => adminEvalsPost(),
      () => adminUsersPost(makeJsonReq("http://localhost/api/admin/users")),
      () => adminSettingsPost(makeJsonReq("http://localhost/api/admin/settings")),
      () => adminVideoDiscoverPost(makeJsonReq("http://localhost/api/admin/videos/discover")),
      () => adminVideoManagePost(makeJsonReq("http://localhost/api/admin/videos/manage")),
      () => adminSourcesGet(),
      () => adminSourcesPost(makeJsonReq("http://localhost/api/admin/sources")),
    ];

    for (const call of adminHandlers) {
      const res = await call();
      expect(res.status).toBe(403);
    }

    const badThemeRes = await preferencesPut(
      new Request("http://localhost/api/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: "neon_invalid" }),
      }),
    );
    expect(badThemeRes.status).toBe(400);
  });

  it("rejects non-HTTPS source URLs on community submissions", async () => {
    authMock.mockResolvedValue({
      user: {
        id: "00000000-0000-0000-0000-000000000002",
        username: "contributor",
        roles: ["contributor"],
        permissions: ["tool:submit"],
      },
    });

    const res = await submissionPost(
      makeJsonReq("http://localhost/api/submissions", {
        submissionType: "mcp",
        title: "Insecure HTTP MCP",
        tagline: "Should be blocked because URL is plain HTTP",
        description: "Testing deterministic HTTPS enforcement on community submissions.",
        sourceUrl: "http://169.254.169.254/latest/meta-data/",
      }),
    );
    expect(res.status).toBe(400);
  });

  it("verifies Sanity webhooks using Sanity's real t=/v1= signature format", async () => {
    process.env.SANITY_WEBHOOK_SECRET = "test-sanity-webhook-secret";
    const body = JSON.stringify({
      _id: "doc-1",
      _type: "tutorial",
      slug: { current: "test-doc" },
      title: "Test Doc",
    });
    const post = (signature: string, payload = body) =>
      sanityWebhookPost(
        new Request("http://localhost/api/webhooks/sanity", {
          method: "POST",
          headers: { "sanity-webhook-signature": signature },
          body: payload,
        }),
      );

    expect((await post("invalid")).status).toBe(401);

    // The previous (incorrect) hex-of-body format must not be accepted.
    const legacyHex = createHmac("sha256", "test-sanity-webhook-secret").update(body).digest("hex");
    expect((await post(`sha256=${legacyHex}`)).status).toBe(401);

    // Signed with the wrong secret.
    expect((await post(encodeSanitySignature(body, "other-secret"))).status).toBe(401);

    // Replay of an old (but otherwise valid) delivery.
    const stale = encodeSanitySignature(body, "test-sanity-webhook-secret", Date.now() - 10 * 60 * 1000);
    expect((await post(stale)).status).toBe(401);

    // Signature valid for a different body (tampering).
    const tampered = encodeSanitySignature(body, "test-sanity-webhook-secret");
    expect((await post(tampered, body.replace("Test Doc", "Evil Doc"))).status).toBe(401);

    // A genuine Sanity signature passes verification and reaches the DB layer
    // (which may be offline in unit tests, so anything but 401 is accepted here).
    const goodRes = await post(encodeSanitySignature(body, "test-sanity-webhook-secret"));
    expect(goodRes.status).not.toBe(401);
  });

  it("returns 400, not 500, for a correctly signed but malformed Sanity webhook body", async () => {
    process.env.SANITY_WEBHOOK_SECRET = "test-sanity-webhook-secret";
    const body = "{not json";
    const res = await sanityWebhookPost(
      new Request("http://localhost/api/webhooks/sanity", {
        method: "POST",
        headers: {
          "sanity-webhook-signature": encodeSanitySignature(body, "test-sanity-webhook-secret"),
        },
        body,
      }),
    );
    expect(res.status).toBe(400);
  });

  it("rejects unsafe SSRF or plain-HTTP URLs on /api/admin/sources", async () => {
    authMock.mockResolvedValue({
      user: {
        id: "00000000-0000-0000-0000-000000000003",
        username: "admin",
        roles: ["admin"],
        permissions: ["discovery:trigger", "admin:config"],
      },
    });

    const ssrfRes = await adminSourcesPost(
      makeJsonReq("http://localhost/api/admin/sources", {
        action: "add_source",
        name: "Unsafe Local",
        baseUrl: "https://169.254.169.254/latest/meta-data",
        sourceType: "registry",
      }),
    );
    expect(ssrfRes.status).toBe(400);
  });

  it("returns grounded cross-catalog search results across verified ecosystem sources via /api/search", async () => {
    const res = await searchGet(
      new Request("http://localhost/api/search?q=context7&scope=all"),
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.counts.tools).toBeGreaterThan(0);

    const officialCourses = await searchGet(
      new Request("http://localhost/api/search?type=course&origin=official&scope=tools"),
    );
    expect(officialCourses.status).toBe(200);
    const courseData = await officialCourses.json();
    expect(courseData.counts.tools).toBeGreaterThanOrEqual(25);
  });
});
