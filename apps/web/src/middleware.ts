import { NextResponse, type NextRequest } from "next/server";
import { checkBodySize, checkCsrf } from "@/lib/request-guard";

/**
 * API request guards: same-origin enforcement for state-changing calls (CSRF)
 * and a request-size cap. Authentication/authorization stays in each route.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  for (const result of [
    checkBodySize(request.method, pathname, request.headers),
    checkCsrf(request.method, pathname, request.headers, request.url, process.env.CSRF_TRUSTED_ORIGINS),
  ]) {
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
