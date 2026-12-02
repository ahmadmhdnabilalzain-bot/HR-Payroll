import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { seedCompany, type Seeded } from "./helpers/seed";
import { asUser, seedTime, type TimeSeed } from "./helpers/seed-time";
import { makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

/** Refusal audit rows, all companies (the test handle bypasses RLS). */
async function refusalRows(ctx: Ctx) {
  return ctx.deps.db.query<{ company_id: string; actor_user_id: string;
    entity_type: string; entity_id: string; data: unknown }>(
    "SELECT company_id, actor_user_id, entity_type, entity_id, data " +
    "FROM audit_events WHERE action = 'clock.refused-outside-site' " +
    "ORDER BY seq");
}

/** Attendance rows for one employee (the refused clock-in left none). */
async function attendanceOf(ctx: Ctx, companyId: string,
  employeeId: string) {
  const [r] = await ctx.deps.db.query<{ n: number }>(
    "SELECT count(*)::int AS n FROM attendance " +
    "WHERE company_id = $1 AND employee_id = $2", [companyId, employeeId]);
  return r!.n;
}

const deg = (m: number) => m / 6371008.8 * 180 / Math.PI;
const IN = "/v1/attendance/clock-in";
const OUT = "/v1/attendance/clock-out";

/** Ruling 12: record and flag by default; the company setting refuses. */
describe("clock-in outside the site: company refusal setting", () => {
  let ctx: Ctx;
  let s: Seeded;
  let t: TimeSeed;
  let as: ReturnType<typeof asUser>;
  let other: Seeded;
  const profile = (geofenceMode: string) =>
    as(s.hr, "PUT", `/v1/employees/${s.emp.report}/time-profile`, {
      workMode: "site", geofenceMode, workSiteIds: [t.siteId],
      wfhTracked: false, shiftWorker: false });
  const refuse = (on: boolean) =>
    as(s.hr, "PUT", "/v1/time/settings", { refuseOutsideSite: on });
  const far = { lat: 1.5 + deg(2000), lng: 1.5, accuracyM: 10 };
  const near = { lat: 1.5 + deg(50), lng: 1.5, accuracyM: 10 };
  const clockIn = (body: unknown) => as(s.employee, "POST", IN, body);
  const clockOut = async () => {
    ctx.clock.advance(60_000);
    await as(s.employee, "POST", OUT);
    ctx.clock.advance(60_000);
  };
  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "refuse");
    other = await seedCompany(ctx, "refuse-other");
    t = await seedTime(ctx, s);
    as = asUser(ctx, s);
  });
  beforeEach(() => ctx.clock.advance(3_600_000));

  it("the setting is off by default and is readable", async () => {
    const r = await as(s.hr, "GET", "/v1/time/settings");
    expect(r.status, r.text).toBe(200);
    expect(r.body.refuseOutsideSite).toBe(false);
  });

  it("by default an outside clock-in is accepted and flagged", async () => {
    await refuse(false);
    await profile("require");
    const r = await clockIn({ method: "web", location: far });
    expect(r.status, r.text).toBe(201);
    expect(r.body.exception).toBe("outside-geofence");
    await clockOut();
  });

  it("with the setting on, an outside clock-in is refused", async () => {
    await refuse(true);
    await profile("require");
    const before = await refusalRows(ctx);
    const open = await attendanceOf(ctx, s.companyId, s.emp.report);
    const r = await clockIn({ method: "web", location: far });
    expect(r.status, r.text).toBe(422);
    expect(r.body.error.code).toBe("OUTSIDE_SITE_REFUSED");
    expect(JSON.stringify(r.body)).not.toMatch(/lat|lng|1\.5/);
    // The request rolled back: no attendance row was written...
    expect(await attendanceOf(ctx, s.companyId, s.emp.report)).toBe(open);
    // ...but its refusal line survived the rollback, written after it:
    // one new row, for this company, this employee and this user.
    const after = await refusalRows(ctx);
    expect(after.length).toBe(before.length + 1);
    expect(after.at(-1)).toMatchObject({ company_id: s.companyId,
      actor_user_id: s.employee.userId, entity_type: "employee",
      entity_id: s.emp.report });
    expect(JSON.stringify(after.at(-1))).not.toMatch(/lat|lng|1\.5/);
    // Row-level security still scopes it: another company sees none.
    const seen = await withTenant(ctx.deps.db,
      { companyId: other.companyId, userId: other.owner.userId }, (tx) =>
        tx.query<{ id: string }>("SELECT 1 AS id FROM audit_events " +
          "WHERE action = 'clock.refused-outside-site' AND " +
          "company_id = $1", [s.companyId]));
    expect(seen).toEqual([]);
  });

  it("with the setting on, no location is refused too", async () => {
    await refuse(true);
    await profile("record");
    const r = await clockIn({ method: "web", locationDecision: "declined" });
    expect(r.status, r.text).toBe(422);
    expect(r.body.error.code).toBe("OUTSIDE_SITE_REFUSED");
  });

  it("with the setting on, an inside clock-in is accepted", async () => {
    await refuse(true);
    await profile("require");
    const r = await clockIn({ method: "web", location: near });
    expect(r.status, r.text).toBe(201);
    expect(r.body.exception).toBeNull();
    await clockOut();
  });

  it("geofence off never refuses, even with the setting on", async () => {
    await refuse(true);
    await profile("off");
    const r = await clockIn({ method: "web", location: far });
    expect(r.status, r.text).toBe(201);
    expect(r.body.geofence.result).toBe("not-applied");
    await clockOut();
    await refuse(false);
  });
});
