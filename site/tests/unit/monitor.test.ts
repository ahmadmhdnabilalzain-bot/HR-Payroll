import { describe, expect, it, vi } from "vitest";
import { runChecks } from "../../workers/monitor/src/checks";
import { monitor } from "../../workers/monitor/src/run";
import { DOWN_AFTER, UP_AFTER, decide, type State } from "../../workers/monitor/src/state";
import type { Env, OutgoingEmail } from "../../workers/monitor/src/types";
import { MIN_AGE_MS, STALE_MS, deadKey, enqueue } from "../../src/lib/outbox";

const T = 1_800_000_000_000;
const up = (since = T, failures = 0): State => ({ status: "up", since, failures, successes: 0 });
const down = (since = T, successes = 0): State => ({ status: "down", since, failures: DOWN_AFTER, successes });

describe("decide (state logic)", () => {
  it("first run, healthy: up, no notice", () => {
    expect(decide(null, true, T)).toEqual({ next: up(T), notice: null });
  });

  it("stays up and silent while healthy", () => {
    expect(decide(up(T - 1000), true, T)).toEqual({ next: up(T - 1000), notice: null });
  });

  it("one failed run is not yet down", () => {
    const { next, notice } = decide(up(), false, T + 1);
    expect(next).toEqual(up(T, 1));
    expect(notice).toBeNull();
  });

  it("goes down, with one notice, after DOWN_AFTER failed runs in a row", () => {
    let state: State | null = up();
    const notices: (string | null)[] = [];
    for (let i = 0; i < DOWN_AFTER; i++) {
      const step = decide(state, false, T + i);
      state = step.next;
      notices.push(step.notice);
    }
    expect(state.status).toBe("down");
    expect(notices.filter((n) => n === "down")).toHaveLength(1);
  });

  it("a healthy run in between resets the failure count", () => {
    const failed = decide(up(), false, T).next;
    expect(decide(failed, true, T + 1).next.failures).toBe(0);
  });

  it("stays down and silent while still failing, and the state does not change", () => {
    const step = decide(down(), false, T + 5 * 60_000);
    expect(step.notice).toBeNull();
    expect(step.next).toEqual(down(T)); // identical, so nothing is written
  });

  it("needs UP_AFTER healthy runs in a row before the back-up notice", () => {
    expect(UP_AFTER).toBe(2);
    const first = decide(down(), true, T + 9);
    expect(first.notice).toBeNull();
    expect(first.next).toEqual(down(T, 1));
    const second = decide(first.next, true, T + 10);
    expect(second).toEqual({ next: up(T + 10), notice: "up" });
  });

  it("one healthy run followed by a failure starts the count again", () => {
    const first = decide(down(), true, T + 9).next;
    const failed = decide(first, false, T + 10);
    expect(failed.notice).toBeNull();
    expect(failed.next).toEqual(down(T, 0));
    expect(decide(failed.next, true, T + 11).notice).toBeNull();
  });

  it("an old saved state without a success count still works", () => {
    const old = { status: "down", since: T, failures: DOWN_AFTER } as State;
    expect(decide(old, true, T + 1).next.successes).toBe(1);
  });
});

const html = (title: string) => `<!doctype html><title>${title}</title>`;

function fakeFetch(plan: { home?: Response; ar?: Response; contact?: Response }) {
  const calls: { url: string; method: string }[] = [];
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, method: init?.method ?? "GET" });
    if (url.endsWith("/api/contact")) return plan.contact ?? Response.json({ ok: false }, { status: 422 });
    if (url.endsWith("/ar/")) return plan.ar ?? new Response(html("MubinFlow: عربي"));
    return plan.home ?? new Response(html("MubinFlow: one system"));
  }) as unknown as typeof fetch;
  return { fn, calls };
}

describe("runChecks", () => {
  it("passes when the home title, /ar/ and the 422 are right", async () => {
    const { fn, calls } = fakeFetch({});
    const results = await runChecks(fn);
    expect(results.map((r) => r.ok)).toEqual([true, true, true]);
    expect(calls).toEqual([
      { url: "https://mubinflow.ae/", method: "GET" },
      { url: "https://mubinflow.ae/ar/", method: "GET" },
      { url: "https://mubinflow.ae/api/contact", method: "POST" },
    ]);
  });

  it("fails the home check when the title is missing", async () => {
    const { fn } = fakeFetch({ home: new Response(html("Error")) });
    expect((await runChecks(fn))[0]?.ok).toBe(false);
  });

  it("fails on a non-200 page", async () => {
    const { fn } = fakeFetch({ ar: new Response("x", { status: 503 }) });
    expect((await runChecks(fn))[1]).toMatchObject({ ok: false, detail: "status 503" });
  });

  it("fails when the form accepts a post without consent", async () => {
    const { fn } = fakeFetch({ contact: Response.json({ ok: true }, { status: 200 }) });
    expect((await runChecks(fn))[2]?.ok).toBe(false);
  });

  it("the consent-less post really has no consent and the site's origin", async () => {
    let seen: RequestInit | undefined;
    const fn = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).endsWith("/api/contact")) seen = init;
      return new Response(html("MubinFlow"), { status: String(input).endsWith("/api/contact") ? 422 : 200 });
    }) as typeof fetch;
    await runChecks(fn);
    expect(JSON.parse(String(seen?.body)).consent).toBe(false);
    expect(new Headers(seen?.headers).get("origin")).toBe("https://mubinflow.ae");
  });

  it("a fetch that never answers is a failure after the timeout, not a hang", async () => {
    const hang = (() => new Promise<Response>(() => undefined)) as unknown as typeof fetch;
    const results = await runChecks(hang, "https://mubinflow.ae", 20);
    expect(results.every((r) => !r.ok && r.detail === "timeout")).toBe(true);
  });

  it("a fetch that throws is a failure", async () => {
    const boom = (async () => {
      throw new Error("dns");
    }) as typeof fetch;
    expect((await runChecks(boom)).every((r) => !r.ok)).toBe(true);
  });
});

