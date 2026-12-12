/**
 * Best-effort client IP for rate limiting.
 *
 * The left-most X-Forwarded-For entry is supplied by the client and trivially
 * spoofable, so it is never used. Prefer X-Real-IP (set by the edge proxy /
 * hosting platform), then the right-most X-Forwarded-For entry, which is the one
 * appended by the proxy closest to this server.
 */
export function getClientIp(headers: Headers): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((h) => h.trim())
      .filter(Boolean);
    const nearest = hops[hops.length - 1];
    if (nearest) return nearest;
  }
  return "unknown";
}
