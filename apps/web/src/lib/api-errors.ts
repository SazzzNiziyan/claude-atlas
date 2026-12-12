import { NextResponse } from "next/server";

/** An error whose message is safe to show to the client, with an explicit HTTP status. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Postgres SQLSTATE of an error, unwrapping Drizzle's query-error wrapper if present. */
export function pgErrorCode(err: unknown): string | undefined {
  for (let e: unknown = err, depth = 0; e && depth < 4; depth++) {
    const code = (e as { code?: unknown }).code;
    if (typeof code === "string") return code;
    e = (e as { cause?: unknown }).cause;
  }
  return undefined;
}

const CONNECTION_ERROR_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ETIMEDOUT",
  "ENOTFOUND",
  "CONNECT_TIMEOUT",
  "57P01", // admin_shutdown
  "57P03", // cannot_connect_now
  "53300", // too_many_connections
]);

/**
 * Convert an unexpected error into a client-safe response.
 *
 * Raw driver messages (table, column and constraint names) are logged on the
 * server and never returned. Constraint violations map to 4xx so clients can
 * distinguish their own mistakes from outages.
 */
export function errorResponse(err: unknown, context: string): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }

  const code = pgErrorCode(err);
  switch (code) {
    case "23505":
      return NextResponse.json({ error: "A record with these details already exists." }, { status: 409 });
    case "23503":
      return NextResponse.json({ error: "A referenced record does not exist." }, { status: 400 });
    case "23502":
    case "23514":
    case "22P02":
    case "22001":
      return NextResponse.json({ error: "The request contains invalid data." }, { status: 400 });
  }

  console.error(`[api] ${context} failed`, err);
  if (code && (CONNECTION_ERROR_CODES.has(code) || code.startsWith("08"))) {
    return NextResponse.json({ error: "Service temporarily unavailable." }, { status: 503 });
  }
  return NextResponse.json({ error: "Internal server error." }, { status: 500 });
}
