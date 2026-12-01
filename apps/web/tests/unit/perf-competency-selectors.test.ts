import { describe, expect, it } from "vitest";
import {
  assessedFor,
  competencyOptions,
  type CompetencyState,
  expectedLevelFor,
  gapFor,
  type GradeLookup,
  latestOfKind,
  personGaps,
  teamGaps,
} from "../../src/perf/competency/selectors";
import {
  type Assessment,
  COMPETENCY_INITIAL,
  type CompetencySlice,
} from "../../src/perf/competency/state";

/** People on the fake roster: grade and the department (family). */
const PEOPLE: Record<string, { grade: number; dept: string }> = {
  "emp-a": { grade: 2, dept: "dept-ops" },
  "emp-b": { grade: 5, dept: "dept-ops" },
  "emp-c": { grade: 8, dept: "dept-it" },
  "emp-d": { grade: 8, dept: "dept-retail" },
  "emp-e": { grade: 10, dept: "dept-it" },
};

const grades: GradeLookup = {
  of: (id) => PEOPLE[id] === undefined ? null
    : { grade: PEOPLE[id].grade },
  roleOf: (id) => PEOPLE[id] === undefined ? null
    : { departmentId: PEOPLE[id].dept },
};

const asg = (over: Partial<Assessment>): Assessment => ({ id: 1,
  employeeId: "emp-a", competencyId: "cmp-together", kind: "self",
  level: 2, by: "emp-a", on: "2026-11-01", ...over });

function state(assessments: Assessment[] = []): CompetencyState {
  const slice: CompetencySlice = { ...COMPETENCY_INITIAL,
    perfAssessments: assessments };
  return { ...slice, grades };
}

describe("competencyOptions", () => {
  it("offers each competency's id and name, nothing else", () => {
    const opts = competencyOptions(COMPETENCY_INITIAL);
    expect(opts.map((o) => o.id)).toEqual(
      COMPETENCY_INITIAL.perfCompetencies.map((c) => c.id));
    expect(Object.keys(opts[0] ?? {}).sort()).toEqual(["id", "name"]);
    expect(opts[0]?.name.en).toBe("Working together");
  });
});

describe("expectedLevelFor: by grade range", () => {
  it("grades 1 to 3 expect level 1, 4 to 6 level 2, and so on", () => {
    expect(expectedLevelFor(state(), "emp-a", "cmp-together")).toBe(1);
    expect(expectedLevelFor(state(), "emp-b", "cmp-together")).toBe(2);
    expect(expectedLevelFor(state(), "emp-c", "cmp-together")).toBe(3);
    expect(expectedLevelFor(state(), "emp-e", "cmp-together")).toBe(4);
  });

  it("a job family's own rule beats the rule for every family", () => {
    // Technical depth: every family 7 to 10 expects 3, IT expects 4.
    expect(expectedLevelFor(state(), "emp-d", "cmp-technical")).toBe(3);
    expect(expectedLevelFor(state(), "emp-c", "cmp-technical")).toBe(4);
  });

  it("is null for an unknown person, an unknown competency or no rule",
    () => {
      expect(expectedLevelFor(state(), "emp-zz", "cmp-together")).toBeNull();
      expect(expectedLevelFor(state(), "emp-a", "cmp-none")).toBeNull();
      const bare = { ...state(), perfCompetencies: [{
        ...COMPETENCY_INITIAL.perfCompetencies[0]!, expected: [] }] };
      expect(expectedLevelFor(bare, "emp-a", "cmp-together")).toBeNull();
    });
});

describe("gapFor: the manager's assessment wins over the self one", () => {
  it("is null with no assessment at all", () => {
    expect(gapFor(state(), "emp-b", "cmp-together")).toBeNull();
  });

  it("uses the self assessment when there is no manager one", () => {
    // Grade 5 expects 2; self 1 gives a gap of 1.
    const s = state([asg({ employeeId: "emp-b", level: 1 })]);
    expect(gapFor(s, "emp-b", "cmp-together")).toBe(1);
  });

  it("uses the manager assessment when there is one, even if self says " +
    "otherwise", () => {
    const s = state([asg({ employeeId: "emp-b", level: 1 }),
      asg({ id: 2, employeeId: "emp-b", kind: "manager", level: 3,
        by: "emp-m", on: "2026-11-05" })]);
    // Expected 2, manager gave 3: a gap of -1, not the self gap of 1.
    expect(gapFor(s, "emp-b", "cmp-together")).toBe(-1);
  });

  it("is positive when below the expected level", () => {
    expect(gapFor(state([asg({ employeeId: "emp-e", level: 2 })]),
      "emp-e", "cmp-together")).toBe(2);
  });

  it("the newest manager assessment counts", () => {
    const s = state([asg({ id: 1, kind: "manager", level: 1,
      on: "2026-10-01" }), asg({ id: 2, kind: "manager", level: 2,
      on: "2026-11-20" })]);
    expect(assessedFor(s, "emp-a", "cmp-together")?.level).toBe(2);
  });
});

describe("team gaps", () => {
  it("counts people with a gap and averages the gaps that exist", () => {
    const s = state([
      asg({ employeeId: "emp-a", level: 1 }),
      asg({ id: 2, employeeId: "emp-b", level: 1 }),
      asg({ id: 3, employeeId: "emp-c", level: 3 }),
    ]);
    const row = teamGaps(s, ["emp-a", "emp-b", "emp-c", "emp-d"])
      .find((r) => r.competencyId === "cmp-together");
    // emp-a expects 1 got 1 (0); emp-b expects 2 got 1 (1);
    // emp-c expects 3 got 3 (0); emp-d has no assessment (no figure).
    expect(row).toMatchObject({ figures: 3, withGap: 1 });
    expect(row?.averageGap).toBeCloseTo(1 / 3);
  });

  it("gives a null average when nobody has a figure", () => {
    const row = teamGaps(state(), ["emp-a"])
      .find((r) => r.competencyId === "cmp-together");
    expect(row).toMatchObject({ figures: 0, withGap: 0,
      averageGap: null });
  });

  it("returns one row per competency, in framework order", () => {
    const rows = teamGaps(state(), []);
    expect(rows.map((r) => r.competencyId)).toEqual(
      COMPETENCY_INITIAL.perfCompetencies.map((c) => c.id));
  });
});

describe("per person and latest assessment of a kind", () => {
  it("personGaps gives one row per competency with the figures", () => {
    const rows = personGaps(state([asg({ employeeId: "emp-b", level: 1 })]),
      "emp-b");
    expect(rows).toHaveLength(COMPETENCY_INITIAL.perfCompetencies.length);
    expect(rows[0]).toMatchObject({ competencyId: "cmp-together",
      expected: 2, assessed: 1, kind: "self", gap: 1 });
    expect(rows[1]?.assessed).toBeNull();
  });

  it("latestOfKind keeps the two kinds apart", () => {
    const s = state([asg({ level: 1 }), asg({ id: 2, kind: "manager",
      level: 4 })]);
    expect(latestOfKind(s, "emp-a", "cmp-together", "self")?.level).toBe(1);
    expect(latestOfKind(s, "emp-a", "cmp-together", "manager")?.level)
      .toBe(4);
  });
});
