import { describe, expect, it, vi } from "vitest";
import { handleRequest } from "../../../workers/contact-sender/src/handler";
import { runSweep } from "../../../workers/contact-sender/src/scheduled";
import type { Env, OutgoingEmail } from "../../../workers/contact-sender/src/types";
import { MIN_AGE_MS, enqueue, release, type KvLike } from "../../../src/lib/outbox";

const T0 = 1_800_000_000_000;
const held = { name: "Sara", email: "sara@example.ae", message: "Hello", subject: "demo", consent: true, lang: "en" };

function memoryKv(): KvLike & { size(): number } {
  const store = new Map<string, string>();
  return {
    size: () => store.size,
    get: async (k) => store.get(k) ?? null,
    put: async (k, v) => void store.set(k, v),
    delete: async (k) => void store.delete(k),
    list: async ({ prefix, limit }) => ({
      keys: [...store.keys()].filter((k) => k.startsWith(prefix)).sort().slice(0, limit).map((name) => ({ name })),
    }),
  };
}

type Send = (m: OutgoingEmail) => Promise<{ messageId: string }>;

function setup(send: Send = async () => ({ messageId: "m" })) {
  const spy = vi.fn<Send>(send);
  const kv = memoryKv();
  const limit = vi.fn(async () => ({ success: true }));
  const env = { EMAIL: { send: spy }, CONTACT_TO: "inbox@example.test", OUTBOX: kv, RATE_LIMIT: { limit } } as Env;
  return { env, spy, kv, limit };
}

const call = (path: string, headers: Record<string, string> = {}, body: unknown = held) =>
  new Request(`https://contact-sender.internal${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

describe("sender: rate check and admitted sends", () => {
  it("/admit counts the visitor and sends nothing", async () => {
    const { env, spy, limit } = setup();
    const res = await handleRequest(call("/admit", { "x-visitor-ip": "1.2.3.4" }), env);
    expect(res.status).toBe(200);
    expect(limit).toHaveBeenCalledTimes(1);
    expect(spy).not.toHaveBeenCalled();
  });

  it("/admit answers 429 when the limiter refuses", async () => {
    const { env, limit } = setup();
    limit.mockResolvedValueOnce({ success: false });
    expect((await handleRequest(call("/admit"), env)).status).toBe(429);
  });

  it("a send marked admitted does not count the visitor again", async () => {
    const { env, spy, limit } = setup();
    const res = await handleRequest(call("/", { "x-admitted": "1", "x-visitor-ip": "1.2.3.4" }), env);
    expect(res.status).toBe(200);
    expect(limit).not.toHaveBeenCalled();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("a send without the mark is still counted", async () => {
    const { env, limit } = setup();
    await handleRequest(call("/"), env);
    expect(limit).toHaveBeenCalledTimes(1);
  });
});

describe("sender: cron sweep", () => {
  it("sends a held message once, to the verified recipient, and deletes it", async () => {
    const { env, spy, kv } = setup();
    await enqueue(kv, held, T0);
    const result = await runSweep(env, T0 + MIN_AGE_MS + 1);
    expect(result).toEqual({ tried: 1, sent: 1, failed: 0 });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.lastCall?.[0]).toMatchObject({ to: "inbox@example.test", replyTo: "sara@example.ae" });
    expect(kv.size()).toBe(0);
    await runSweep(env, T0 + 10 * MIN_AGE_MS);
    expect(spy).toHaveBeenCalledTimes(1); // nothing sent twice
  });

  it("does not send what the Function already delivered and deleted", async () => {
    const { env, spy, kv } = setup();
    const id = await enqueue(kv, held, T0);
    await release(kv, id);
    await runSweep(env, T0 + MIN_AGE_MS + 1);
    expect(spy).not.toHaveBeenCalled();
  });

  it("keeps the message when the mail service refuses, for the next run", async () => {
    const { env, kv } = setup(async () => {
      throw Object.assign(new Error("no"), { code: "E_SEND" });
    });
    await enqueue(kv, held, T0);
    expect((await runSweep(env, T0 + MIN_AGE_MS + 1)).failed).toBe(1);
    expect(kv.size()).toBe(1);
  });

  it("without a configured recipient it sends nothing and keeps the message", async () => {
    const { env, spy, kv } = setup();
    delete env.CONTACT_TO;
    await enqueue(kv, held, T0);
    expect((await runSweep(env, T0 + MIN_AGE_MS + 1)).failed).toBe(1);
    expect(spy).not.toHaveBeenCalled();
    expect(kv.size()).toBe(1);
  });

  it("does nothing without the KV binding", async () => {
    const { env } = setup();
    delete env.OUTBOX;
    expect(await runSweep(env, T0)).toEqual({ tried: 0, sent: 0, failed: 0 });
  });
});
