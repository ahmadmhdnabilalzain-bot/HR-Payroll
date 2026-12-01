import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { seedCompany, type Seeded } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
type Who = "owner" | "hr" | "manager" | "employee";
const P = "/v1/attendance/readers";
const HOUR = 3600 * 1000;
const DEV = { code: "DEMO-RD-01", site: "Head office", kind: "face" };

// 04:30 UTC is 08:30 in Dubai: the Demo reader's first sync time.
describe("live reader sync", () => {
  let ctx: Ctx;
  let s: Seeded;
  let failedId = "";
  const as = (who: Who, method: string, path: string, body?: unknown) =>
    call(ctx.app, s[who].token, s.companyId, method, path, body);
  const readerRows = () => ctx.deps.db.query<{ clock_out: string | null;
    minutes: number | null; device_punch_id: string | null }>(
    "SELECT * FROM attendance WHERE company_id = $1 AND source = 'reader'",
    [s.companyId]);
  beforeAll(async () => {
    ctx = await makeApp({ start: "2026-03-02T04:20:00.000Z" });
    s = await seedCompany(ctx, "rdr");
    ctx.clock.now = new Date("2026-03-02T04:30:00.000Z");
    // The day spans 08:30 to 17:30 in Dubai, longer than one session.
    await ctx.deps.db.query(
      "UPDATE sessions SET expires_at = expires_at + interval '1 day'");
  });

  it("registers a reader once: code, site, kind, active", async () => {
    const r = await as("hr", "POST", `${P}/devices`, DEV);
    expect(r.status, r.text).toBe(201);
    expect(r.body).toMatchObject({ ...DEV, active: true,
      connector: "demo-reader", connectorName: "Demo reader",
      cursor: null, lastSyncAt: null });
    const again = await as("owner", "POST", `${P}/devices`, DEV);
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe("READER_DEVICE_EXISTS");
    const list = await as("owner", "GET", `${P}/devices`);
    expect(list.body.items.map((x: { code: string }) => x.code))
      .toEqual(["DEMO-RD-01"]);
  });

  it("only owner and HR reach the routes", async () => {
    for (const who of ["manager", "employee"] as const) {
      for (const path of ["/devices", "/sync-runs", "/health"]) {
        const r = await as(who, "GET", `${P}${path}`);
        expect(r.status, `${who} ${path}`).toBe(403);
      }
      const r = await as(who, "POST", `${P}/sync`,
        { deviceCode: "DEMO-RD-01" });
      expect(r.status, who).toBe(403);
    }
  });

  it("a sync books matched punches as 'reader' in UTC", async () => {
    const r = await as("hr", "POST", `${P}/sync`,
      { deviceCode: "DEMO-RD-01" });
    expect(r.status, r.text).toBe(201);
    expect(r.body).toMatchObject({ status: "ok", attempt: 1,
      cursorBefore: null, cursorAfter: "2026-03-02T04:30:00.000Z",
      matched: 3, unmatched: 1, duplicates: 0, errors: [] });
    expect(r.body.attendanceIds.length).toBe(3);
    const rows = await readerRows();
    expect(rows.length).toBe(3);
    const [first] = await ctx.deps.db.query<{ clock_in: string }>(
      `SELECT clock_in FROM attendance WHERE id = $1`,
      [r.body.attendanceIds[0]]);
    // 07:40 in Dubai is 03:40 UTC.
    expect(new Date(first!.clock_in).toISOString())
      .toBe("2026-03-02T03:40:00.000Z");
    const waiting = await call(ctx.app, s.hr.token, s.companyId, "GET",
      "/v1/attendance/device-punches?status=awaiting-match");
    expect(waiting.body.items.map((x: { badge: string }) => x.badge))
      .toEqual(["9999"]);
  });

  it("the same span again keeps nothing twice", async () => {
    const r = await as("hr", "POST", `${P}/sync`,
      { deviceCode: "DEMO-RD-01" });
    expect(r.body).toMatchObject({ status: "ok", matched: 0,
      unmatched: 0 });
    expect((await readerRows()).length).toBe(3);
  });

  it("a failed run keeps the cursor and can be tried again once",
    async () => {
      ctx.clock.advance(4 * HOUR); // 12:30 in Dubai: offline first try.
      const r = await as("hr", "POST", `${P}/sync`,
        { deviceCode: "DEMO-RD-01" });
      expect(r.status, r.text).toBe(201);
      expect(r.body).toMatchObject({ status: "failed",
        failure: "offline", cursorAfter: "2026-03-02T04:30:00.000Z",
        matched: 0, pulled: 0 });
      failedId = r.body.id;
      const h = await as("owner", "GET", `${P}/health`);
      expect(h.body).toMatchObject({ lastStatus: "failed", failedRuns: 1 });
      const again = await as("hr", "POST",
        `${P}/sync-runs/${failedId}/retry`);
      expect(again.status, again.text).toBe(201);
      expect(again.body).toMatchObject({ status: "ok", attempt: 2,
        retryOf: failedId, cursorAfter: "2026-03-02T08:30:00.000Z" });
      expect(again.body.errors).toEqual([{ index: expect.any(Number),
        problem: "person", raw: "DEMO-RD-01,,2026-03-02T12:05:00,in" }]);
      const twice = await as("hr", "POST",
        `${P}/sync-runs/${failedId}/retry`);
      expect(twice.status).toBe(409);
      expect(twice.body.error.code).toBe("READER_RUN_NOT_RETRYABLE");
      const ok = await as("hr", "POST",
        `${P}/sync-runs/${again.body.id}/retry`);
      expect(ok.status).toBe(409);
    });

  it("the evening sync closes the records the morning opened",
    async () => {
      ctx.clock.advance(5 * HOUR); // 17:30 in Dubai.
      const r = await as("hr", "POST", `${P}/sync`,
        { deviceCode: "DEMO-RD-01" });
      expect(r.body).toMatchObject({ status: "ok", matched: 3 });
      const rows = await readerRows();
      expect(rows.length).toBe(3);
      expect(rows.every((x) => x.clock_out !== null &&
        (x.minutes ?? 0) > 0)).toBe(true);
    });

  it("the sync log, newest first, filtered", async () => {
    const all = await as("hr", "GET", `${P}/sync-runs`);
    expect(all.status, all.text).toBe(200);
    expect(all.body.items.map((x: { status: string }) => x.status))
      .toEqual(["ok", "ok", "failed", "ok", "ok"]);
    const failed = await as("hr", "GET", `${P}/sync-runs?status=failed`);
    expect(failed.body.items).toMatchObject([{ id: failedId,
      retried: true }]);
  });

  it("the health figures", async () => {
    const h = await as("hr", "GET", `${P}/health`);
    expect(h.status, h.text).toBe(200);
    expect(h.body).toEqual({ devices: 1, activeDevices: 1,
      lastSyncAt: ctx.clock.now.toISOString(), lastStatus: "ok",
      failedRuns: 0, errorCount: 1, awaitingMatch: 1 });
  });

  it("an unknown reader is 404, an inactive one 422", async () => {
    const none = await as("hr", "POST", `${P}/sync`,
      { deviceCode: "NOPE-1" });
    expect(none.status).toBe(404);
    await as("hr", "POST", `${P}/devices`, { code: "OFF-1",
      site: "Warehouse", kind: "card", active: false });
    const off = await as("hr", "POST", `${P}/sync`, { deviceCode: "OFF-1" });
    expect(off.status).toBe(422);
    expect(off.body.error.code).toBe("READER_DEVICE_INACTIVE");
  });

  it("every action is audited with counts only", async () => {
    const rows = await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: null }, (tx) => tx.query<{ action: string; data: unknown }>(
      `SELECT action, data FROM audit_events WHERE company_id = $1
       AND action LIKE 'reader-%' ORDER BY seq`, [s.companyId]));
    expect(rows.map((x) => x.action)).toEqual([
      "reader-device.registered", "reader-sync.ran", "reader-sync.ran",
      "reader-sync.ran", "reader-sync.retried", "reader-sync.ran",
      "reader-device.registered"]);
    expect(rows[4]?.data).toMatchObject({ supersedes: failedId,
      status: "ok", errorCount: 1 });
    expect(JSON.stringify(rows)).not.toContain("9999");
  });

  it("an OFFLINE demo reader fails its first try at any hour",
    async () => {
      await as("hr", "POST", `${P}/devices`, { code: "DEMO-OFFLINE-2",
        site: "Warehouse", kind: "fingerprint" });
      const r = await as("hr", "POST", `${P}/sync`,
        { deviceCode: "DEMO-OFFLINE-2" });
      expect(r.body).toMatchObject({ status: "failed", failure: "offline" });
      const ok = await as("hr", "POST", `${P}/sync-runs/${r.body.id}/retry`);
      expect(ok.body).toMatchObject({ status: "ok", attempt: 2 });
    });

  it("another company cannot retry this company's run", async () => {
    const other = await seedCompany(ctx, "rdr2");
    const r = await call(ctx.app, other.hr.token, other.companyId, "POST",
      `${P}/sync-runs/${failedId}/retry`);
    expect(r.status).toBe(404);
    const list = await call(ctx.app, other.hr.token, other.companyId,
      "GET", `${P}/sync-runs`);
    expect(list.body.items).toEqual([]);
  });
});
