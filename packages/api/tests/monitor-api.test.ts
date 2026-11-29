import { ApiErrorBody } from "@payroll/contract";
import {
  closeServerMonitor,
  flushServerMonitor,
  initServerMonitor,
} from "@payroll/monitor/node";
import { afterEach, describe, expect, it } from "vitest";
import {
  buildSha,
  READY_CACHE_MS,
  withHealth,
} from "../src/monitor/health";
import { makeApp } from "./helpers/test-app";

const SHA = "0123456789abcdef0123456789abcdef01234567";

afterEach(async () => { await closeServerMonitor(); });

function sink() {
  const sent: string[] = [];
  const transport = () => ({
    send: async (envelope: unknown) => {
      sent.push(JSON.stringify(envelope));
      return {};
    },
    flush: async () => true,
  });
  return { sent, transport };
}

describe("an unhandled error", () => {
  it("returns the safe body and is reported once with the request id",
    async () => {
      const { sent, transport } = sink();
      initServerMonitor({ MONITOR_DSN: "https://k@glitch.example/1",
        MONITOR_TENANT: "acme" }, { transport });
      const ctx = await makeApp();
      ctx.app.get("/v1/boom/:id", () => {
        throw new Error("Cannot pay 'Fatima Al Mansoori' AED 12,500.00");
      });
      const res = await ctx.app.request("/v1/boom/7");
      expect(res.status).toBe(500);
      const body = ApiErrorBody.parse(await res.json());
      expect(body.error.code).toBe("INTERNAL");
      expect(body.error.message).toBe("Something went wrong");
      const rid = res.headers.get("x-request-id");
      expect(body.error.requestId).toBe(rid);
      await flushServerMonitor(2000);
      const events = sent.filter((s) => s.includes('"exception"'));
      expect(events).toHaveLength(1);
      expect(events[0]).toContain(rid);
      expect(events[0]).toContain("/v1/boom/:id");
      for (const bad of ["Fatima", "12,500", "Al Mansoori"]) {
        expect(events[0], bad).not.toContain(bad);
      }
    });

  it("a client error (4xx) is not reported", async () => {
    const { sent, transport } = sink();
    initServerMonitor({ MONITOR_DSN: "https://k@glitch.example/1" },
      { transport });
    const ctx = await makeApp();
    const res = await ctx.app.request("/v1/no-such-route");
    expect(res.status).toBe(404);
    await flushServerMonitor(500);
    expect(sent.filter((s) => s.includes('"exception"'))).toEqual([]);
  });

  it("with monitoring off the answer is the same and nothing is sent",
    async () => {
      const { sent, transport } = sink();
      initServerMonitor({}, { transport });
      const ctx = await makeApp();
      ctx.app.get("/v1/boom", () => { throw new Error("x"); });
      const res = await ctx.app.request("/v1/boom");
      expect(res.status).toBe(500);
      expect(ApiErrorBody.parse(await res.json()).error.code)
        .toBe("INTERNAL");
      await flushServerMonitor(500);
      expect(sent).toEqual([]);
    });
});

describe("health routes", () => {
  async function served(db?: { query: () => Promise<unknown[]> }) {
    const ctx = await makeApp();
    let t = 1_000;
    const fakeDb = db === undefined ? ctx.deps.db
      : { ...ctx.deps.db, query: db.query } as never;
    const h = withHealth(ctx.app, { db: fakeDb, build: SHA,
      now: () => t });
    return { ctx, h, tick: (ms: number) => { t += ms; } };
  }
  const get = (h: { fetch: (r: Request) => Response | Promise<Response> },
    p: string) => Promise.resolve(h.fetch(new Request(`http://x${p}`)));

  it("/healthz needs no sign-in and shows only ok and the build", async () => {
    const { h } = await served();
    const res = await get(h, "/healthz");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", build: SHA });
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("/readyz is ok when the database answers", async () => {
    const { h } = await served();
    const res = await get(h, "/readyz");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", build: SHA });
  });

  it("/readyz reports only fail when the database does not, no detail",
    async () => {
      const { h } = await served({ query: async () => {
        throw new Error("connection refused at 10.0.0.5 password=abc");
      } });
      const res = await get(h, "/readyz");
      expect(res.status).toBe(503);
      const text = await res.text();
      expect(JSON.parse(text)).toEqual({ status: "fail", build: SHA });
      expect(text).not.toContain("10.0.0.5");
    });

  it("/readyz asks the database at most once per window", async () => {
    let calls = 0;
    const { h, tick } = await served({ query: async () => {
      calls += 1;
      return [{ ok: 1 }];
    } });
    for (let i = 0; i < 50; i++) await get(h, "/readyz");
    expect(calls).toBe(1);
    tick(READY_CACHE_MS);
    await get(h, "/readyz");
    expect(calls).toBe(2);
  });

  it("/readyz shares one query across a burst of parallel calls",
    async () => {
      let calls = 0;
      const { h } = await served({ query: async () => {
        calls += 1;
        await new Promise((r) => setTimeout(r, 20));
        return [{ ok: 1 }];
      } });
      const all = await Promise.all(Array.from({ length: 40 },
        () => get(h, "/readyz")));
      expect(calls).toBe(1);
      expect(all.every((r) => r.status === 200)).toBe(true);
    });

  it("every other path still goes to the app, unchanged", async () => {
    const { h } = await served();
    const res = await get(h, "/v1/no-such-route");
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe("NOT_FOUND");
    const me = await get(h, "/v1/employees");
    expect(me.status).toBe(401);
  });

  it("the build sha reads known variables and refuses junk", () => {
    expect(buildSha({ RENDER_GIT_COMMIT: SHA })).toBe(SHA);
    expect(buildSha({ GIT_SHA: "AED 5000" })).toBe("unknown");
    expect(buildSha({})).toBe("unknown");
  });
});
