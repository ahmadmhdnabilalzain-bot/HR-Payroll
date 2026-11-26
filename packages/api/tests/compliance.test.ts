import type { TrainingRequirement } from "@payroll/contract";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { computeCompliance, type ComplianceInput } from
  "../src/talent/compliance";
import { inTrainingAudience } from "../src/talent/training-audience";

const all = { allStaff: true, departmentIds: [], jobTitles: [],
  employeeIds: [] };
const req = (id: string, renew: number | null,
  audience = all): TrainingRequirement => ({ id, courseId: "c1", audience,
  dueWithinDays: 30, renewEveryMonths: renew, status: "active",
  createdOn: "2026-01-01", label: "company rule, not law" });
const emp = (id: string, joined = "2026-06-01", active = true) => ({
  employeeId: id, name: `N ${id}`, departmentId: null, jobTitle: "Clerk",
  joiningDate: joined, active });
const course = { id: "c1", title: "Fire safety", titleAr: null,
  provider: null, deliveryMode: "in-person" as const, durationHours: null,
  certificateValidityMonths: null, status: "active" as const,
  createdAt: "2026-01-01T00:00:00.000Z" };

function input(x: Partial<ComplianceInput>): ComplianceInput {
  return { today: "2026-06-15", dueSoonDays: 14, employees: [emp("e1")],
    requirements: [req("r1", null)], courses: [course], assignments: [],
    ...x };
}

const done = (on: string) => ({ employeeId: "e1", courseId: "c1",
  status: "completed" as const, completedOn: on });

describe("computeCompliance (pure, today 2026-06-15)", () => {
  it("compliance_pending_then_overdue", () => {
    const [r] = computeCompliance(input({}));
    expect(r).toMatchObject({ requiredBy: "2026-07-01", status: "pending" });
    const [late] = computeCompliance(input({ today: "2026-07-02" }));
    expect(late!.status).toBe("overdue");
  });

  it("compliance_renewal_states", () => {
    const at = (on: string) => computeCompliance(input({
      requirements: [req("r1", 12)], assignments: [done(on)] }))[0]!;
    expect(at("2025-06-20")).toMatchObject({ validUntil: "2026-06-20",
      status: "due-soon" });
    expect(at("2025-06-10").status).toBe("expired");
    expect(at("2026-01-01").status).toBe("compliant");
  });

  it("compliance_waived", () => {
    const [r] = computeCompliance(input({ assignments: [{ employeeId: "e1",
      courseId: "c1", status: "waived", completedOn: null }] }));
    expect(r!.status).toBe("waived");
  });

  it("compliance_excludes_leavers", () => {
    expect(computeCompliance(input({ employees: [emp("e1", "2026-01-01",
      false)] }))).toEqual([]);
  });

  it("compliance_job_title_match", () => {
    const a = { ...all, allStaff: false, jobTitles: ["Driver"] };
    const e = (jobTitle: string) => ({ employeeId: "x", departmentId: null,
      jobTitle });
    expect(inTrainingAudience(a, e(" driver "))).toBe(true);
    expect(inTrainingAudience(a, e("Driver Lead"))).toBe(false);
    expect(inTrainingAudience({ ...a, jobTitles: [] }, e("Driver")))
      .toBe(false);
  });

  it("compliance_strictest_requirement", () => {
    const rows = computeCompliance(input({ requirements: [req("r1", null),
      req("r2", 12)] }));
    expect(rows.length).toBe(1);
    expect(rows[0]!.requirementId).toBe("r2");
  });

  it("compliance_property", () => {
    fc.assert(fc.property(fc.array(fc.record({ active: fc.boolean(),
      reqs: fc.integer({ min: 0, max: 3 }) }), { minLength: 1,
      maxLength: 8 }), (xs) => {
      const employees = xs.map((x, i) => emp(`e${i}`, "2026-01-01",
        x.active));
      const requirements = [0, 1, 2].map((i) => req(`r${i}`,
        i === 0 ? null : i * 6));
      const rows = computeCompliance(input({ employees, requirements }));
      const keys = rows.map((r) => `${r.employee.employeeId}|${r.courseId}`);
      expect(new Set(keys).size).toBe(keys.length);
      for (const r of rows) {
        expect(employees.find((e) => e.employeeId ===
          r.employee.employeeId)!.active).toBe(true);
      }
    }));
  });
});
