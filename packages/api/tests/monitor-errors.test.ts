import fc from "fast-check";
import { ApiErrorBody } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { withHealth } from "../src/monitor/health";
import { memoryMonitorStores } from "../src/monitor/store";
import { uptimeLog } from "../src/monitor/uptime-log";
import { join, mfaToken, recorder, type Hit } from "./helpers/api-flow";
import { cleanReport, itSeat } from "./helpers/conformance-monitor";
import { makeApp, PASSWORD } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

interface World {
  ctx: Ctx;
  hit: ReturnType<typeof recorder>;
  c: string;
  owner: string;
  emp: string;
  it: string;
}

async function world(opts: Parameters<typeof makeApp>[0] = {},
  name = "mon", same?: Ctx): Promise<World> {
  const ctx = same ?? await makeApp(opts);
  const hits: Hit[] = [];
  const hit = recorder(ctx, hits);
  const email = `${name}@example.com`;
  const su = await hit("signup", null, null, {}, { companyName:
    `${name} LLC`, email, password: PASSWORD, displayName: "Owner" });
  const c = su.body.memberships[0].companyId as string;
  const owner = await mfaToken(ctx, hit, su.body.token, email);
  const e = await join(hit, owner, c, `${name}-e@example.com`, "employee");
  const it = await itSeat(ctx, hit, owner, c, `${name}-it@example.com`);
  return { ctx, hit, c, owner, emp: e.body.token as string, it };
}

/** Values that must never be stored (fictional). */
const VALUES = ["fatima.almansoori@bank.example", "+971 50 123 4567",
  "784-1990-1234567-1", "AE070331234567890123456", "'Omar bin Rashid'",
  "Khalid Hassan", "AED 12,500.00", "9800.50"];

