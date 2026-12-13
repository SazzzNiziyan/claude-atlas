import { timingSafeEqual } from "node:crypto";
import { internalServiceToken } from "@/lib/internal-service";

const PLACEHOLDERS = new Set(["", "replace_with_internal_hmac_or_bearer_token", "changeme", "change_me"]);

/** The configured internal token, or null when unset, too short or a placeholder (fail closed). */
export function usableInternalToken(): string | null {
  const token = internalServiceToken().trim();
  if (token.length < 16 || PLACEHOLDERS.has(token.toLowerCase())) return null;
  return token;
}

/** Verify `Authorization: Bearer <INTERNAL_SERVICE_TOKEN>` for service-to-service calls. */
export function verifyInternalBearer(request: Request): boolean {
  const expected = usableInternalToken();
  if (!expected) return false;
  const header = request.headers.get("authorization") ?? "";
  const presented = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  const a = Buffer.from(presented);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
