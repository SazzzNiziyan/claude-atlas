/**
 * Request guards applied by middleware.ts to /api routes (edge-runtime safe).
 *
 * CSRF: state-changing API calls authenticate with the Auth.js session cookie
 * (SameSite=Lax). Lax does not stop same-site subdomains or some top-level POST
 * flows, so state-changing requests must also come from this site's own origin.
 * Browsers always send Origin on cross-origin POST/PUT/PATCH/DELETE, and
 * Sec-Fetch-Site on modern browsers. Requests with neither header are
 * non-browser clients, which cannot carry a victim's ambient cookies.
 */

const STATE_CHANGING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** Paths with their own request authentication (Auth.js CSRF token, HMAC signature). */
const CSRF_EXEMPT_PREFIXES = ["/api/auth/", "/api/webhooks/"];

/** Largest accepted /api request body. The biggest legitimate payload (RAG text) is far smaller. */
export const MAX_API_BODY_BYTES = 256 * 1024;

export type GuardResult = { ok: true } | { ok: false; status: number; error: string };

function hostOf(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).host.toLowerCase();
  } catch {
    return null;
  }
}

export function allowedHosts(headers: Headers, requestUrl: string, extraOrigins: string | undefined): Set<string> {
  const hosts = new Set<string>();
  const forwarded = headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = headers.get("host")?.trim();
  if (forwarded) hosts.add(forwarded.toLowerCase());
  if (host) hosts.add(host.toLowerCase());
  const own = hostOf(requestUrl);
  if (own) hosts.add(own);
  for (const o of (extraOrigins ?? "").split(",")) {
    const h = hostOf(o.trim());
    if (h) hosts.add(h);
  }
  return hosts;
}

export function checkCsrf(
  method: string,
  pathname: string,
  headers: Headers,
  requestUrl: string,
  extraOrigins?: string,
): GuardResult {
  if (!STATE_CHANGING.has(method.toUpperCase())) return { ok: true };
  if (!pathname.startsWith("/api/")) return { ok: true };
  if (CSRF_EXEMPT_PREFIXES.some((p) => pathname.startsWith(p))) return { ok: true };

  const origin = headers.get("origin");
  if (origin && origin !== "null") {
    const originHost = hostOf(origin);
    if (originHost && allowedHosts(headers, requestUrl, extraOrigins).has(originHost)) return { ok: true };
    return { ok: false, status: 403, error: "Cross-origin request blocked." };
  }
  if (origin === "null") return { ok: false, status: 403, error: "Cross-origin request blocked." };

  const site = headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return { ok: false, status: 403, error: "Cross-site request blocked." };
  }
  return { ok: true };
}

export function checkBodySize(method: string, pathname: string, headers: Headers): GuardResult {
  if (!STATE_CHANGING.has(method.toUpperCase()) || !pathname.startsWith("/api/")) return { ok: true };
  const raw = headers.get("content-length");
  if (raw === null) return { ok: true };
  const len = Number(raw);
  if (!Number.isFinite(len) || len < 0) return { ok: false, status: 400, error: "Invalid Content-Length." };
  if (len > MAX_API_BODY_BYTES) return { ok: false, status: 413, error: "Request body too large." };
  return { ok: true };
}
