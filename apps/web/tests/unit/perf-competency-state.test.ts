import { describe, expect, it } from "vitest";
import {
  type Assessment,
  type CompetencyAction,
  type CompetencyInput,
  COMPETENCY_INITIAL,
  type CompetencySlice,
  type Level,
  reduceCompetency,
  refusal,
} from "../../src/perf/competency/state";

const base: CompetencySlice = { ...COMPETENCY_INITIAL };
// Real demo ids: emp-003 manages emp-005, emp-007 and emp-008; emp-006
// reports to emp-004, so it is not a report of emp-003.
const LEVELS = [1, 2, 3, 4] as const;

/** A valid competency to save: four levels, one behaviour each. */
function sample(over: Partial<CompetencyInput> = {}): CompetencyInput {
  return { id: null, name: { en: "Care", ar: "رعاية" },
    description: { en: "Demo competency.", ar: "كفاءة تجريبية." },
    levels: LEVELS.map((l) => ({ level: l as Level,
      label: { en: `L${l}`, ar: `م${l}` },
      behaviours: [{ en: "Acts", ar: "يتصرف" }] })),
    expected: [{ gradeFrom: 1, gradeTo: 10, level: 2, familyId: null }],
    ...over };
}

const save = (s: CompetencySlice, by: string, role: "hr" | "gm" |
  "manager" | "employee" | "it", over: Partial<CompetencyInput> = {}) =>
  reduceCompetency(s, { type: "comp-save", competency: sample(over), by,
    role, at: "2026-12-01" });

type AssessAct = Extract<CompetencyAction, { type: "comp-assess" }>;
function assess(s: CompetencySlice, over: Partial<AssessAct> = {}) {
  const a: AssessAct = { type: "comp-assess", employeeId: "emp-005",
    competencyId: "cmp-together", kind: "manager", level: 3,
    by: "emp-003", role: "manager", at: "2026-12-01", ...over };
  return reduceCompetency(s, a);
}

describe("competency framework: the seed", () => {
  it("starts with four demo competencies, four levels each", () => {
    expect(base.perfCompetencies).toHaveLength(4);
    for (const c of base.perfCompetencies) {
      expect(c.levels.map((l) => l.level)).toEqual([1, 2, 3, 4]);
      for (const l of c.levels) {
        expect(l.behaviours.length).toBeGreaterThanOrEqual(2);
        expect(l.behaviours.length).toBeLessThanOrEqual(3);
      }
      expect(c.description.en).toMatch(/^Demo competency, replace/);
    }
  });

  it("starts with no assessments and both counters at 1 or more", () => {
    expect(base.perfAssessments).toEqual([]);
    expect(base.nextAssessment).toBe(1);
    expect(base.nextCompetency).toBeGreaterThanOrEqual(1);
  });
});

describe("comp-save: only HR and the General manager", () => {
  it("HR adds a competency with the next id", () => {
    const s = save(base, "emp-001", "hr");
    expect(s.perfCompetencies).toHaveLength(5);
    expect(s.perfCompetencies[4]?.id).toBe("cmp-5");
    expect(s.nextCompetency).toBe(base.nextCompetency + 1);
  });

  it("the General manager may save too", () => {
    expect(save(base, "emp-002", "gm").perfCompetencies).toHaveLength(5);
  });

  it("refuses every other seat and returns the same state", () => {
    for (const role of ["manager", "employee", "it"] as const) {
      expect(save(base, "emp-003", role)).toBe(base);
    }
  });

  it("changing an existing competency replaces it", () => {
    const s = save(base, "emp-001", "hr", { id: "cmp-together",
      name: { en: "Teamwork", ar: "العمل الجماعي" } });
    expect(s.perfCompetencies).toHaveLength(4);
    expect(s.perfCompetencies[0]?.name.en).toBe("Teamwork");
  });

  it("refuses a competency that does not exist yet by its id", () => {
    expect(save(base, "emp-001", "hr", { id: "cmp-nope" })).toBe(base);
  });

  it("needs a name and description in both languages", () => {
    expect(save(base, "emp-001", "hr", { name: { en: "X", ar: " " } }))
      .toBe(base);
    expect(save(base, "emp-001", "hr", { description: { en: "", ar: "ب" } }))
      .toBe(base);
  });

  it("needs exactly four levels, numbered 1 to 4 in order", () => {
    const three = sample().levels.slice(0, 3);
    expect(save(base, "emp-001", "hr", { levels: three })).toBe(base);
    const swapped = sample().levels.map((l, i) => i < 2
      ? { ...l, level: (3 - i) as Level } : l);
    expect(save(base, "emp-001", "hr", { levels: swapped })).toBe(base);
  });

  it("refuses an expected rule with a level outside 1 to 4 or grades " +
    "in the wrong order", () => {
    const bad = [{ gradeFrom: 4, gradeTo: 2, level: 2 as Level,
      familyId: null }];
    expect(save(base, "emp-001", "hr", { expected: bad })).toBe(base);
    const level = [{ gradeFrom: 1, gradeTo: 2, level: 5 as Level,
      familyId: null }];
    expect(save(base, "emp-001", "hr", { expected: level })).toBe(base);
  });
});

