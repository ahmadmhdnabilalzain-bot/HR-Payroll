import { describe, expect, it, vi } from "vitest";
import { onRequestPost } from "../../functions/api/contact";
import type { Env, ServiceBinding } from "../../functions/_shared/types";
import { sweep, type KvLike } from "../../src/lib/outbox";

const good = { name: "Sara", email: "sara@example.ae", message: "Hello", subject: "demo" as const, consent: true };

function memoryKv(): KvLike & { keys(): string[]; value(key: string): string | null; fail: { put: boolean; delete: boolean } } {
  const store = new Map<string, string>();
  const fail = { put: false, delete: false };
  return {
    fail,
    keys: () => [...store.keys()],
    value: (k) => store.get(k) ?? null,
    get: async (k) => store.get(k) ?? null,
    put: async (k, v) => {
      if (fail.put) throw new Error("kv put");
      store.set(k, v);
    },
    delete: async (k) => {
      if (fail.delete) throw new Error("kv delete");
      store.delete(k);
    },
    list: async ({ prefix, limit }) => ({
      keys: [...store.keys()].filter((k) => k.startsWith(prefix)).sort().slice(0, limit).map((name) => ({ name })),
    }),
  };
}

interface Seen {
  path: string;
  admitted: string | null;
}

/** A sender that records calls; `send` answers the real send, `admit` the rate check. */
function sender(options: { send?: () => Promise<Response>; admit?: Response } = {}) {
  const seen: Seen[] = [];
  const binding: ServiceBinding = {
    fetch: vi.fn(async (request: Request) => {
      const path = new URL(request.url).pathname;
      seen.push({ path, admitted: request.headers.get("x-admitted") });
      if (path === "/admit") return options.admit ?? Response.json({ ok: true });
      return options.send ? options.send() : Response.json({ ok: true });
    }),
  };
  return { binding, seen };
}

const post = (body: unknown = good) =>
  new Request("https://mubinflow.ae/api/contact", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://mubinflow.ae" },
    body: JSON.stringify(body),
  });

function context(env: Env, body: unknown = good) {
  const pending: Promise<unknown>[] = [];
  return {
    ctx: { request: post(body), env, waitUntil: (p: Promise<unknown>) => void pending.push(p) },
    settle: () => Promise.all(pending),
  };
}

describe("POST /api/contact with the outbox", () => {
  it("answers 200 before the e-mail send has finished", async () => {
    const kv = memoryKv();
    let finish: (r: Response) => void = () => undefined;
    const s = sender({ send: () => new Promise<Response>((r) => (finish = r)) });
    const { ctx, settle } = context({ CONTACT_SENDER: s.binding, OUTBOX: kv });
    const res = await onRequestPost(ctx);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(kv.keys()).toHaveLength(1); // held until delivered
    finish(Response.json({ ok: true }));
    await settle();
    expect(kv.keys()).toHaveLength(0); // deleted after a successful send
  });

  it("keeps the message when the send fails, so the cron can retry", async () => {
    const kv = memoryKv();
    const s = sender({ send: async () => Response.json({ ok: false, error: "send-failed" }, { status: 502 }) });
    const { ctx, settle } = context({ CONTACT_SENDER: s.binding, OUTBOX: kv });
    expect((await onRequestPost(ctx)).status).toBe(200);
    await settle();
    expect(kv.keys()).toHaveLength(1);
  });

  it("keeps the message when the send times out (it may or may not have gone)", async () => {
    const kv = memoryKv();
    const s = sender({ send: async () => Response.json({ ok: false, error: "send-timeout" }, { status: 504 }) });
    const { ctx, settle } = context({ CONTACT_SENDER: s.binding, OUTBOX: kv });
    await onRequestPost(ctx);
    await settle();
    expect(kv.keys()).toHaveLength(1);
  });

  it("counts the visitor once: the rate check runs first, the send skips it", async () => {
    const kv = memoryKv();
    const s = sender();
    const { ctx, settle } = context({ CONTACT_SENDER: s.binding, OUTBOX: kv });
    await onRequestPost(ctx);
    await settle();
    expect(s.seen).toEqual([
      { path: "/admit", admitted: null },
      { path: "/", admitted: "1" },
    ]);
  });

  it("refuses with 429 and stores nothing when the visitor is rate limited", async () => {
    const kv = memoryKv();
    const s = sender({ admit: Response.json({ ok: false, error: "rate-limited" }, { status: 429 }) });
    const { ctx, settle } = context({ CONTACT_SENDER: s.binding, OUTBOX: kv });
    expect((await onRequestPost(ctx)).status).toBe(429);
    await settle();
    expect(kv.keys()).toHaveLength(0);
    expect(s.seen).toHaveLength(1);
  });

  it("stores nothing for a missing consent", async () => {
    const kv = memoryKv();
    const s = sender();
    const { ctx } = context({ CONTACT_SENDER: s.binding, OUTBOX: kv }, { ...good, consent: false });
    expect((await onRequestPost(ctx)).status).toBe(422);
    expect(kv.keys()).toHaveLength(0);
    expect(s.seen).toHaveLength(0);
  });

  it("fails open when the rate check cannot be reached", async () => {
    const kv = memoryKv();
    const binding: ServiceBinding = {
      fetch: vi.fn(async (r: Request) => {
        if (new URL(r.url).pathname === "/admit") throw new Error("down");
        return Response.json({ ok: true });
      }),
    };
    const { ctx, settle } = context({ CONTACT_SENDER: binding, OUTBOX: kv });
    expect((await onRequestPost(ctx)).status).toBe(200);
    await settle();
    expect(kv.keys()).toHaveLength(0);
  });

  it("without a KV binding it still sends inside the request, as before", async () => {
    const s = sender();
    const res = await onRequestPost({ request: post(), env: { CONTACT_SENDER: s.binding } });
    expect(res.status).toBe(200);
    expect(s.seen).toEqual([{ path: "/", admitted: null }]);
  });

  it("when the KV write fails it sends inside the request and says 200 only if that worked", async () => {
    const kv = memoryKv();
    kv.fail.put = true;
    const s = sender();
    const { ctx, settle } = context({ CONTACT_SENDER: s.binding, OUTBOX: kv });
    const res = await onRequestPost(ctx);
    await settle();
    expect(res.status).toBe(200);
    expect(kv.keys()).toHaveLength(0); // nothing was held
    expect(s.seen).toEqual([
      { path: "/admit", admitted: null },
      { path: "/", admitted: "1" }, // one direct send, already counted
    ]);
  });

  it("when the KV write fails and the direct send fails too, the visitor is told it was not sent", async () => {
    const kv = memoryKv();
    kv.fail.put = true;
    const s = sender({ send: async () => Response.json({ ok: false, error: "send-failed" }, { status: 502 }) });
    const { ctx } = context({ CONTACT_SENDER: s.binding, OUTBOX: kv });
    expect((await onRequestPost(ctx)).status).toBe(502);
  });

  it("a delete that fails after a good send marks the entry as sent, so the cron never sends it again", async () => {
    const kv = memoryKv();
    const s = sender();
    const { ctx, settle } = context({ CONTACT_SENDER: s.binding, OUTBOX: kv });
    kv.fail.delete = true;
    expect((await onRequestPost(ctx)).status).toBe(200);
    await settle();
    const [id] = kv.keys();
    expect(JSON.parse(kv.value(id ?? "") ?? "{}").sentAt).toEqual(expect.any(Number));
    let resent = 0;
    await sweep(kv, async () => (resent++, "sent"), Date.now() + 60 * 60_000);
    expect(resent).toBe(0); // marked as sent: no run sends it again
  });
});
