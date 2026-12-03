import { describe, expect, it } from "vitest";
import {
  CLAIM_MS,
  MAX_PER_SWEEP,
  MIN_AGE_MS,
  TTL_SECONDS,
  claim,
  enqueue,
  release,
  sweep,
  type KvLike,
} from "../../src/lib/outbox";

interface Stored {
  value: string;
  expiration: number | undefined;
}

/** A small in-memory KV: ordered keys, expiry recorded, no real clock. */
function fakeKv(): KvLike & { store: Map<string, Stored> } {
  const store = new Map<string, Stored>();
  return {
    store,
    async get(key) {
      return store.get(key)?.value ?? null;
    },
    async put(key, value, options) {
      store.set(key, { value, expiration: options?.expiration });
    },
    async delete(key) {
      store.delete(key);
    },
    async list({ prefix, limit }) {
      const keys = [...store.keys()].filter((k) => k.startsWith(prefix)).sort().slice(0, limit);
      return { keys: keys.map((name) => ({ name })) };
    },
  };
}

const message = { name: "Sara", email: "sara@example.ae", message: "Hi", subject: "demo", lang: "en" };
const T0 = 1_800_000_000_000;

describe("outbox", () => {
  it("stores a message with a 7-day absolute expiry", async () => {
    const kv = fakeKv();
    await enqueue(kv, message, T0);
    const [entry] = [...kv.store.values()];
    expect(entry?.expiration).toBe(Math.floor(T0 / 1000) + TTL_SECONDS);
    expect(TTL_SECONDS).toBe(7 * 24 * 3600);
  });

  it("gives every message its own random id", async () => {
    const kv = fakeKv();
    const ids = await Promise.all([enqueue(kv, message, T0), enqueue(kv, message, T0)]);
    expect(new Set(ids).size).toBe(2);
    expect(kv.store.size).toBe(2);
  });

  it("claim returns the message once, then refuses while the claim is fresh", async () => {
    const kv = fakeKv();
    const id = await enqueue(kv, message, T0);
    expect((await claim(kv, id, T0 + 1000))?.email).toBe("sara@example.ae");
    expect(await claim(kv, id, T0 + 2000)).toBeNull();
    expect((await claim(kv, id, T0 + 1000 + CLAIM_MS + 1))?.name).toBe("Sara");
  });

  it("claim returns null for a message that was already sent (deleted)", async () => {
    const kv = fakeKv();
    const id = await enqueue(kv, message, T0);
    await release(kv, id);
    expect(await claim(kv, id, T0 + MIN_AGE_MS * 5)).toBeNull();
  });

  it("claim keeps the original expiry", async () => {
    const kv = fakeKv();
    const id = await enqueue(kv, message, T0);
    const before = kv.store.get(id)?.expiration;
    expect(before).toBeDefined();
    await claim(kv, id, T0 + 1000);
    expect(kv.store.get(id)?.expiration).toBe(before);
  });
});

describe("sweep", () => {
  it("leaves messages younger than 2 minutes alone", async () => {
    const kv = fakeKv();
    await enqueue(kv, message, T0);
    const sent: string[] = [];
    const result = await sweep(kv, async (m) => (sent.push(m.name), "sent"), T0 + MIN_AGE_MS - 1);
    expect(sent).toEqual([]);
    expect(result).toEqual({ tried: 0, sent: 0, failed: 0 });
    expect(kv.store.size).toBe(1);
  });

  it("sends an old message once and deletes it on success", async () => {
    const kv = fakeKv();
    await enqueue(kv, message, T0);
    const sent: string[] = [];
    const now = T0 + MIN_AGE_MS + 1;
    await sweep(kv, async (m) => (sent.push(m.name), "sent"), now);
    await sweep(kv, async (m) => (sent.push(m.name), "sent"), now + 5 * 60_000);
    expect(sent).toEqual(["Sara"]);
    expect(kv.store.size).toBe(0);
  });

  it("keeps a message that failed and tries it once per run", async () => {
    const kv = fakeKv();
    await enqueue(kv, message, T0);
    let calls = 0;
    const fail = async () => (calls++, "failed" as const);
    const now = T0 + MIN_AGE_MS + 1;
    expect(await sweep(kv, fail, now)).toEqual({ tried: 1, sent: 0, failed: 1 });
    expect(kv.store.size).toBe(1);
    // A second run inside the claim window does not touch it again.
    await sweep(kv, fail, now + 60_000);
    expect(calls).toBe(1);
    // A later run does.
    await sweep(kv, fail, now + CLAIM_MS + 1);
    expect(calls).toBe(2);
  });

  it("does not send a message the Function is still sending (fresh claim)", async () => {
    const kv = fakeKv();
    const id = await enqueue(kv, message, T0);
    await claim(kv, id, T0 + MIN_AGE_MS);
    const sent: string[] = [];
    await sweep(kv, async (m) => (sent.push(m.name), "sent"), T0 + MIN_AGE_MS + 10_000);
    expect(sent).toEqual([]);
  });

  it("sends at most 20 per run, oldest first", async () => {
    const kv = fakeKv();
    for (let i = 0; i < 25; i++) {
      await enqueue(kv, { ...message, name: `n${String(i).padStart(2, "0")}` }, T0 + i);
    }
    const order: string[] = [];
    const result = await sweep(kv, async (m) => (order.push(m.name), "sent"), T0 + MIN_AGE_MS + 1000);
    expect(MAX_PER_SWEEP).toBe(20);
    expect(result.tried).toBe(20);
    expect(order[0]).toBe("n00");
    expect(kv.store.size).toBe(5);
  });

  it("a send that throws counts as failed and leaves the message", async () => {
    const kv = fakeKv();
    await enqueue(kv, message, T0);
    const result = await sweep(
      kv,
      async () => {
        throw new Error("boom");
      },
      T0 + MIN_AGE_MS + 1,
    );
    expect(result.failed).toBe(1);
    expect(kv.store.size).toBe(1);
  });
});
