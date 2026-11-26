import { OrgNode } from "@payroll/contract";
import fc from "fast-check";
import { beforeAll, describe, expect, it } from "vitest";
import { buildOrgChart, type OrgRow } from "../src/talent/org-chart";
import { SENTINELS, seedCompany, type Seeded } from "./helpers/seed";
import { talentHit } from "./helpers/seed-talent";
import { makeApp, sequentialId } from "./helpers/test-app";

const id = (n: number) => sequentialId(n);
const row = (n: number, name: string, manager: number | null,
  active = true): OrgRow => ({ employeeId: id(n), fullName: name,
  fullNameAr: null, jobTitle: "Clerk", departmentId: null,
  departmentName: null, managerId: manager === null ? null : id(manager),
  active });

const A = row(1, "Alia", null);
const B = row(2, "Bilal", 1);
const C = row(3, "Carla", 1);
const D = row(4, "Dina", 2);

describe("buildOrgChart (pure)", () => {
  it("org_chart_tree_and_depth", () => {
    const t = buildOrgChart([C, D, B, A]);
    expect(t.roots).toEqual([id(1)]);
    expect(t.nodes.map((n) => [n.employeeId, n.depth])).toEqual([
      [id(1), 0], [id(2), 1], [id(4), 2], [id(3), 1]]);
    expect(t.nodes[0]!.directReportCount).toBe(2);
    expect(t.brokenLinks).toEqual([]);
  });

  it("org_chart_cycle_breaks_once", () => {
    const t = buildOrgChart([row(7, "X", 8), row(8, "Y", 9),
      row(9, "Z", 7)]);
    const ids = t.nodes.map((n) => n.employeeId);
    expect([...ids].sort()).toEqual([id(7), id(8), id(9)]);
    expect(t.brokenLinks).toEqual([{ employeeId: id(7), managerId: id(8),
      reason: "cycle" }]);
    expect(t.roots).toEqual([id(7)]);
  });

  it("org_chart_manager_left_is_root", () => {
    const t = buildOrgChart([row(5, "Gone", null, false),
      row(6, "Eman", 5), row(10, "Fadi", 99)]);
    expect(t.nodes.map((n) => n.employeeId)).toEqual([id(6), id(10)]);
    expect(t.roots).toEqual([id(6), id(10)]);
    expect(t.brokenLinks).toEqual([
      { employeeId: id(6), managerId: id(5), reason: "manager-left" },
      { employeeId: id(10), managerId: id(99),
        reason: "manager-missing" }]);
  });

  it("org_chart_subtree", () => {
    const t = buildOrgChart([A, B, C, D], id(2));
    expect(t.nodes.map((n) => [n.employeeId, n.depth])).toEqual([
      [id(2), 0], [id(4), 1]]);
  });

  it("org_chart_property", () => {
    fc.assert(fc.property(fc.array(fc.record({
      m: fc.option(fc.integer({ min: 0, max: 45 }), { nil: null }),
      active: fc.boolean() }), { minLength: 1, maxLength: 40 }), (xs) => {
      const rows = xs.map((x, i) => row(i, `P${i % 5}`, x.m, x.active));
      const t = buildOrgChart(rows);
      const ids = t.nodes.map((n) => n.employeeId);
      expect(ids.length).toBe(rows.filter((r) => r.active).length);
      expect(new Set(ids).size).toBe(ids.length);
    }));
  });
});

describe("org chart route and manager cycles", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "org");
  });

  it("org_chart_route_all_roles_minimal", async () => {
    const r = await talentHit(ctx, s)(s.employee, "GET", "/v1/org-chart");
    expect(r.status, r.text).toBe(200);
    const keys = Object.keys(OrgNode.shape).sort();
    for (const n of r.body.nodes) expect(Object.keys(n).sort()).toEqual(keys);
    expect(r.body.nodes.length).toBe(4);
    for (const v of Object.values(SENTINELS)) {
      expect(r.text).not.toContain(v.salary);
      expect(r.text).not.toContain(v.iban);
    }
    const sub = await talentHit(ctx, s)(s.manager, "GET",
      `/v1/org-chart?rootId=${s.emp.manager}`);
    expect(sub.body.nodes.length).toBe(3);
    const none = await talentHit(ctx, s)(s.manager, "GET",
      `/v1/org-chart?rootId=${sequentialId(0xffff)}`);
    expect(none.status).toBe(404);
  });

  it("manager_cycle_refused", async () => {
    const hit = talentHit(ctx, s);
    const r = await hit(s.hr, "PATCH", `/v1/employees/${s.emp.manager}`,
      { managerId: s.emp.report });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("MANAGER_CYCLE");
    const self = await hit(s.hr, "PATCH", `/v1/employees/${s.emp.report}`,
      { managerId: s.emp.report });
    expect(self.status).toBe(422);
  });
});
