import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cachedPublic, invalidatePublicCache } from "@/lib/public-cache";

// L1 behaviour only: no REDIS_URL, so getRedis() returns null and L2 is skipped.
describe("cachedPublic", () => {
  const savedRedis = process.env.REDIS_URL;
  beforeEach(async () => {
    delete process.env.REDIS_URL;
    await invalidatePublicCache();
  });
  afterEach(() => {
    if (savedRedis !== undefined) process.env.REDIS_URL = savedRedis;
  });

  it("serves repeat reads from memory", async () => {
    const load = vi.fn(async () => ({ n: 1 }));
    expect(await cachedPublic("t:a", 60, load)).toEqual({ n: 1 });
    expect(await cachedPublic("t:a", 60, load)).toEqual({ n: 1 });
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("shares one load between concurrent misses", async () => {
    let release!: (v: number) => void;
    const load = vi.fn(() => new Promise<number>((r) => (release = r)));
    const a = cachedPublic("t:b", 60, load);
    const b = cachedPublic("t:b", 60, load);
    await vi.waitFor(() => expect(load).toHaveBeenCalled());
    release(7);
    expect(await Promise.all([a, b])).toEqual([7, 7]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("does not cache values rejected by shouldCache (e.g. snapshot fallbacks)", async () => {
    const load = vi.fn(async () => ({ dbConnected: false }));
    const opts = { shouldCache: (r: { dbConnected: boolean }) => r.dbConnected };
    await cachedPublic("t:c", 60, load, opts);
    await cachedPublic("t:c", 60, load, opts);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("does not cache errors", async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error("db down")).mockResolvedValueOnce("ok");
    await expect(cachedPublic("t:d", 60, load)).rejects.toThrow("db down");
    expect(await cachedPublic("t:d", 60, load)).toBe("ok");
  });

  it("drops entries on invalidation", async () => {
    let v = 1;
    const load = vi.fn(async () => v);
    expect(await cachedPublic("t:e", 60, load)).toBe(1);
    v = 2;
    await invalidatePublicCache();
    expect(await cachedPublic("t:e", 60, load)).toBe(2);
  });

  it("does not let a load started before invalidation repopulate the cache", async () => {
    let release!: (v: string) => void;
    const slowLoad = vi.fn(() => new Promise<string>((r) => (release = r)));
    const slow = cachedPublic("t:f", 60, slowLoad);
    await vi.waitFor(() => expect(slowLoad).toHaveBeenCalled());
    await invalidatePublicCache();
    release("stale");
    expect(await slow).toBe("stale");
    expect(await cachedPublic("t:f", 60, async () => "fresh")).toBe("fresh");
  });
});
