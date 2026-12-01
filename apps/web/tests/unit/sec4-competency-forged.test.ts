import { reportsTo } from "@payroll/demo-data";
import { describe, expect, it } from "vitest";
import {
  type CompetencyAction,
  COMPETENCY_INITIAL,
  type CompetencySlice,
  reduceCompetency,
  refusal,
} from "../../src/perf/competency/state";
import { tenantCompany } from "../../src/tenant/company";

/* A forged comp-assess names its own reports list. The reducer must read
 * the reports from the company, so a forged list changes nothing. */

const co = tenantCompany();
const reportsOf = (id: string): string[] =>
  reportsTo(co, id)?.directReportIds ?? [];

/** Real demo ids: emp-003 manages emp-005, emp-007 and emp-008; emp-006
 * reports to emp-004 and is not a report of emp-003. */
const MANAGER = "emp-003";
const REPORT = "emp-005";
const STRANGER = "emp-006";

const base: CompetencySlice = { ...COMPETENCY_INITIAL };

/** A comp-assess with a forged `reports` property, passed with a cast. */
function forged(over: Record<string, unknown>): CompetencyAction {
  return { type: "comp-assess", employeeId: STRANGER,
    competencyId: "cmp-together", kind: "manager", level: 3,
    by: MANAGER, role: "manager", at: "2026-12-01",
    reports: [STRANGER], ...over } as unknown as CompetencyAction;
}

describe("sec-4: the reports come from the company, not the action", () => {
  it("the demo data gives the ids the cases below rely on", () => {
    expect(reportsOf(MANAGER)).toContain(REPORT);
    expect(reportsOf(MANAGER)).not.toContain(STRANGER);
    expect(co.employees.some((e) => e.id === STRANGER)).toBe(true);
  });

  it("refuses a forged manager assessment of a non-report, with a " +
    "reports list naming them, and returns the state unchanged", () => {
    const a = forged({});
    expect(refusal(base, a)).toBe("reports");
    expect(reduceCompetency(base, a)).toBe(base);
  });

  it("accepts a manager assessment of a real direct report", () => {
    const a: CompetencyAction = { type: "comp-assess", employeeId: REPORT,
      competencyId: "cmp-together", kind: "manager", level: 3,
      by: MANAGER, role: "manager", at: "2026-12-01" };
    const s = reduceCompetency(base, a);
    expect(s).not.toBe(base);
    expect(s.perfAssessments).toEqual([{ id: 1, employeeId: REPORT,
      competencyId: "cmp-together", kind: "manager", level: 3,
      by: MANAGER, on: "2026-12-01" }]);
  });

  it("refuses a forged reports list naming a non-report when the " +
    "assessor has no direct reports at all", () => {
    const leaf = co.employees.map((e) => e.id).find((id) =>
      id !== STRANGER && reportsOf(id).length === 0);
    expect(leaf).toBeDefined();
    const a = forged({ by: leaf, employeeId: STRANGER,
      reports: [STRANGER] });
    expect(refusal(base, a)).toBe("reports");
    expect(reduceCompetency(base, a)).toBe(base);
  });

  it("refuses a manager assessment from the employee role even for a " +
    "real direct report", () => {
    const a: CompetencyAction = { type: "comp-assess", employeeId: REPORT,
      competencyId: "cmp-together", kind: "manager", level: 3,
      by: MANAGER, role: "employee", at: "2026-12-01" };
    expect(refusal(base, a)).toBe("who");
    expect(reduceCompetency(base, a)).toBe(base);
  });
});
