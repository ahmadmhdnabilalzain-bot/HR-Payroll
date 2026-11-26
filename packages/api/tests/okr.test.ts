import { Kpi, Objective } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { seedCompany, type Seeded, type SeedUser } from "./helpers/seed";
import { addMember } from "./helpers/seed-hr";
import {
  seedTalent,
  talentHit,
  type TalentSeeded,
} from "./helpers/seed-talent";
import { makeApp } from "./helpers/test-app";

let ctx: Awaited<ReturnType<typeof makeApp>>;
let s: Seeded;
let t: TalentSeeded;
let other: SeedUser;
let hit: ReturnType<typeof talentHit>;

const Q1 = { year: 2026, quarter: 1 };

beforeAll(async () => {
  ctx = await makeApp();
  s = await seedCompany(ctx, "okr");
  hit = talentHit(ctx, s);
  t = await seedTalent(ctx, s);
  other = await addMember(ctx, s, "other.okr@example.com", "employee",
    s.emp.outsider);
});

const kpi = (who: SeedUser, extra: Record<string, unknown> = {}) =>
  hit(who, "POST", "/v1/kpis", { title: "Calls", unit: "count",
    direction: "increase", baseline: "0", target: "200", period: Q1,
    ...extra });

describe("objectives and KPIs", () => {
  it("okr_company_objective_visible_to_all", async () => {
    const l = await hit(s.employee, "GET", "/v1/objectives");
    expect(l.body.items.map((o: { id: string }) => o.id))
      .toContain(t.objectiveId);
    const g = await hit(other, "GET", `/v1/objectives/${t.objectiveId}`);
    expect(g.status, g.text).toBe(200);
    const p = await hit(s.employee, "PATCH",
      `/v1/objectives/${t.objectiveId}`, { title: "Mine now" });
    expect(p.status).toBe(403);
  });

  it("okr_employee_kpi_scoped", async () => {
    for (const u of [s.employee, s.manager, s.hr]) {
      const r = await hit(u, "GET", `/v1/kpis/${t.kpiId}`);
      expect(r.status, r.text).toBe(200);
    }
    const no = await hit(other, "GET", `/v1/kpis/${t.kpiId}`);
    expect(no.status).toBe(404);
    const list = await hit(other, "GET", "/v1/kpis");
    expect(list.body.items).toEqual([]);
  });

  it("okr_reading_updates_progress", async () => {
    const k = await kpi(s.employee, { objectiveId: t.objectiveId });
    expect(k.status, k.text).toBe(201);
    const add = (value: string, asOf: string) => hit(s.employee, "POST",
      `/v1/kpis/${k.body.id}/readings`, { value, asOf });
    expect((await add("50", "2026-02-01")).status).toBe(201);
    const r = await add("80", "2026-02-15");
    expect(r.body).toMatchObject({ current: "80", progress: 40,
      lastReadingOn: "2026-02-15" });
    expect(r.body.readings.map((x: { value: string }) => x.value))
      .toEqual(["80", "50"]);
    const o = await hit(s.employee, "GET", `/v1/objectives/${t.objectiveId}`);
    expect(o.body.progress).toBe(40);
    expect(Kpi.safeParse(r.body).success).toBe(true);
  });

  it("okr_reading_future_422", async () => {
    // The clock reads 2026-03-01T08:00Z: Dubai date 2026-03-01.
    const r = await hit(s.employee, "POST", `/v1/kpis/${t.kpiId}/readings`,
      { value: "1", asOf: "2026-03-02" });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("READING_IN_FUTURE");
  });

  it("okr_goal_link_owner_mismatch", async () => {
    const g = await hit(s.hr, "POST", "/v1/goals",
      { title: "Report2 goal", employeeId: s.emp.report2 });
    const r = await kpi(s.hr, { ownerEmployeeId: s.emp.report,
      goalId: g.body.id });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("GOAL_OWNER_MISMATCH");
  });

  it("okr_owner_required_for_unlinked_hr", async () => {
    const r = await kpi(s.hr);
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("OWNER_REQUIRED");
  });

  it("okr_check_in_goal", async () => {
    const g = await hit(s.employee, "POST", "/v1/goals", { title: "Calls" });
    const k = await kpi(s.employee, { goalId: g.body.id });
    const r = await hit(s.employee, "POST", `/v1/kpis/${k.body.id}/readings`,
      { value: "100", asOf: "2026-03-01", checkInGoal: true });
    expect(r.status, r.text).toBe(201);
    const goal = await hit(s.employee, "GET", `/v1/goals/${g.body.id}`);
    expect(goal.body.lastCheckIn.progress).toBe(50);
  });

  it("okr_check_in_closed_goal_rolls_back", async () => {
    const g = await hit(s.employee, "POST", "/v1/goals", { title: "Done" });
    const k = await kpi(s.employee, { goalId: g.body.id });
    await hit(s.employee, "PATCH", `/v1/goals/${g.body.id}`,
      { status: "achieved" });
    const r = await hit(s.employee, "POST", `/v1/kpis/${k.body.id}/readings`,
      { value: "10", asOf: "2026-03-01", checkInGoal: true });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("GOAL_CLOSED");
    const after = await hit(s.employee, "GET", `/v1/kpis/${k.body.id}`);
    expect(after.body.readings).toEqual([]);
  });

  it("okr_period_mismatch", async () => {
    const r = await kpi(s.employee, { objectiveId: t.objectiveId,
      period: { year: 2027, quarter: 1 } });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("PERIOD_MISMATCH");
  });

  it("okr_kpi_closed_409", async () => {
    const k = await kpi(s.employee);
    await hit(s.employee, "PATCH", `/v1/kpis/${k.body.id}`,
      { status: "dropped" });
    const r = await hit(s.employee, "POST", `/v1/kpis/${k.body.id}/readings`,
      { value: "1", asOf: "2026-03-01" });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("KPI_CLOSED");
  });

  it("okr_no_pay_fields", () => {
    const re = /amount|bonus|salary|rating|score/i;
    expect(Object.keys(Kpi.shape).filter((k) => re.test(k))).toEqual([]);
    expect(Object.keys(Objective.shape).filter((k) => re.test(k)))
      .toEqual([]);
  });

  it("okr_audit_has_no_value", async () => {
    const rows = await ctx.deps.db.query<{ data: unknown }>(
      "SELECT data FROM audit_events WHERE action = 'kpi.reading.added'");
    expect(rows.length).toBeGreaterThan(0);
    expect(JSON.stringify(rows)).not.toContain("80");
  });
});