describe("comp-remove", () => {
  it("HR removes a competency nobody has been assessed on", () => {
    const s = reduceCompetency(base, { type: "comp-remove",
      id: "cmp-ownership", by: "emp-001", role: "hr", at: "2026-12-01" });
    expect(s.perfCompetencies.map((c) => c.id)).not.toContain(
      "cmp-ownership");
  });

  it("refuses a removal by any seat but HR and the General manager", () => {
    const a: CompetencyAction = { type: "comp-remove", id: "cmp-ownership",
      by: "emp-100", role: "manager", at: "2026-12-01" };
    expect(reduceCompetency(base, a)).toBe(base);
  });

  it("refuses to remove a competency that has assessments", () => {
    const used = assess(base, { competencyId: "cmp-ownership" });
    const a: CompetencyAction = { type: "comp-remove", id: "cmp-ownership",
      by: "emp-001", role: "hr", at: "2026-12-01" };
    expect(refusal(used, a)).toBe("used");
    expect(reduceCompetency(used, a)).toBe(used);
  });
});

describe("comp-assess: who may record what", () => {
  it("a person records their own self assessment", () => {
    const s = assess(base, { kind: "self", employeeId: "emp-101",
      by: "emp-101", role: "employee", level: 2 });
    expect(s.perfAssessments).toEqual([{ id: 1, employeeId: "emp-101",
      competencyId: "cmp-together", kind: "self", level: 2,
      by: "emp-101", on: "2026-12-01" }]);
    expect(s.nextAssessment).toBe(2);
  });

  it("a person cannot record a self assessment for someone else", () => {
    const s = assess(base, { kind: "self", employeeId: "emp-101",
      by: "emp-102", role: "employee" });
    expect(s).toBe(base);
  });

  it("a manager records the manager assessment of a direct report", () => {
    const s = assess(base, { employeeId: "emp-005" });
    expect(s.perfAssessments[0]?.kind).toBe("manager");
    expect(s.perfAssessments[0]?.by).toBe("emp-003");
  });

  it("a manager cannot record a manager assessment for a non-report",
    () => {
      expect(assess(base, { employeeId: "emp-006" })).toBe(base);
    });

  it("a manager cannot give themselves a manager assessment", () => {
    expect(assess(base, { employeeId: "emp-003", by: "emp-003" }))
      .toBe(base);
  });

  it("an employee cannot record a manager assessment", () => {
    expect(assess(base, { role: "employee", by: "emp-005" })).toBe(base);
  });

  it("HR and the General manager record no assessments", () => {
    expect(assess(base, { role: "hr", by: "emp-001", kind: "self",
      employeeId: "emp-001" })).toBe(base);
    expect(assess(base, { role: "gm", by: "emp-002" })).toBe(base);
  });

  it("the IT seat records nothing", () => {
    expect(assess(base, { role: "it", by: "emp-100" })).toBe(base);
  });

  it("refuses a level outside 1 to 4, an unknown competency and a bad " +
    "date", () => {
    expect(assess(base, { level: 5 as Level })).toBe(base);
    expect(assess(base, { competencyId: "cmp-none" })).toBe(base);
    expect(assess(base, { at: "1 Dec" })).toBe(base);
  });

  it("keeps each entry: a later assessment does not replace an earlier", () => {
    const one = assess(base, { level: 2 });
    const two = assess(one, { level: 4 });
    expect(two.perfAssessments.map((a: Assessment) => a.level))
      .toEqual([2, 4]);
  });
});
