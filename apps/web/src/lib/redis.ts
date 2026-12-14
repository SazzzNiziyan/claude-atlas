import { createClient } from "redis";

/**
 * Shared, lazily connected Redis client (REDIS_URL). Returns null when Redis is not
 * configured or unreachable; after a failed connect it waits 30s before retrying, so
 * an outage costs at most one 1s connect attempt per window instead of per request.
 * Callers must treat Redis as optional and fall back to their own path.
 */
export type RedisClient = ReturnType<typeof createClient>;

let client: RedisClient | null = null;
let connecting: Promise<RedisClient | null> | null = null;
let retryAfter = 0;

export async function getRedis(): Promise<RedisClient | null> {
  const url = process.env.REDIS_URL;
  if (!url || Date.now() < retryAfter) return null;
  if (client?.isReady) return client;
  // Concurrent callers share one connection attempt.
  connecting ??= (async () => {
    try {
      const c = createClient({
        url,
        socket: { connectTimeout: 1_000, reconnectStrategy: false },
      });
      c.on("error", () => {
        // Handled by callers' fallbacks; prevents unhandled 'error' events.
      });
      await c.connect();
      client = c;
      return c;
    } catch {
      client = null;
      retryAfter = Date.now() + 30_000;
      return null;
    } finally {
      connecting = null;
    }
  })();
  return connecting;
}
