import { ROUTES, type Deadline } from "@payroll/contract";
import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { buildBrief, type BriefFacts } from "../src/brief/brief";

const rule = { id: "x", label: "x", formula: "x", inputs: {}, result: "x",
  rules: [] };
const dl = (status: Deadline["status"], dueDate: string): Deadline => ({
  id: `wps-salary:${dueDate.slice(0, 7)}`, kind: "wps-salary",
  period: null, dueDate, alertFrom: null, status, statusLabel: status,
  doneOn: null, rule, productDefaults: [] });

function facts(o: Partial<BriefFacts> = {}): BriefFacts {
  return { asOf: "2026-07-10", role: "owner", draftRuns: [],
    approvalsWaiting: 0, correctionsPending: 0, deadlines: [],
    compliance: { asOf: "2026-07-10", checks: [], score: { passed: 0,
      failed: 0, notAssessed: 0, notApplicable: 0, percent: null },
    exposure: { computedTotal: null, computedCount: 0,
      notAssessedCount: 0 }, statement: "x" as never },
    readinessOpen: 0, payroll: { period: null, gross: null,
      previousGross: null, headcount: 0, joiners: 0, leavers: 0 },
    liability: [], ...o };
}

const kinds = (f: BriefFacts) => buildBrief(f).decisions.map((d) => d.kind);

describe("buildBrief", () => {
  it("brief_severity_order", () => {
    expect(kinds(facts({ deadlines: [dl("overdue", "2026-07-01")],
      approvalsWaiting: 1, readinessOpen: 2 }))).toEqual(
      ["deadline-overdue", "approvals-waiting", "readiness-open"]);
  });
  it("brief_hr_has_no_approve_item", () => {
    const runs = [{ id: "r1", status: "needs-review" as const,
      openFindings: 3 }];
    expect(kinds(facts({ role: "hr", draftRuns: runs })))
      .toEqual(["gate-review"]);
    const owner = buildBrief(facts({ draftRuns: runs })).decisions;
    expect(owner.find((d) => d.kind === "pay-run-approval")!.severity)
      .toBe("this-week");
    expect(owner.find((d) => d.kind === "gate-review")!.count).toBe(3);
  });
  it("brief_zero_counts_dropped", () => {
    expect(kinds(facts())).toEqual([]);
  });
  it("brief_liability_null_when_none_computed", () => {
    const row = { employeeNumber: "E-1", employeeName: "x",
      joiningDate: "2020-01-01", basic: fils(1n), gratuity: null,
      status: "refused" as const, reason: "X" };
    const g = buildBrief(facts({ liability: [row, row] })).gratuityLiability;
    expect([g.total, g.notComputedCount]).toEqual([null, 2]);
  });
  it("brief_links_name_real_routes", () => {
    const ids = new Set(ROUTES.map((r) => r.id));
    const all = buildBrief(facts({ draftRuns: [{ id: "r", status: "blocked",
      openFindings: 1 }], approvalsWaiting: 1, correctionsPending: 1,
    deadlines: [dl("overdue", "2026-07-01"), dl("upcoming", "2026-07-20")],
    readinessOpen: 1, compliance: { ...facts().compliance,
      score: { ...facts().compliance.score, failed: 1 } } })).decisions;
    expect(all.length).toBe(8);
    for (const d of all) expect(ids.has(d.link.routeId), d.kind).toBe(true);
  });
  it("payroll delta only with both months", () => {
    const p = { period: { year: 2026, month: 3 }, headcount: 4, joiners: 0,
      leavers: 0 };
    expect(buildBrief(facts({ payroll: { ...p, gross: fils(200000n),
      previousGross: fils(250000n) } })).payroll.delta).toBe("-500.00");
    expect(buildBrief(facts({ payroll: { ...p, gross: fils(200000n),
      previousGross: null } })).payroll.delta).toBeNull();
  });
});
