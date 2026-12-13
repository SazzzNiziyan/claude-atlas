import { createClient } from "redis";

/**
 * Fixed-window rate limiter for abuse-prone endpoints (sign-in, registration).
 *
 * Uses Redis when REDIS_URL is reachable so limits hold across instances; falls
 * back to a per-process in-memory window otherwise (still blocks a single
 * attacker hammering one instance). A Redis outage never blocks legitimate users.
 */
type RedisClient = ReturnType<typeof createClient>;

let client: RedisClient | null = null;
let retryAfter = 0;
const memory = new Map<string, { count: number; resetAt: number }>();

async function getRedis(): Promise<RedisClient | null> {
  const url = process.env.REDIS_URL;
  if (!url || Date.now() < retryAfter) return null;
  if (client?.isReady) return client;
  try {
    const c = createClient({
      url,
      socket: { connectTimeout: 1_000, reconnectStrategy: false },
    });
    c.on("error", () => {
      // Handled by the fallback below; prevents unhandled 'error' events.
    });
    await c.connect();
    client = c;
    return c;
  } catch {
    client = null;
    retryAfter = Date.now() + 30_000;
    return null;
  }
}

export type RateLimitResult = { allowed: boolean; retryAfterSeconds: number };

export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const redisKey = `atlas:web:ratelimit:${key}`;
  const redis = await getRedis();
  if (redis) {
    try {
      const count = await redis.incr(redisKey);
      if (count === 1) await redis.expire(redisKey, windowSeconds);
      const ttl = await redis.ttl(redisKey);
      return { allowed: count <= limit, retryAfterSeconds: Math.max(ttl, 0) };
    } catch {
      // Fall through to in-memory limiting.
    }
  }

  const now = Date.now();
  if (memory.size > 10_000) {
    for (const [k, v] of memory) if (v.resetAt <= now) memory.delete(k);
  }
  const entry = memory.get(redisKey);
  if (!entry || entry.resetAt <= now) {
    memory.set(redisKey, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { allowed: true, retryAfterSeconds: windowSeconds };
  }
  entry.count += 1;
  return {
    allowed: entry.count <= limit,
    retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
  };
}

/** Test helper: clear in-memory windows. */
export function resetRateLimitsForTests(): void {
  memory.clear();
}

/** Per-user write limits for user-generated content (spam/abuse control). */
export const UGC_LIMITS = {
  comment: { limit: 20, windowSeconds: 10 * 60 },
  report: { limit: 20, windowSeconds: 10 * 60 },
  review: { limit: 10, windowSeconds: 60 * 60 },
  submission: { limit: 10, windowSeconds: 60 * 60 },
} as const;

/** Returns a 429 response when the user exceeded the action's limit, else null. */
export async function limitUserAction(
  userId: string,
  action: keyof typeof UGC_LIMITS,
): Promise<Response | null> {
  const { limit, windowSeconds } = UGC_LIMITS[action];
  const result = await rateLimit(`ugc:${action}:${userId}`, limit, windowSeconds);
  if (result.allowed) return null;
  return Response.json(
    { error: "Too many requests. Please try again later." },
    { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds) } },
  );
}
