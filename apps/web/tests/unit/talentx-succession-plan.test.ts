import { describe, expect, it } from "vitest";
import { benchByDept, refusal, replay, roleRows, strengthOf, type Payload,
  type View } from "../../src/talentx/succession/model";
import { SEED } from "../../src/talentx/succession/seed";
import { buildDemoSource } from "../../src/demo/data/adapter";

const v: View = replay(SEED, []);
const d = buildDemoSource().at({});
const ready = (over: Partial<Extract<Payload, { kind: "ready" }>> = {}):
  Payload => ({ kind: "ready", jobKey: "head-of-corporate",
    personId: "emp-012", readiness: "now",
    note: "Has covered the head during leave.",
    action: "Lead two client reviews without the head present.",
    due: "2026-12-15", ...over });

describe("impact of loss on a critical role", () => {
  it("the seed carries an impact and a reason for each critical role", () => {
    for (const r of v.roles) {
      expect(["low", "medium", "high"]).toContain(r.impact);
      expect((r.impactWhy ?? "").trim()).not.toBe("");
    }
    expect(v.roles.find((r) => r.jobKey === "head-of-corporate")!.impact)
      .toBe("high");
  });
  it("needs a reason for the impact to mark or edit a role", () => {
    expect(refusal(v, { kind: "mark", jobKey: "teller", reason: "r",
      risk: "low", impact: "high", impactWhy: " " })).toBe("reason");
    expect(refusal(v, { kind: "edit", jobKey: "branch-manager",
      reason: "r", risk: "low", impact: "high", impactWhy: "" }))
      .toBe("reason");
  });
});

describe("development action per successor", () => {
  it("every seeded successor has an action and a due date", () => {
    for (const s of v.successors) {
      expect((s.action ?? "").trim()).not.toBe("");
      expect(s.due).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
  it("nominating needs an action and a real due date", () => {
    const nom = (action: string, due: string): Payload => ({
      kind: "nominate", jobKey: "finance-manager", personId: "emp-012",
      readiness: "later", note: "", action, due });
    expect(refusal(v, nom("", "2027-01-31"))).toBe("action");
    expect(refusal(v, nom("Take the close", "2027-02-30"))).toBe("due");
    expect(refusal(v, nom("Take the close", "2027-01-31"))).toBeNull();
  });
  it("a change of action or due date is a change, not a no-change", () => {
    expect(refusal(v, ready())).toBe("no-change");
    expect(refusal(v, ready({ action: "Lead three client reviews" })))
      .toBeNull();
    expect(refusal(v, ready({ due: "2027-01-15" }))).toBeNull();
    expect(refusal(v, ready({ action: " " }))).toBe("action");
    expect(refusal(v, ready({ due: "" }))).toBe("due");
  });
  it("a changed action is what the picture shows", () => {
    const next = replay(SEED, [{ id: "x", undone: false,
      stamp: { by: "emp-028", role: "hr", on: "2026-10-27" },
      p: ready({ due: "2027-01-15", action: "Lead three reviews" }) }]);
    const s = next.successors.find((x) => x.personId === "emp-012")!;
    expect(s.due).toBe("2027-01-15");
    expect(s.action).toBe("Lead three reviews");
  });
});

describe("bench strength by department", () => {
  it("counts the roles in each department by band", () => {
    const rows = benchByDept([
      { key: "d1", label: "Corporate", level: "gap" },
      { key: "d1", label: "Corporate", level: "strong" },
      { key: "d2", label: "Finance", level: "thin" },
    ]);
    expect(rows).toEqual([
      { key: "d1", label: "Corporate", roles: 2, gap: 1, thin: 0,
        covered: 0, strong: 1 },
      { key: "d2", label: "Finance", roles: 1, gap: 0, thin: 1,
        covered: 0, strong: 0 },
    ]);
  });
  it("every seeded critical role has a bench above a gap", () => {
    const rows = roleRows(v);
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.strength.level !== "gap")).toBe(true);
    expect(strengthOf({ now: 0, soon: 0, later: 0, emergency: 0 }).level)
      .toBe("gap");
  });
  it("the seed shows a bench in at least two departments", () => {
    const rows = benchByDept(roleRows(v).map(({ role, strength }) => {
      const dep = d.grades.role(role.jobKey)?.departmentId ?? "";
      return { key: dep, label: dep, level: strength.level };
    }));
    expect(rows.length).toBeGreaterThanOrEqual(2);
    expect(rows.every((r) => r.roles > 0)).toBe(true);
  });
});