describe("error reports (PostgreSQL store, row-level security)", () => {
  let w: World;
  beforeAll(async () => { w = await world(); });

  it("a report that still carries data is refused, nothing is stored",
    async () => {
      const base = cleanReport();
      await fc.assert(fc.asyncProperty(fc.constantFrom(...VALUES),
        async (v) => {
          const r = await w.hit("reportError", w.emp, w.c, {},
            { ...base, message: `Cannot pay ${v} today` });
          expect(r.status).toBe(422);
          const b = ApiErrorBody.parse(r.body);
          expect(b.error.code).toBe("MONITOR_REPORT_HAS_DATA");
          expect(JSON.stringify(b)).not.toContain(v.replace(/'/g, ""));
        }), { numRuns: 16 });
      const g = await w.hit("listErrorGroups", w.it, w.c);
      expect(g.body.items).toEqual([]);
    });

  it("an unknown field or a route with an id is refused", async () => {
    const r = await w.hit("reportError", w.emp, w.c, {},
      { ...cleanReport(), email: "a@b.example" });
    expect(r.status).toBe(400);
    const s = await w.hit("reportError", w.emp, w.c, {},
      { ...cleanReport(), route: "/people/emp-001" });
    expect(s.status).toBe(400);
  });

  it("groups by fingerprint; a new one tells IT", async () => {
    const a = cleanReport();
    const first = await w.hit("reportError", w.emp, w.c, {}, a);
    expect(first.status).toBe(201);
    expect(first.body.alerts.map((x: { ruleId: string }) => x.ruleId))
      .toEqual(["new-error"]);
    const again = await w.hit("reportError", w.owner, w.c, {},
      { ...a, seat: "owner", count: 2, at: "2026-03-01T09:00:00.000Z" });
    expect(again.body.alerts).toEqual([]);
    const list = await w.hit("listErrorGroups", w.it, w.c);
    expect(list.body.items).toHaveLength(1);
    // The group key is the server's, whatever the client sent; the seat
    // is the caller's own role, the time is when the server got it.
    const fp: string = first.body.fingerprint;
    expect(fp).not.toBe(a.fingerprint);
    expect(again.body.fingerprint).toBe(fp);
    expect(list.body.items[0]).toMatchObject({ fingerprint: fp,
      count: 3, reports: 2, seats: ["employee", "owner"] });
    const one = await w.hit("getErrorGroup", w.it, w.c,
      { fingerprint: fp });
    expect(one.body.recent).toHaveLength(2);
    const none = await w.hit("getErrorGroup", w.it, w.c,
      { fingerprint: "0".repeat(16) });
    expect(none.status).toBe(404);
  });

  it("only the IT seat reads; owner, HR and employees are refused",
    async () => {
      for (const t of [w.owner, w.emp]) {
        for (const id of ["listErrorGroups", "getAlertRules", "getUptime"]) {
          const r = await w.hit(id, t, w.c);
          expect([id, r.status]).toEqual([id, 403]);
        }
      }
    });

  it("another company's IT sees none of these errors", async () => {
    const other = await world({}, "other", w.ctx);
    const r = await other.hit("listErrorGroups", other.it, other.c);
    expect(r.body.items).toEqual([]);
    const x = await other.hit("getErrorGroup", other.it, other.c,
      { fingerprint: cleanReport().fingerprint });
    expect(x.status).toBe(404);
  });

  it("rule sets: signed versions, a stale or bad set is refused, " +
    "each signing is in the audit trail", async () => {
    const rules = [{ id: "burst", name: "Three in ten minutes",
      kind: "threshold", count: 3, minutes: 10,
      notify: { kind: "role", id: "it" }, enabled: true }];
    const put = (v: number, rs: unknown[]) => w.hit("putAlertRules", w.it,
      w.c, {}, { expectedVersion: v, rules: rs });
    expect((await w.hit("getAlertRules", w.it, w.c)).body.version)
      .toBe(0);
    const one = await put(0, rules);
    expect(one.status).toBe(200);
    expect(one.body).toMatchObject({ version: 1, rules });
    expect((await put(0, rules)).body.error.code)
      .toBe("MONITOR_RULES_CHANGED");
    expect((await put(1, [rules[0], rules[0]])).body.error.code)
      .toBe("MONITOR_RULES_INVALID");
    const audit = await w.hit("listAuditEvents", w.owner, w.c, {},
      undefined, { query: "?limit=50" });
    const acts = audit.body.items.map((e: { action: string }) => e.action);
    expect(acts).toContain("monitor.alert-rules.signed");
    expect(acts).toContain("monitor.alert.fired");
  });

  it("a threshold rule fires on the report that crosses it", async () => {
    const b = cleanReport("Cannot open the page",
      "2026-03-02T08:00:00.000Z");
    const send = (at: string) => w.hit("reportError", w.emp, w.c, {},
      { ...b, at });
    await send("2026-03-02T08:00:00.000Z");
    expect((await send("2026-03-02T08:01:00.000Z")).body.alerts)
      .toEqual([]);
    const third = await send("2026-03-02T08:02:00.000Z");
    expect(third.body.alerts).toMatchObject([{ ruleId: "burst",
      reason: "threshold", total: 3, notify: { kind: "role", id: "it" } }]);
  });
});

describe("the memory store and the uptime record", () => {
  it("the memory store keeps each company apart", async () => {
    const stores = memoryMonitorStores();
    const w = await world({ monitorStores: stores }, "mem");
    const r = cleanReport();
    expect((await w.hit("reportError", w.emp, w.c, {}, r)).status)
      .toBe(201);
    expect(stores.dump(w.c).reports).toHaveLength(1);
    expect(stores.dump("someone-else").reports).toEqual([]);
    expect(stores.dump(w.c).alerts[0]?.ruleId).toBe("new-error");
  });

  it("probe answers feed the IT seat's uptime status", async () => {
    const log = uptimeLog();
    const w = await world({ uptime: log }, "up");
    let t = Date.parse("2026-03-01T08:00:00.000Z");
    const served = withHealth(w.ctx.app, { db: w.ctx.deps.db,
      build: "unknown", now: () => (t += 60_000), log });
    // /healthz checks nothing and is never written down.
    await served.fetch(new Request("http://x/healthz"));
    await served.fetch(new Request("http://x/readyz"));
    const u = await w.hit("getUptime", w.it, w.c);
    expect(u.body).toMatchObject({ status: "up", checks: 1,
      upPercent: "100.0" });
    expect(u.body.history.map((c: { target: string }) => c.target))
      .toEqual(["readyz"]);
  });
});