/** An in-memory KV for both the state and the outbox, counting writes. */
function memoryKv(initial?: State) {
  const store = new Map<string, string>();
  const writes: string[] = [];
  if (initial) store.set("state", JSON.stringify(initial));
  return {
    store,
    writes,
    get: async (k: string) => store.get(k) ?? null,
    put: async (k: string, v: string) => {
      writes.push(k);
      store.set(k, v);
    },
    delete: async (k: string) => void store.delete(k),
    list: async ({ prefix, limit }: { prefix: string; limit: number }) => ({
      keys: [...store.keys()].filter((k) => k.startsWith(prefix)).sort().slice(0, limit).map((name) => ({ name })),
    }),
  };
}

function setup(state?: State, send?: (m: OutgoingEmail) => Promise<unknown>) {
  const sent = vi.fn(send ?? (async () => ({ messageId: "m" })));
  const kv = memoryKv(state);
  const outbox = memoryKv();
  const env = { EMAIL: { send: sent }, MONITOR_TO: "inbox@example.test", STATE: kv, OUTBOX: outbox } as unknown as Env;
  return { env, sent, kv, outbox };
}

const bad = { home: new Response("x", { status: 500 }) };
const fine = () => fakeFetch({}).fn;

describe("monitor run", () => {
  it("first run, healthy: records up and sends no e-mail", async () => {
    const { env, sent, kv } = setup();
    await monitor(env, fine(), T);
    expect(sent).not.toHaveBeenCalled();
    expect(JSON.parse(kv.store.get("state") ?? "{}").status).toBe("up");
  });

  it("e-mails once when it goes down, then not again while down", async () => {
    const { env, sent } = setup(up(T, DOWN_AFTER - 1));
    await monitor(env, fakeFetch(bad).fn, T + 1);
    await monitor(env, fakeFetch(bad).fn, T + 2);
    await monitor(env, fakeFetch(bad).fn, T + 3);
    expect(sent).toHaveBeenCalledTimes(1);
    expect(sent.mock.lastCall?.[0]).toMatchObject({ to: "inbox@example.test" });
    expect(sent.mock.lastCall?.[0].subject).toMatch(/down/i);
  });

  it("e-mails once when it is back up, after two healthy runs", async () => {
    const { env, sent } = setup(down());
    await monitor(env, fine(), T + 1);
    expect(sent).not.toHaveBeenCalled();
    await monitor(env, fine(), T + 2);
    await monitor(env, fine(), T + 3);
    expect(sent).toHaveBeenCalledTimes(1);
    expect(sent.mock.lastCall?.[0].subject).toMatch(/back up/i);
  });

  it("if the notice cannot be sent the state is kept, so the next run tries again", async () => {
    const { env, sent, kv } = setup(up(T, DOWN_AFTER - 1), async () => {
      throw new Error("mail down");
    });
    await monitor(env, fakeFetch(bad).fn, T + 1);
    expect(JSON.parse(kv.store.get("state") ?? "{}").status).toBe("up");
    sent.mockImplementation(async () => ({ messageId: "m" }));
    await monitor(env, fakeFetch(bad).fn, T + 2);
    expect(sent).toHaveBeenCalledTimes(2);
    expect(JSON.parse(kv.store.get("state") ?? "{}").status).toBe("down");
  });

  it("a failed state read does not abort the run: no history, nothing sent", async () => {
    const { env, sent } = setup(up(T, DOWN_AFTER - 1));
    env.STATE.get = async () => {
      throw new Error("kv get");
    };
    await expect(monitor(env, fakeFetch(bad).fn, T + 1)).resolves.toBeNull();
    expect(sent).not.toHaveBeenCalled();
  });

  it("a failed state write sends no notice, so it cannot repeat every run", async () => {
    const { env, sent, kv } = setup(up(T, DOWN_AFTER - 1));
    const put = env.STATE.put;
    env.STATE.put = async () => {
      throw new Error("kv put");
    };
    for (let i = 1; i <= 5; i++) await monitor(env, fakeFetch(bad).fn, T + i);
    expect(sent).not.toHaveBeenCalled();
    env.STATE.put = put; // the write works again: the notice goes out once
    await monitor(env, fakeFetch(bad).fn, T + 6);
    await monitor(env, fakeFetch(bad).fn, T + 7);
    expect(sent).toHaveBeenCalledTimes(1);
    expect(JSON.parse(kv.store.get("state") ?? "{}").status).toBe("down");
  });

  it("a failed state write on a quiet run does not throw", async () => {
    const { env } = setup();
    env.STATE.put = async () => {
      throw new Error("kv put");
    };
    await expect(monitor(env, fine(), T)).resolves.toBeNull();
  });

  it("never puts page content or the visitor's data in the e-mail", async () => {
    const { env, sent } = setup(up(T, DOWN_AFTER - 1));
    await monitor(env, fakeFetch({ home: new Response("SECRET-BODY", { status: 500 }) }).fn, T + 1);
    expect(JSON.stringify(sent.mock.lastCall?.[0])).not.toContain("SECRET-BODY");
  });
});

