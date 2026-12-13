import { describe, expect, it } from "vitest";
import { checkBodySize, checkCsrf, MAX_API_BODY_BYTES } from "@/lib/request-guard";

const URL_ = "https://atlas.example/api/comments";
const h = (init: Record<string, string>) => new Headers({ host: "atlas.example", ...init });

describe("CSRF origin guard", () => {
  it("allows same-origin state-changing requests", () => {
    expect(checkCsrf("POST", "/api/comments", h({ origin: "https://atlas.example" }), URL_)).toEqual({ ok: true });
    expect(checkCsrf("POST", "/api/comments", h({ "sec-fetch-site": "same-origin" }), URL_)).toEqual({ ok: true });
  });

  it("blocks cross-origin and cross-site writes", () => {
    for (const headers of [
      h({ origin: "https://evil.example" }),
      h({ origin: "https://sub.atlas.example" }), // same-site subdomain: SameSite=Lax would allow it
      h({ origin: "null" }),
      h({ "sec-fetch-site": "cross-site" }),
      h({ "sec-fetch-site": "same-site" }),
    ]) {
      const r = checkCsrf("POST", "/api/bookmarks", headers, URL_);
      expect(r.ok).toBe(false);
    }
    expect(checkCsrf("DELETE", "/api/x", h({ origin: "https://evil.example" }), URL_).ok).toBe(false);
  });

  it("honours the proxy host and configured trusted origins", () => {
    const behindProxy = new Headers({ host: "web:3000", "x-forwarded-host": "atlas.example", origin: "https://atlas.example" });
    expect(checkCsrf("POST", "/api/reviews", behindProxy, "http://web:3000/api/reviews").ok).toBe(true);
    const other = h({ origin: "https://admin.atlas.example" });
    expect(checkCsrf("POST", "/api/reviews", other, URL_, "https://admin.atlas.example").ok).toBe(true);
  });

  it("ignores safe methods, non-API paths and self-authenticating endpoints", () => {
    const evil = h({ origin: "https://evil.example" });
    expect(checkCsrf("GET", "/api/search", evil, URL_).ok).toBe(true);
    expect(checkCsrf("POST", "/marketly", evil, URL_).ok).toBe(true);
    expect(checkCsrf("POST", "/api/auth/callback/credentials", evil, URL_).ok).toBe(true); // Auth.js CSRF token
    expect(checkCsrf("POST", "/api/webhooks/sanity", evil, URL_).ok).toBe(true); // HMAC signed
  });

  it("allows non-browser clients that send neither Origin nor Sec-Fetch-Site", () => {
    expect(checkCsrf("POST", "/api/comments", h({}), URL_).ok).toBe(true);
  });
});

describe("API body size guard", () => {
  it("rejects oversized or malformed Content-Length", () => {
    expect(checkBodySize("POST", "/api/x", new Headers({ "content-length": String(MAX_API_BODY_BYTES + 1) }))).toMatchObject({ ok: false, status: 413 });
    expect(checkBodySize("POST", "/api/x", new Headers({ "content-length": "abc" }))).toMatchObject({ ok: false, status: 400 });
    expect(checkBodySize("POST", "/api/x", new Headers({ "content-length": "100" })).ok).toBe(true);
    expect(checkBodySize("GET", "/api/x", new Headers({ "content-length": "999999999" })).ok).toBe(true);
  });
});
