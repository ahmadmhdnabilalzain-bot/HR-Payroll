import { describe, expect, it, vi } from "vitest";
import { runChecks } from "../../workers/monitor/src/checks";
import { monitor } from "../../workers/monitor/src/run";
import { DOWN_AFTER, decide, type State } from "../../workers/monitor/src/state";
import type { Env, OutgoingEmail } from "../../workers/monitor/src/types";

const T = 1_800_000_000_000;
const up = (since = T, failures = 0): State => ({ status: "up", since, failures });
const down = (since = T, failures = DOWN_AFTER): State => ({ status: "down", since, failures });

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

  it("stays down and silent while still failing (never every run)", () => {
    const step = decide(down(), false, T + 5 * 60_000);
    expect(step.notice).toBeNull();
    expect(step.next.status).toBe("down");
    expect(step.next.since).toBe(T);
  });

  it("comes back up with exactly one notice", () => {
    const step = decide(down(), true, T + 9);
    expect(step).toEqual({ next: up(T + 9), notice: "up" });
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

function memoryKv(initial?: State) {
  const store = new Map<string, string>();
  if (initial) store.set("state", JSON.stringify(initial));
  return {
    store,
    get: async (k: string) => store.get(k) ?? null,
    put: async (k: string, v: string) => void store.set(k, v),
  };
}

function setup(state?: State, send?: (m: OutgoingEmail) => Promise<unknown>) {
  const sent = vi.fn(send ?? (async () => ({ messageId: "m" })));
  const kv = memoryKv(state);
  const env = { EMAIL: { send: sent }, MONITOR_TO: "inbox@example.test", STATE: kv } as unknown as Env;
  return { env, sent, kv };
}

const bad = { home: new Response("x", { status: 500 }) };

describe("monitor run", () => {
  it("first run, healthy: records up and sends no e-mail", async () => {
    const { env, sent, kv } = setup();
    await monitor(env, fakeFetch({}).fn, T);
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

  it("e-mails once when it is back up", async () => {
    const { env, sent } = setup(down());
    await monitor(env, fakeFetch({}).fn, T + 1);
    await monitor(env, fakeFetch({}).fn, T + 2);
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

  it("never puts page content or the visitor's data in the e-mail", async () => {
    const { env, sent } = setup(up(T, DOWN_AFTER - 1));
    await monitor(env, fakeFetch({ home: new Response("SECRET-BODY", { status: 500 }) }).fn, T + 1);
    expect(JSON.stringify(sent.mock.lastCall?.[0])).not.toContain("SECRET-BODY");
  });
});
