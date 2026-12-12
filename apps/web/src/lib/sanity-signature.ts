import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Sanity GROQ-webhook signatures, matching @sanity/webhook v4:
 *
 *   sanity-webhook-signature: t=<unix ms>,v1=<base64url(HMAC-SHA256(secret, `${t}.${rawBody}`))>
 *
 * The timestamp is part of the signed payload, so it is also used to reject replays.
 */
export const SANITY_SIGNATURE_HEADER = "sanity-webhook-signature";
export const SANITY_SIGNATURE_TOLERANCE_MS = 5 * 60 * 1000;

const HEADER_REGEX = /^t=(\d+)[, ]+v1=([^, ]+)$/;

function sign(rawBody: string, timestamp: number, secret: string): string {
  return createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("base64url");
}

/** Produces a header value exactly like Sanity does (used by tests and local tooling). */
export function encodeSanitySignature(rawBody: string, secret: string, timestamp = Date.now()): string {
  return `t=${timestamp},v1=${sign(rawBody, timestamp, secret)}`;
}

export function verifySanitySignature(
  rawBody: string,
  header: string | null,
  secret: string | undefined,
  now = Date.now(),
): boolean {
  if (!secret || !header || !rawBody) return false;
  const match = header.trim().match(HEADER_REGEX);
  if (!match) return false;

  const timestamp = Number.parseInt(match[1], 10);
  if (!Number.isFinite(timestamp) || Math.abs(now - timestamp) > SANITY_SIGNATURE_TOLERANCE_MS) {
    return false;
  }

  const expected = Buffer.from(sign(rawBody, timestamp, secret));
  const provided = Buffer.from(match[2]);
  return expected.length === provided.length && timingSafeEqual(expected, provided);
}
