import { getRedis } from "@/lib/redis";

/**
 * Two-level cache for PUBLIC, non-personalised read models (catalogue highlights,
 * Marketly facet counts). Never pass user-specific data through this module.
 *
 * L1: per-process memory. Fast, but lost on every Render restart / spin-down.
 * L2: Redis (optional). Survives restarts, so a cold instance can serve a page
 *     without running full-table aggregations or waking a suspended Neon compute.
 *
 * Guarantees:
 * - Concurrent misses for one key share a single load (no stampede).
 * - Results rejected by `shouldCache` (e.g. snapshot fallbacks while the DB is down)
 *   and thrown errors are never cached, so an outage is not remembered after recovery.
 * - Redis is best-effort: slow or failing Redis falls through to the loader.
 * - `invalidatePublicCache()` clears both levels; a load that started before the
 *   invalidation cannot write its (possibly stale) result back afterwards.
 */

const KEY_PREFIX = "atlas:web:public:";
/** Cap on L1 lifetime, so a long-TTL entry is still re-read from L2 regularly. */
const L1_MAX_TTL_MS = 60_000;
/** Redis reads slower than this are abandoned in favour of the loader. */
const REDIS_READ_TIMEOUT_MS = 250;
const PERF_LOG_THRESHOLD_MS = 200;

const memory = new Map<string, { value: unknown; expiresAt: number }>();
const inflight = new Map<string, Promise<unknown>>();
let generation = 0;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    promise,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms).unref?.()),
  ]);
}

async function readL2<T>(key: string): Promise<T | undefined> {
  try {
    const redis = await getRedis();
    if (!redis) return undefined;
    const raw = await withTimeout(redis.get(KEY_PREFIX + key), REDIS_READ_TIMEOUT_MS);
    return typeof raw === "string" ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return undefined;
  }
}

function writeL2(key: string, value: unknown, ttlSeconds: number): void {
  void (async () => {
    try {
      const redis = await getRedis();
      await redis?.set(KEY_PREFIX + key, JSON.stringify(value), { EX: ttlSeconds });
    } catch {
      // Best-effort: the value is still cached in L1.
    }
  })();
}

export async function cachedPublic<T>(
  key: string,
  ttlSeconds: number,
  load: () => Promise<T>,
  options: { shouldCache?: (value: T) => boolean; l2?: boolean } = {},
): Promise<T> {
  const hit = memory.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value as T;

  const pending = inflight.get(key);
  if (pending) return pending as Promise<T>;

  const startedGeneration = generation;
  const useL2 = options.l2 !== false;
  // With Redis behind it, L1 is capped so entries are re-read from L2 regularly.
  // Memory-only entries use the full TTL.
  const l1Ttl = useL2 ? Math.min(ttlSeconds * 1000, L1_MAX_TTL_MS) : ttlSeconds * 1000;

  const run = (async () => {
    if (useL2) {
      const fromRedis = await readL2<T>(key);
      if (fromRedis !== undefined) {
        if (startedGeneration === generation) {
          memory.set(key, { value: fromRedis, expiresAt: Date.now() + l1Ttl });
        }
        return fromRedis;
      }
    }

    const started = performance.now();
    const value = await load();
    const ms = performance.now() - started;
    if (ms >= PERF_LOG_THRESHOLD_MS) {
      console.info(`[PERF] cache miss ${key}: ${Math.round(ms)}ms`);
    }

    const cacheable = options.shouldCache ? options.shouldCache(value) : true;
    if (cacheable && startedGeneration === generation) {
      memory.set(key, { value, expiresAt: Date.now() + l1Ttl });
      if (useL2) writeL2(key, value, ttlSeconds);
    }
    return value;
  })();

  inflight.set(key, run);
  try {
    return await run;
  } finally {
    if (inflight.get(key) === run) inflight.delete(key);
  }
}

/**
 * Drop every public cache entry (both levels). Call after catalogue data changes.
 * The in-process part is synchronous; the Redis delete completes in the background.
 */
export function invalidatePublicCache(): Promise<void> {
  generation += 1;
  memory.clear();
  inflight.clear();
  return (async () => {
    try {
      const redis = await getRedis();
      if (!redis) return;
      const keys: string[] = [];
      for await (const batch of redis.scanIterator({ MATCH: `${KEY_PREFIX}*`, COUNT: 100 })) {
        keys.push(...(Array.isArray(batch) ? batch : [batch]));
      }
      if (keys.length > 0) await redis.del(keys);
    } catch {
      // TTLs bound staleness if Redis is unreachable during invalidation.
    }
  })();
}
