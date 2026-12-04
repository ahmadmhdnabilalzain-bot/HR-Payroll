import { describe, expect, it } from "vitest";
import {
  BACKOFF_MAX_MS,
  CLAIM_MS,
  MAX_ATTEMPTS,
  MAX_PER_SWEEP,
  MIN_AGE_MS,
  TTL_SECONDS,
  backoffMs,
  createdAt,
  deadKey,
  enqueue,
  listUndelivered,
  markAlerted,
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

  it("a message already sent and deleted is not sent again", async () => {
    const kv = fakeKv();
    const id = await enqueue(kv, message, T0);
    await kv.delete(id);
    let calls = 0;
    await sweep(kv, async () => (calls++, "sent"), T0 + MIN_AGE_MS * 5);
    expect(calls).toBe(0);
  });

  it("a try keeps the original expiry", async () => {
    const kv = fakeKv();
    const id = await enqueue(kv, message, T0);
    const before = kv.store.get(id)?.expiration;
    expect(before).toBeDefined();
    await sweep(kv, fails, OLD);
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
    const raw = JSON.parse(kv.store.get(id)?.value ?? "{}");
    await kv.put(id, JSON.stringify({ ...raw, claimedAt: T0 + MIN_AGE_MS, attempts: 1 }));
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

/** Runs the sweep `times` times, each past any back-off wait. */
async function runs(
  kv: ReturnType<typeof fakeKv>,
  send: () => Promise<"sent" | "failed">,
  times: number,
  from = OLD,
) {
  let now = from;
  let last = await sweep(kv, send, now);
  for (let i = 1; i < times; i++) {
    now += BACKOFF_MAX_MS + 1;
    last = await sweep(kv, send, now);
  }
  return { last, now };
}

describe("attempt cap: the entry moves to the dead: prefix", () => {
  it("counts each try, stops after 10 and moves the entry out of msg:", async () => {
    const kv = fakeKv();
    const id = await enqueue(kv, message, T0);
    let calls = 0;
    const { last, now } = await runs(kv, async () => (calls++, "failed" as const), MAX_ATTEMPTS);
    expect(calls).toBe(MAX_ATTEMPTS);
    expect(last.buried).toBe(1);
    expect(kv.store.has(id)).toBe(false); // msg: holds only messages still being tried
    expect(kv.store.has(deadKey(id))).toBe(true);
    const later = await sweep(kv, async () => (calls++, "failed" as const), now + BACKOFF_MAX_MS + 1);
    expect(calls).toBe(MAX_ATTEMPTS); // no 11th try, ever
    expect(later).toMatchObject({ tried: 0, buried: 0 });
  });

  it("the dead entry keeps the same absolute expiry", async () => {
    const kv = fakeKv();
    const id = await enqueue(kv, message, T0);
    await runs(kv, fails, MAX_ATTEMPTS);
    expect(kv.store.get(deadKey(id))?.expiration).toBe(Math.floor(T0 / 1000) + TTL_SECONDS);
  });

  it("a dead entry is never sent again, even if it is claimed directly", async () => {
    const kv = fakeKv();
    const id = await enqueue(kv, message, T0);
    await runs(kv, fails, MAX_ATTEMPTS);
    const sentAgain: string[] = [];
    const late = OLD + 100 * BACKOFF_MAX_MS;
    await sweep(kv, async (m) => (sentAgain.push(m.name), "sent"), late);
    expect(sentAgain).toEqual([]);
    expect(kv.store.has(deadKey(id))).toBe(true);
  });

  it("lists the dead entries not yet alerted, and none after they are marked", async () => {
    const kv = fakeKv();
    const id = await enqueue(kv, message, T0);
    await runs(kv, fails, MAX_ATTEMPTS);
    expect(await listUndelivered(kv)).toEqual([deadKey(id)]);
    await markAlerted(kv, [deadKey(id)]);
    expect(await listUndelivered(kv)).toEqual([]);
    expect(kv.store.has(deadKey(id))).toBe(true); // kept to its expiry
  });

  it("if the msg: delete fails, a marker stops it being sent or counted again", async () => {
    const kv = fakeKv();
    const id = await enqueue(kv, message, T0);
    let calls = 0;
    const send = async () => (calls++, "failed" as const);
    const nine = await runs(kv, send, MAX_ATTEMPTS - 1);
    kv.faults.delete = true;
    // The 10th try: the delete fails, the dead copy exists, the marker is left.
    const tenth = await runs(kv, send, 1, nine.now + BACKOFF_MAX_MS + 1);
    expect(calls).toBe(MAX_ATTEMPTS);
    expect(kv.store.has(deadKey(id))).toBe(true);
    expect(JSON.parse(kv.store.get(id)?.value ?? "{}").buried).toBe(true);
    const again = await sweep(kv, send, tenth.now + BACKOFF_MAX_MS + 1);
    expect(again.tried).toBe(0);
    expect(calls).toBe(MAX_ATTEMPTS); // not sent again
    kv.faults.delete = false;
    await sweep(kv, send, tenth.now + 2 * BACKOFF_MAX_MS + 2);
    expect(kv.store.has(id)).toBe(false); // the delete is retried and works
    expect(calls).toBe(MAX_ATTEMPTS);
  });

  it("a failed dead write leaves the entry live, and the next run buries it, not resends it", async () => {
    const kv = fakeKv();
    const id = await enqueue(kv, message, T0);
    let calls = 0;
    const send = async () => (calls++, "failed" as const);
    const nine = await runs(kv, send, MAX_ATTEMPTS - 1);
    kv.faults.putFor.add(deadKey(id));
    const { now } = await runs(kv, send, 1, nine.now + BACKOFF_MAX_MS + 1);
    const tenth = calls;
    kv.faults.putFor.clear();
    await sweep(kv, send, now + BACKOFF_MAX_MS + 1);
    expect(calls).toBe(tenth); // no 11th send
    expect(kv.store.has(deadKey(id))).toBe(true);
    expect(kv.store.has(id)).toBe(false);
  });

  it("an entry that succeeds on the 10th try is not buried", async () => {
    const kv = fakeKv();
    await enqueue(kv, message, T0);
    const nine = await runs(kv, fails, MAX_ATTEMPTS - 1);
    const { last } = await runs(kv, sentOk, 1, nine.now + BACKOFF_MAX_MS + 1);
    expect(last).toMatchObject({ sent: 1, buried: 0 });
    expect(kv.store.size).toBe(0);
  });
});

describe("a sent entry whose delete keeps failing", () => {
  it("moves out of msg: to dead:, already alerted, and is never sent again", async () => {
    const kv = fakeKv();
    const id = await enqueue(kv, message, T0);
    let calls = 0;
    const send = async () => {
      calls++;
      kv.faults.delete = true;
      return "sent" as const;
    };
    await sweep(kv, send, OLD); // sent, delete failed: marked sentAt
    await sweep(kv, send, OLD + CLAIM_MS + 1); // the delete fails again
    expect(kv.store.has(deadKey(id))).toBe(true);
    expect(await listUndelivered(kv)).toEqual([]); // it was delivered: no alert
    expect(calls).toBe(1);
  });
});

describe("retry back-off", () => {
  it("waits 10 min x 2^(n-1) after try n, capped at 12 hours", () => {
    expect(backoffMs(1)).toBe(10 * 60_000);
    expect(backoffMs(2)).toBe(20 * 60_000);
    expect(backoffMs(3)).toBe(40 * 60_000);
    expect(backoffMs(7)).toBe(640 * 60_000);
    expect(backoffMs(8)).toBe(BACKOFF_MAX_MS);
    expect(backoffMs(9)).toBe(BACKOFF_MAX_MS);
    expect(BACKOFF_MAX_MS).toBe(12 * 3600_000);
  });

  it("ten tries span about two days", () => {
    let total = 0;
    for (let n = 1; n < MAX_ATTEMPTS; n++) total += backoffMs(n);
    expect(total).toBeGreaterThan(40 * 3600_000);
    expect(total).toBeLessThan(50 * 3600_000);
  });

  it("try 2 is not before 10 min, try 3 not before 20 min after try 2", async () => {
    const kv = fakeKv();
    await enqueue(kv, message, T0);
    let calls = 0;
    const send = async () => (calls++, "failed" as const);
    await sweep(kv, send, OLD); // try 1
    await sweep(kv, send, OLD + 10 * 60_000 - 1);
    expect(calls).toBe(1);
    await sweep(kv, send, OLD + 10 * 60_000); // try 2
    expect(calls).toBe(2);
    await sweep(kv, send, OLD + 10 * 60_000 + 20 * 60_000 - 1);
    expect(calls).toBe(2);
    await sweep(kv, send, OLD + 10 * 60_000 + 20 * 60_000); // try 3
    expect(calls).toBe(3);
  });

  it("a message that failed during an outage is sent on a later try once sending works", async () => {
    const kv = fakeKv();
    await enqueue(kv, message, T0);
    let outage = true;
    const sent: string[] = [];
    const send = async (m: { name: string }) => {
      if (outage) return "failed" as const;
      sent.push(m.name);
      return "sent" as const;
    };
    // A two-hour outage: tries at 0, 10, 30, 70 and 150 minutes all fail.
    let now = OLD;
    for (const wait of [0, 10, 20, 40, 80]) {
      now += wait * 60_000;
      await sweep(kv, send, now);
    }
    outage = false;
    now += 160 * 60_000; // the next try is due 160 minutes after the 5th
    await sweep(kv, send, now);
    expect(sent).toEqual(["Sara"]);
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
    let resent = 0;
    await sweep(kv, async () => (resent++, "sent"), OLD + 10 * CLAIM_MS);
    expect(resent).toBe(0); // marked as sent: never sent again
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

describe("what the sweep reports as still held (one list per run)", () => {
  it("an empty outbox holds nothing", async () => {
    expect(await sweep(fakeKv(), sentOk, OLD)).toMatchObject({ held: 0, oldestId: null });
  });

  it("counts what remains after the run, not what was listed", async () => {
    const kv = fakeKv();
    await enqueue(kv, message, T0);
    const young = await enqueue(kv, message, T0 + 60_000); // too young to try
    const result = await sweep(kv, sentOk, OLD);
    expect(result.listed).toBe(2);
    expect(result).toMatchObject({ held: 1, oldestId: young });
  });

  it("a message that failed is still held, the oldest first", async () => {
    const kv = fakeKv();
    const first = await enqueue(kv, message, T0);
    await enqueue(kv, message, T0 + 1);
    expect(await sweep(kv, fails, OLD)).toMatchObject({ held: 2, oldestId: first });
  });

  it("a message moved to dead:, or sent with a failed delete, is not held", async () => {
    const kv = fakeKv();
    await enqueue(kv, message, T0);
    const nine = await runs(kv, fails, MAX_ATTEMPTS - 1);
    const tenth = await runs(kv, fails, 1, nine.now + BACKOFF_MAX_MS + 1);
    expect(tenth.last).toMatchObject({ held: 0, oldestId: null, buried: 1 });
    const sentKv = fakeKv();
    await enqueue(sentKv, message, T0);
    const result = await sweep(
      sentKv,
      async () => {
        sentKv.faults.delete = true;
        return "sent";
      },
      OLD,
    );
    expect(result).toMatchObject({ held: 0, oldestId: null, deleteFailed: 1 });
  });

  it("makes exactly one list call", async () => {
    const kv = fakeKv();
    await enqueue(kv, message, T0);
    let lists = 0;
    const list = kv.list.bind(kv);
    kv.list = async (options) => (lists++, list(options));
    await sweep(kv, fails, OLD);
    expect(lists).toBe(1);
  });
});

describe("listUndelivered reads from the newest end", () => {
  it("still finds a new unalerted entry after more than 100 alerted ones", async () => {
    const kv = fakeKv();
    const entry = (alerted: boolean) =>
      JSON.stringify({ message, claimedAt: null, attempts: 10, sentAt: null, alerted, buried: false });
    for (let i = 0; i < 105; i++) {
      await kv.put(`dead:${String(T0 + i).padStart(15, "0")}-old${i}`, entry(true));
    }
    const newest = `dead:${String(T0 + 500).padStart(15, "0")}-new`;
    await kv.put(newest, entry(false));
    expect(await listUndelivered(kv)).toEqual([newest]);
  });
});