describe("monitor: KV writes only when the state changes", () => {
  it("a healthy day is one write in total, the first one", async () => {
    const { env, kv } = setup();
    for (let i = 0; i < 288; i++) await monitor(env, fine(), T + i * 300_000);
    expect(kv.writes).toEqual(["state"]);
  });

  it("an unchanged healthy state is not written again", async () => {
    const { env, kv } = setup(up(T));
    await monitor(env, fine(), T + 1);
    await monitor(env, fine(), T + 2);
    expect(kv.writes).toEqual([]);
  });

  it("an outage costs a write per change and none while it just continues", async () => {
    const { env, kv } = setup(up(T));
    for (let i = 1; i <= 20; i++) await monitor(env, fakeFetch(bad).fn, T + i);
    // failure 1, then down: two writes; the other 18 failing runs change nothing.
    expect(kv.writes).toEqual(["state", "state"]);
  });
});

describe("monitor: held messages not draining", () => {
  const stuckFor = async (outbox: ReturnType<typeof memoryKv>, ms: number) => {
    await enqueue(outbox, { name: "Sara", email: "sara@example.ae", message: "Hi" }, T);
    return T + ms;
  };

  it("passes when nothing is held", async () => {
    const { env, sent } = setup(up(T, DOWN_AFTER - 1));
    await monitor(env, fine(), T + 1);
    expect(sent).not.toHaveBeenCalled();
  });

  it("passes while a message is younger than 15 minutes", async () => {
    const { env, sent, outbox } = setup(up(T, DOWN_AFTER - 1));
    const now = await stuckFor(outbox, MIN_AGE_MS);
    await monitor(env, fine(), now);
    expect(sent).not.toHaveBeenCalled();
  });

  it("fails after 15 minutes, and says so without any visitor detail", async () => {
    const { env, sent, outbox } = setup(up(T, DOWN_AFTER - 1));
    const now = await stuckFor(outbox, STALE_MS + 60_000);
    await monitor(env, fine(), now);
    expect(sent).toHaveBeenCalledTimes(1);
    const mail = sent.mock.lastCall?.[0];
    expect(mail?.subject).toMatch(/not draining/i);
    expect(mail?.text).toMatch(/held messages not draining/i);
    for (const secret of ["Sara", "sara@example.ae", "Hi\n"]) expect(JSON.stringify(mail)).not.toContain(secret);
  });

  it("a dead entry does not make the check fail, a live old one still does", async () => {
    const { env, sent, outbox } = setup(up(T, DOWN_AFTER - 1));
    const id = await enqueue(outbox, { name: "Sara" }, T);
    const value = (await outbox.get(id)) ?? "";
    await outbox.delete(id);
    await outbox.put(deadKey(id), value); // given up: moved out of msg:
    await monitor(env, fine(), T + STALE_MS + 60_000);
    expect(sent).not.toHaveBeenCalled();
    await enqueue(outbox, { name: "Omar" }, T + 1);
    await monitor(env, fine(), T + STALE_MS + 60_000);
    await monitor(env, fine(), T + STALE_MS + 120_000); // two failed runs in a row
    expect(sent).toHaveBeenCalledTimes(1);
    expect(sent.mock.lastCall?.[0].subject).toMatch(/not draining/i);
  });

  it("an unreadable outbox counts as a failed check, not a crash", async () => {
    const { env, outbox } = setup(up(T, DOWN_AFTER - 1));
    outbox.list = async () => {
      throw new Error("kv");
    };
    await expect(monitor(env, fine(), T + 1)).resolves.toBe("down");
  });

  it("does not need the outbox binding", async () => {
    const { env, sent } = setup(up(T));
    delete env.OUTBOX;
    await monitor(env, fine(), T + 1);
    expect(sent).not.toHaveBeenCalled();
  });
});
