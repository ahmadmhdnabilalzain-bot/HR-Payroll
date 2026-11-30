import { describe, expect, it } from "vitest";
import { createCache } from "./cache";
import { fixedClock } from "./clock";
import { ApiError } from "./api";
import type { KeyValueStore } from "./ports";

function memoryStore(): KeyValueStore & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    get: async (k) => map.get(k) ?? null,
    set: async (k, v) => { map.set(k, v); },
    remove: async (k) => { map.delete(k); },
  };
}

const clock = fixedClock(new Date("2026-11-26T08:30:00Z"));
const offline = (): Promise<never> =>
  Promise.reject(new ApiError("OFFLINE", "no network"));

describe("cache.readThrough", () => {
  it("returns live data and stamps savedAt from the clock", async () => {
    const cache = createCache(memoryStore(), clock);
    const r = await cache.readThrough("k", async () => ({ n: 1 }));
    expect(r).toEqual({ data: { n: 1 }, source: "live",
      savedAt: "2026-11-26T08:30:00.000Z" });
  });

  it("falls back to the cached copy when offline", async () => {
    const cache = createCache(memoryStore(), clock);
    await cache.readThrough("k", async () => ["a"]);
    const r = await cache.readThrough("k", offline);
    expect(r.source).toBe("cache");
    expect(r.data).toEqual(["a"]);
    expect(r.savedAt).toBe("2026-11-26T08:30:00.000Z");
  });

  it("also falls back on other failures", async () => {
    const cache = createCache(memoryStore(), clock);
    await cache.readThrough("k", async () => 7);
    const r = await cache.readThrough("k", async () => {
      throw new Error("boom");
    });
    expect(r.data).toBe(7);
  });

  it("rethrows when nothing is cached", async () => {
    const cache = createCache(memoryStore(), clock);
    await expect(cache.readThrough("k", offline))
      .rejects.toMatchObject({ code: "OFFLINE" });
  });

  it("reports corrupt JSON and rethrows the load error", async () => {
    const store = memoryStore();
    const cache = createCache(store, clock);
    store.map.set("mubinflow.cache.k", "{not json");
    await expect(cache.readThrough("k", offline)).rejects.toBeInstanceOf(
      ApiError);
    expect(cache.corrupt()).toEqual(["k"]);
  });

  it("treats another version as corrupt", async () => {
    const store = memoryStore();
    const cache = createCache(store, clock);
    store.map.set("mubinflow.cache.k",
      JSON.stringify({ v: 99, savedAt: "x", data: 1 }));
    await expect(cache.readThrough("k", offline)).rejects.toThrow();
    expect(cache.corrupt()).toEqual(["k"]);
  });

  it("clear removes the copy", async () => {
    const cache = createCache(memoryStore(), clock);
    await cache.readThrough("k", async () => 1);
    await cache.clear("k");
    await expect(cache.readThrough("k", offline)).rejects.toThrow();
  });
});
