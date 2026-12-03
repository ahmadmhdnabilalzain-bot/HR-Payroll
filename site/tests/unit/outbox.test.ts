import { describe, expect, it } from "vitest";
import {
  CLAIM_MS,
  MAX_ATTEMPTS,
  MAX_PER_SWEEP,
  MIN_AGE_MS,
  TTL_SECONDS,
  claim,
  createdAt,
  enqueue,
  heldSummary,
  markAlerted,
  release,
  settle,
  sweep,
  type KvLike,
} from "../../src/lib/outbox";

interface Stored {
  value: string;
  expiration: number | undefined;
}

interface Faults {
  delete: boolean;
  list: boolean;
  getFor: Set<string>;
  putFor: Set<string>;
}

/** A small in-memory KV: ordered keys, expiry recorded, faults on demand. */
function fakeKv(): KvLike & { store: Map<string, Stored>; faults: Faults } {
  const store = new Map<string, Stored>();
  const faults: Faults = { delete: false, list: false, getFor: new Set(), putFor: new Set() };
  return {
    store,
    faults,
    async get(key) {
      if (faults.getFor.has(key)) throw new Error("kv get");
      return store.get(key)?.value ?? null;
    },
    async put(key, value, options) {
      if (faults.putFor.has(key)) throw new Error("kv put");
      store.set(key, { value, expiration: options?.expiration });
    },
    async delete(key) {
      if (faults.delete) throw new Error("kv delete");
      store.delete(key);
    },
    async list({ prefix, limit }) {
      if (faults.list) throw new Error("kv list");
      const keys = [...store.keys()].filter((k) => k.startsWith(prefix)).sort().slice(0, limit);
      return { keys: keys.map((name) => ({ name })) };
    },
  };
}

const message = { name: "Sara", email: "sara@example.ae", message: "Hi", subject: "demo", lang: "en" };
const T0 = 1_800_000_000_000;
const OLD = T0 + MIN_AGE_MS + 1;

const sentOk = async () => "sent" as const;
const fails = async () => "failed" as const;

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

  it("reads the time the visitor wrote from the key", async () => {
    const id = await enqueue(fakeKv(), message, T0);
    expect(createdAt(id)).toBe(T0);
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
    expect(result).toMatchObject({ tried: 0, sent: 0, failed: 0 });
    expect(kv.store.size).toBe(1);
  });

  it("sends an old message once and deletes it on success", async () => {
    const kv = fakeKv();
    await enqueue(kv, message, T0);
    const sent: string[] = [];
    await sweep(kv, async (m) => (sent.push(m.name), "sent"), OLD);
    await sweep(kv, async (m) => (sent.push(m.name), "sent"), OLD + 5 * 60_000);
    expect(sent).toEqual(["Sara"]);
    expect(kv.store.size).toBe(0);
  });

  it("keeps a message that failed and tries it once per run", async () => {
    const kv = fakeKv();
    await enqueue(kv, message, T0);
    let calls = 0;
    const fail = async () => (calls++, "failed" as const);
    expect(await sweep(kv, fail, OLD)).toMatchObject({ tried: 1, sent: 0, failed: 1 });
    expect(kv.store.size).toBe(1);
    // A second run inside the claim window does not touch it again.
    await sweep(kv, fail, OLD + 60_000);
    expect(calls).toBe(1);
    // A later run does.
    await sweep(kv, fail, OLD + CLAIM_MS + 1);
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
      OLD,
    );
    expect(result.failed).toBe(1);
    expect(kv.store.size).toBe(1);
  });
});

describe("attempt cap", () => {
  async function failTenTimes(kv: ReturnType<typeof fakeKv>, send: typeof fails) {
    let now = OLD;
    let last = await sweep(kv, send, now);
    for (let i = 1; i < MAX_ATTEMPTS; i++) {
      now += CLAIM_MS + 1;
      last = await sweep(kv, send, now);
    }
    return { last, now };
  }

  it("counts each try and stops after 10, keeping the entry to its expiry", async () => {
    const kv = fakeKv();
    const id = await enqueue(kv, message, T0);
    let calls = 0;
    const { last, now } = await failTenTimes(kv, async () => (calls++, "failed" as const));
    expect(calls).toBe(MAX_ATTEMPTS);
    expect(last.abandoned).toEqual([id]); // the 10th failure reports it at once
    const later = await sweep(kv, async () => (calls++, "failed" as const), now + CLAIM_MS + 1);
    expect(calls).toBe(MAX_ATTEMPTS); // no 11th try
    expect(later.tried).toBe(0);
    expect(kv.store.get(id)?.expiration).toBe(Math.floor(T0 / 1000) + TTL_SECONDS);
  });

  it("reports an abandoned entry until it is marked as alerted, then no more", async () => {
    const kv = fakeKv();
    const id = await enqueue(kv, message, T0);
    const { now } = await failTenTimes(kv, fails);
    expect((await sweep(kv, fails, now + CLAIM_MS + 1)).abandoned).toEqual([id]);
    await markAlerted(kv, [id]);
    expect((await sweep(kv, fails, now + 2 * CLAIM_MS + 2)).abandoned).toEqual([]);
    expect(kv.store.size).toBe(1); // still held, never sent again
  });

  it("an entry that succeeds on the 10th try is not abandoned", async () => {
    const kv = fakeKv();
    await enqueue(kv, message, T0);
    let now = OLD;
    for (let i = 1; i < MAX_ATTEMPTS; i++) {
      await sweep(kv, fails, now);
      now += CLAIM_MS + 1;
    }
    const last = await sweep(kv, sentOk, now);
    expect(last).toMatchObject({ sent: 1, abandoned: [] });
    expect(kv.store.size).toBe(0);
  });
});

