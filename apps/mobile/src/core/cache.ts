import type { Clock } from "./clock";
import type { KeyValueStore } from "./ports";

export const CACHE_VERSION = 1;
const PREFIX = "mubinflow.cache.";

export interface Cached<T> {
  data: T;
  source: "live" | "cache";
  /** ISO time the copy was saved. */
  savedAt: string;
}

interface Envelope { v: number; savedAt: string; data: unknown }

export interface Cache {
  readThrough<T>(key: string, loader: () => Promise<T>)
    : Promise<Cached<T>>;
  /** Keys whose stored copy was corrupt or of another version. */
  corrupt(): readonly string[];
  clear(key: string): Promise<void>;
}

function parse(raw: string): Envelope | null {
  try {
    const e: unknown = JSON.parse(raw);
    if (typeof e !== "object" || e === null) return null;
    const o = e as Record<string, unknown>;
    if (o["v"] !== CACHE_VERSION) return null;
    if (typeof o["savedAt"] !== "string" || !("data" in o)) return null;
    return { v: CACHE_VERSION, savedAt: o["savedAt"], data: o["data"] };
  } catch {
    return null;
  }
}

export function createCache(store: KeyValueStore, clock: Clock): Cache {
  const bad = new Set<string>();

  async function readCopy(key: string): Promise<Envelope | null> {
    const raw = await store.get(PREFIX + key);
    if (raw === null) return null;
    const env = parse(raw);
    if (env === null) bad.add(key);
    return env;
  }

  async function readThrough<T>(
    key: string,
    loader: () => Promise<T>,
  ): Promise<Cached<T>> {
    try {
      const data = await loader();
      const savedAt = clock.now().toISOString();
      const env: Envelope = { v: CACHE_VERSION, savedAt, data };
      await store.set(PREFIX + key, JSON.stringify(env));
      return { data, source: "live", savedAt };
    } catch (err) {
      const copy = await readCopy(key);
      if (copy === null) throw err;
      return { data: copy.data as T, source: "cache",
        savedAt: copy.savedAt };
    }
  }

  return {
    readThrough,
    corrupt: () => [...bad],
    clear: (key) => store.remove(PREFIX + key),
  };
}
