import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { seedCompany, type Seeded } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
type Who = "owner" | "hr" | "manager" | "employee";
const P = "/v1/attendance/device-punches";

const punch = (badge: string, hh: string, deviceCode = "NG-HQ-01") =>
  ({ deviceCode, badge, at: `2026-03-02T${hh}:00:00.000Z`,
    direction: "in" });

describe("attendance device punches", () => {
  let ctx: Ctx;
  let s: Seeded;
  const as = (who: Who, method: string, path: string, body?: unknown) =>
    call(ctx.app, s[who].token, s.companyId, method, path, body);
  beforeAll(async () => {
    ctx = await makeApp({ start: "2026-03-02T06:00:00.000Z" });
    s = await seedCompany(ctx, "dev");
  });

  it("imports new punches as awaiting a match, repeats counted", async () => {
    const r = await as("hr", "POST", P, { punches: [punch("0017", "04"),
      punch("17", "04"), punch("0042", "05")] });
    expect(r.status, r.text).toBe(201);
    expect(r.body.created).toBe(2);
    expect(r.body.duplicates).toBe(1);
    expect(r.body.items.map((x: { status: string }) => x.status))
      .toEqual(["awaiting-match", "awaiting-match"]);
    const again = await as("hr", "POST", P, { punches: [punch("17", "04"),
      punch("0017", "04", "HP-AA-02")] });
    expect(again.body).toMatchObject({ created: 1, duplicates: 1 });
    const list = await as("hr", "GET", `${P}?status=awaiting-match`);
    expect(list.status, list.text).toBe(200);
    expect(list.body.items.length).toBe(3);
  });

  it("refuses an unnormalised punch with the field", async () => {
    const r = await as("hr", "POST", P, { punches: [{ ...punch("1", "04"),
      at: "2026-03-02T08:00:00+04:00" }] });
    expect(r.status).toBe(400);
    expect(r.body.error.code).toBe("VALIDATION_FAILED");
  });

  it("only owner and HR reach the routes", async () => {
    for (const who of ["manager", "employee"] as const) {
      const r = await as(who, "GET", P);
      expect(r.status, who).toBe(403);
    }
  });

  it("matches to a person once, then refuses with 409", async () => {
    const list = await as("hr", "GET", `${P}?status=awaiting-match`);
    const id = list.body.items[0].id as string;
    const bad = await as("hr", "POST", `${P}/${id}/match`,
      { employeeId: "00000000-0000-4000-8000-00000000dead" });
    expect(bad.body.error.code).toBe("VALIDATION_FAILED");
    const ok = await as("hr", "POST", `${P}/${id}/match`,
      { employeeId: s.emp.report });
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body).toMatchObject({ status: "matched",
      employeeId: s.emp.report });
    expect(ok.body.decidedAt).toBe(ctx.clock.now.toISOString());
    const twice = await as("hr", "POST", `${P}/${id}/decline`,
      { reason: "x" });
    expect(twice.status).toBe(409);
    expect(twice.body.error.code).toBe("DEVICE_PUNCH_NOT_AWAITING");
  });

  it("declines with a reason kept on the punch, not in the audit",
    async () => {
      const list = await as("hr", "GET", `${P}?status=awaiting-match`);
      const id = list.body.items[0].id as string;
      const r = await as("hr", "POST", `${P}/${id}/decline`,
        { reason: "Installer test punch" });
      expect(r.body).toMatchObject({ status: "declined",
        declineReason: "Installer test punch", employeeId: null });
      const missing = await as("hr", "POST",
        `${P}/00000000-0000-4000-8000-00000000beef/decline`,
        { reason: "x" });
      expect(missing.status).toBe(404);
      const rows = await withTenant(ctx.deps.db, { companyId: s.companyId,
        userId: null }, (tx) => tx.query<{ action: string; data: unknown }>(
        `SELECT action, data FROM audit_events WHERE company_id = $1
         AND action LIKE 'device-punch%' ORDER BY seq`, [s.companyId]));
      expect(rows.map((x) => x.action)).toEqual([
        "device-punches.imported", "device-punches.imported",
        "device-punch.matched", "device-punch.declined"]);
      expect(rows[0]?.data).toEqual({ count: 2, duplicateCount: 1 });
      expect(JSON.stringify(rows)).not.toContain("Installer");
    });

  it("lists every status when none is asked", async () => {
    const r = await as("owner", "GET", P);
    const st = r.body.items.map((x: { status: string }) => x.status).sort();
    expect(st).toEqual(["awaiting-match", "declined", "matched"]);
  });

  it("a match writes one device attendance row, once", async () => {
    const imp = await as("hr", "POST", P, { punches: [
      punch("0200", "04"), { ...punch("0200", "09"), direction: "out" }] });
    const [inn, out] = imp.body.items as { id: string }[];
    const m = await as("hr", "POST", `${P}/${inn!.id}/match`,
      { employeeId: s.emp.report2 });
    expect(m.status, m.text).toBe(200);
    const rows = () => ctx.deps.db.query<{ source: string;
      created_by: string; clock_out: string | null; minutes: number | null;
      employee_id: string }>(
      `SELECT * FROM attendance WHERE device_punch_id = $1`, [inn!.id]);
    const [row] = await rows();
    expect(row).toMatchObject({ source: "device",
      employee_id: s.emp.report2, created_by: s.hr.userId, clock_out: null });
    const again = await as("hr", "POST", `${P}/${inn!.id}/match`,
      { employeeId: s.emp.report2 });
    expect(again.status).toBe(409);
    expect((await rows()).length).toBe(1);
    const o = await as("hr", "POST", `${P}/${out!.id}/match`,
      { employeeId: s.emp.report2 });
    expect(o.status, o.text).toBe(200);
    const [closed] = await rows();
    expect(closed?.minutes).toBe(300);
    const a = await ctx.deps.db.query<{ data: Record<string, unknown> }>(
      `SELECT data FROM audit_events WHERE company_id = $1
       AND action = 'device-punch.matched' ORDER BY seq DESC LIMIT 1`,
      [s.companyId]);
    expect(Object.keys(a[0]!.data).sort())
      .toEqual(["attendanceId", "employeeId"]);
  });

  it("unmatched and declined punches write nothing", async () => {
    const before = await ctx.deps.db.query(
      "SELECT 1 FROM attendance WHERE source = 'device'");
    const imp = await as("hr", "POST", P,
      { punches: [punch("0300", "06")] });
    await as("hr", "POST", `${P}/${imp.body.items[0].id}/decline`,
      { reason: "test" });
    const after = await ctx.deps.db.query(
      "SELECT 1 FROM attendance WHERE source = 'device'");
    expect(after.length).toBe(before.length);
  });

  it("refuses a match in a locked period, leaving the punch open",
    async () => {
      const imp = await as("hr", "POST", P, { punches: [
        { ...punch("0400", "04"), at: "2026-02-10T04:00:00.000Z" }] });
      const id = imp.body.items[0].id as string;
      await ctx.deps.db.query(
        `INSERT INTO timesheets (id, company_id, employee_id, year, month,
           status, created_at) VALUES ('00000000-0000-4000-8000-00000000d3e1',
           $1, $2, 2026, 2, 'approved', now())`,
        [s.companyId, s.emp.report]);
      const r = await as("hr", "POST", `${P}/${id}/match`,
        { employeeId: s.emp.report });
      expect(r.status).toBe(409);
      expect(r.body.error.code).toBe("TIMESHEET_LOCKED");
      const st = await ctx.deps.db.query<{ status: string }>(
        "SELECT status FROM device_punches WHERE id = $1", [id]);
      expect(st[0]?.status).toBe("awaiting-match");
    });

  it("another company cannot match this company's punch", async () => {
    const other = await seedCompany(ctx, "dev2");
    const list = await as("hr", "GET", `${P}?status=awaiting-match`);
    const id = list.body.items[0].id as string;
    const r = await call(ctx.app, other.hr.token, other.companyId, "POST",
      `${P}/${id}/match`, { employeeId: other.emp.report });
    expect(r.status).toBe(404);
  });
});