describe("KV errors never abort the run", () => {
  it("one unreadable message does not stop the ones behind it", async () => {
    const kv = fakeKv();
    const first = await enqueue(kv, { ...message, name: "first" }, T0);
    await enqueue(kv, { ...message, name: "second" }, T0 + 1);
    kv.faults.getFor.add(first);
    const sent: string[] = [];
    const result = await sweep(kv, async (m) => (sent.push(m.name), "sent"), OLD + 10);
    expect(sent).toEqual(["second"]);
    expect(result.kvErrors).toBe(1);
  });

  it("a failed claim write skips that message and sends nothing for it", async () => {
    const kv = fakeKv();
    const id = await enqueue(kv, message, T0);
    kv.faults.putFor.add(id);
    const sent: string[] = [];
    const result = await sweep(kv, async (m) => (sent.push(m.name), "sent"), OLD);
    expect(sent).toEqual([]);
    expect(result.kvErrors).toBe(1);
  });

  it("a failed list ends the run quietly instead of throwing", async () => {
    const kv = fakeKv();
    await enqueue(kv, message, T0);
    kv.faults.list = true;
    const result = await sweep(kv, sentOk, OLD);
    expect(result).toMatchObject({ tried: 0, kvErrors: 1 });
  });
});

describe("a failed delete after a successful send", () => {
  it("marks the entry as sent, so no later run sends it again", async () => {
    const kv = fakeKv();
    const id = await enqueue(kv, message, T0);
    let calls = 0;
    const send = async () => {
      calls++;
      kv.faults.delete = true; // the send worked, the delete will not
      return "sent" as const;
    };
    const result = await sweep(kv, send, OLD);
    expect(result).toMatchObject({ sent: 1, deleteFailed: 1 });
    expect(kv.store.has(id)).toBe(true);
    await sweep(kv, send, OLD + CLAIM_MS + 1);
    await sweep(kv, send, OLD + 3 * CLAIM_MS);
    expect(calls).toBe(1);
  });

  it("deletes the marked entry on a later run once the delete works", async () => {
    const kv = fakeKv();
    await enqueue(kv, message, T0);
    await sweep(
      kv,
      async () => {
        kv.faults.delete = true;
        return "sent" as const;
      },
      OLD,
    );
    kv.faults.delete = false;
    await sweep(kv, sentOk, OLD + CLAIM_MS + 1);
    expect(kv.store.size).toBe(0);
  });

  it("settle reports deleted, marked or stuck", async () => {
    const kv = fakeKv();
    const a = await enqueue(kv, message, T0);
    expect(await settle(kv, a, OLD)).toBe("deleted");
    const b = await enqueue(kv, message, T0 + 1);
    kv.faults.delete = true;
    expect(await settle(kv, b, OLD)).toBe("marked");
    expect(await claim(kv, b, OLD + 10 * CLAIM_MS)).toBeNull();
    const c = await enqueue(kv, message, T0 + 2);
    kv.faults.putFor.add(c);
    expect(await settle(kv, c, OLD)).toBe("stuck");
  });

  it("a stuck entry does not stop the sweep from sending the next message", async () => {
    const kv = fakeKv();
    const first = await enqueue(kv, { ...message, name: "first" }, T0);
    await enqueue(kv, { ...message, name: "second" }, T0 + 1);
    const sent: string[] = [];
    const result = await sweep(
      kv,
      async (m, id) => {
        sent.push(m.name);
        if (id === first) {
          kv.faults.delete = true;
          kv.faults.putFor.add(id);
        }
        return "sent";
      },
      OLD + 10,
    );
    expect(sent).toEqual(["first", "second"]);
    expect(result.sent).toBe(2);
  });
});

describe("heldSummary", () => {
  it("counts the held messages and reports the age of the oldest", async () => {
    const kv = fakeKv();
    expect(await heldSummary(kv, T0)).toEqual({ count: 0, oldestId: null, oldestAgeMs: 0 });
    const oldest = await enqueue(kv, message, T0);
    await enqueue(kv, message, T0 + 60_000);
    expect(await heldSummary(kv, T0 + 5 * 60_000)).toEqual({
      count: 2,
      oldestId: oldest,
      oldestAgeMs: 5 * 60_000,
    });
  });
});
