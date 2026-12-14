import { cache } from "react";
import { auth } from "@/auth";

/**
 * Request-scoped session lookup. The root layout, site header, and pages all need the
 * session; React `cache` makes them share one `auth()` call per server render, so a
 * stale-JWT claims refresh hits the database once instead of once per caller.
 * Errors resolve to `null`, matching the existing `auth().catch(() => null)` callers.
 */
export const getSession = cache(async () => auth().catch(() => null));
