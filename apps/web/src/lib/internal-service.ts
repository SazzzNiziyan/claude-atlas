/**
 * Shared settings for server-side calls from the web app to the GenAI service.
 *
 * There is deliberately no fallback token: if INTERNAL_SERVICE_TOKEN is unset the
 * GenAI service rejects the request (it fails closed on missing or placeholder
 * tokens), instead of silently authenticating with a publicly known default.
 */
export function internalServiceToken(): string {
  return process.env.INTERNAL_SERVICE_TOKEN ?? "";
}

/** Upper bounds so a hung GenAI service cannot pin web request handlers indefinitely. */
export const GENAI_TIMEOUT_MS = {
  health: 5_000,
  interactive: 60_000,
  admin: 180_000,
} as const;
