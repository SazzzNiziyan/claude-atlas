import { describe, expect, it } from "vitest";
import { ApiError, errorResponse, pgErrorCode } from "@/lib/api-errors";
import { claimsAreStale, SESSION_CLAIMS_REFRESH_MS, usernameBaseFrom } from "@/lib/auth-users";
import { escapeLikePattern } from "@/lib/catalog";
import { getClientIp } from "@/lib/client-ip";
import { hashPasswordAsync, verifyPassword, verifyPasswordAsync } from "@/lib/password";
import { rateLimit, resetRateLimitsForTests } from "@/lib/rate-limit";
import { encodeSanitySignature, verifySanitySignature } from "@/lib/sanity-signature";

describe("getClientIp", () => {
  it("ignores the client-controlled left-most X-Forwarded-For entry", () => {
    const h = new Headers({ "x-forwarded-for": "6.6.6.6, 10.0.0.1, 203.0.113.9" });
    expect(getClientIp(h)).toBe("203.0.113.9");
  });
  it("prefers X-Real-IP set by the edge proxy", () => {
    const h = new Headers({ "x-real-ip": "198.51.100.4", "x-forwarded-for": "6.6.6.6" });
    expect(getClientIp(h)).toBe("198.51.100.4");
  });
  it("falls back to 'unknown'", () => {
    expect(getClientIp(new Headers())).toBe("unknown");
  });
});

describe("escapeLikePattern", () => {
  it("escapes LIKE wildcards and backslashes", () => {
    expect(escapeLikePattern("100%_off\\")).toBe("100\\%\\_off\\\\");
    expect(escapeLikePattern("plain mcp")).toBe("plain mcp");
  });
});

describe("errorResponse", () => {
  it("never leaks raw driver messages", async () => {
    const res = errorResponse(new Error('relation "secret_table" does not exist'), "test");
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("secret_table");
  });
  it("maps unique and FK violations (including Drizzle-wrapped) to 4xx", async () => {
    const unique = Object.assign(new Error("dup key users_email_idx"), { code: "23505" });
    const wrapped = Object.assign(new Error("Failed query"), { cause: unique });
    expect(pgErrorCode(wrapped)).toBe("23505");
    const res = errorResponse(wrapped, "test");
    expect(res.status).toBe(409);
    expect(JSON.stringify(await res.json())).not.toContain("users_email_idx");
    expect(errorResponse(Object.assign(new Error("fk"), { code: "23503" }), "t").status).toBe(400);
  });
  it("maps connection failures to 503 and passes ApiError through", async () => {
    expect(errorResponse(Object.assign(new Error("x"), { code: "ECONNREFUSED" }), "t").status).toBe(503);
    const res = errorResponse(new ApiError(409, "Already decided"), "t");
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "Already decided" });
  });
});

describe("session claim refresh", () => {
  it("treats missing or old timestamps as stale", () => {
    const now = 1_000_000_000;
    expect(claimsAreStale(undefined, now)).toBe(true);
    expect(claimsAreStale(now - SESSION_CLAIMS_REFRESH_MS, now)).toBe(true);
    expect(claimsAreStale(now - 1_000, now)).toBe(false);
  });
  it("derives safe usernames for OAuth users", () => {
    expect(usernameBaseFrom("Jane.Doe+x@example.com")).toBe("jane_doe_x");
    expect(usernameBaseFrom("a@b.c")).toBe("member");
    expect(usernameBaseFrom(null)).toBe("member");
  });
});

describe("async password hashing", () => {
  it("round-trips and is compatible with the sync verifier used for seeded users", async () => {
    const hash = await hashPasswordAsync("AtlasSecurePass!2026");
    expect(await verifyPasswordAsync("AtlasSecurePass!2026", hash)).toBe(true);
    expect(await verifyPasswordAsync("wrong-password", hash)).toBe(false);
    expect(verifyPassword("AtlasSecurePass!2026", hash)).toBe(true);
  });
});

describe("rateLimit (in-memory fallback)", () => {
  it("blocks after the limit within a window", async () => {
    const prev = process.env.REDIS_URL;
    delete process.env.REDIS_URL;
    resetRateLimitsForTests();
    const results = [];
    for (let i = 0; i < 4; i++) results.push((await rateLimit("test:key", 3, 60)).allowed);
    expect(results).toEqual([true, true, true, false]);
    expect((await rateLimit("test:other", 3, 60)).allowed).toBe(true);
    if (prev !== undefined) process.env.REDIS_URL = prev;
  });
});

describe("verifySanitySignature", () => {
  it("accepts a fresh signature and rejects stale or malformed ones", () => {
    const body = '{"_id":"x"}';
    const now = Date.now();
    expect(verifySanitySignature(body, encodeSanitySignature(body, "s", now), "s", now)).toBe(true);
    expect(
      verifySanitySignature(body, encodeSanitySignature(body, "s", now - 6 * 60_000), "s", now),
    ).toBe(false);
    expect(verifySanitySignature(body, "t=abc,v1=zzz", "s", now)).toBe(false);
    expect(verifySanitySignature(body, encodeSanitySignature(body, "s", now), undefined, now)).toBe(false);
  });
});
