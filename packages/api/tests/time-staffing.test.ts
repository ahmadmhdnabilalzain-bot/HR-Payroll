import { beforeAll, describe, expect, it } from "vitest";
import { seedCompany, type Seeded } from "./helpers/seed";
import { asUser, seedTime, type TimeSeed } from "./helpers/seed-time";
import { makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
const URL = "/v1/time/staffing?from=2026-03-02&to=2026-03-02";

describe("staffing flags", () => {
  let ctx: Ctx;
  let s: Seeded;
  let t: TimeSeed;
  let as: ReturnType<typeof asUser>;
  let dept: string;
  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "staffing");
    t = await seedTime(ctx, s);
    as = asUser(ctx, s);
    dept = (await as(s.hr, "POST", "/v1/departments", { name: "Ops" }))
      .body.id;
    for (const e of [s.emp.manager, s.emp.report]) {
      await as(s.hr, "PATCH", `/v1/employees/${e}`, { departmentId: dept });
    }
    await as(s.hr, "PUT", `/v1/departments/${dept}/staffing`,
      { minOnDuty: 2 });
    const r = await as(s.employee, "POST", "/v1/leave-requests", {
      leaveTypeId: t.annualTypeId, startDate: "2026-03-02",
      endDate: "2026-03-02" });
    await as(s.manager, "POST", `/v1/leave-requests/${r.body.id}/approve`,
      {});
  });

  it("lists the day below minimum with who is off, for hr", async () => {
    const r = await as(s.hr, "GET", URL);
    expect(r.status, r.text).toBe(200);
    expect(r.body.items).toHaveLength(1);
    const f = r.body.items[0];
    expect(f).toMatchObject({ code: "BELOW_MINIMUM", date: "2026-03-02",
      departmentId: dept, scope: "department", minimum: 2, available: 1,
      shortBy: 1, headcount: 2 });
    expect(f.onLeave).toHaveLength(1);
    expect(f.rostered).toHaveLength(2);
  });

  it("shows a manager their own department only", async () => {
    const mine = await as(s.manager, "GET", URL);
    expect(mine.status, mine.text).toBe(200);
    expect(mine.body.items).toHaveLength(1);
    const other = await as(s.manager, "GET",
      `${URL}&departmentId=${crypto.randomUUID()}`);
    expect(other.body.items).toEqual([]);
  });

  it("is closed to an employee and checks the range", async () => {
    expect((await as(s.employee, "GET", URL)).status).toBe(403);
    const bad = await as(s.hr, "GET",
      "/v1/time/staffing?from=2026-03-05&to=2026-03-02");
    expect(bad.status).toBe(400);
  });
});
