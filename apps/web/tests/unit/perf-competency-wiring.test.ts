import { describe, expect, it } from "vitest";
import expectFile from "../../src/perf/competency/kernel.expect";
import { competencyAudit } from "../../src/perf/competency/audit";
import { AREAS } from "../../src/perf/competency/areas";
import mod from "../../src/perf/competency/module";
import { COMPETENCY_INITIAL, type CompetencyAction } from
  "../../src/perf/competency/state";
import { W, REFUSAL } from "../../src/perf/competency/words";

describe("competency wiring", () => {
  it("area ids start with competency. and the roles are as specified",
    () => {
      const byId = Object.fromEntries(AREAS.map((a) => [a.id, a]));
      expect(Object.keys(byId).sort()).toEqual(["competency.assess",
        "competency.framework", "competency.gaps"]);
      expect(byId["competency.framework"]?.roles).toEqual(["hr", "gm"]);
      expect(byId["competency.assess"]?.roles).toEqual(["hr", "gm",
        "manager", "employee"]);
      expect(byId["competency.gaps"]?.roles).toEqual(["hr", "gm",
        "manager"]);
    });

  it("the module owns the perf-competency section and the comp- actions",
    () => {
      expect(mod.id).toBe("perf-competency");
      expect(mod.sections).toEqual(["perf-competency"]);
      expect(expectFile.areas).toEqual(AREAS.map((a) => a.id));
      expect(expectFile.reducers.every((r) => r.startsWith("comp-")))
        .toBe(true);
      expect(expectFile.stateKeys.sort()).toEqual(["nextAssessment",
        "nextCompetency", "perfAssessments", "perfCompetencies"]);
      expect(Object.keys(COMPETENCY_INITIAL).sort()).toEqual(
        expect.arrayContaining(expectFile.stateKeys));
    });

  it("every area's route points at the competency section", () => {
    for (const a of AREAS) {
      expect(typeof a.route === "function" ? "fn"
        : a.route.section).toMatch(/^(fn|perf-competency)$/);
    }
  });

  it("every visible word has English and Arabic", () => {
    for (const [k, p] of Object.entries(W)) {
      expect([k, p.en.trim() !== ""]).toEqual([k, true]);
      expect([k, p.ar.trim() !== ""]).toEqual([k, true]);
    }
    for (const p of Object.values(REFUSAL)) {
      expect(p.en.trim()).not.toBe("");
      expect(p.ar.trim()).not.toBe("");
    }
  });

  it("the English words never use the sign-off word we avoid", () => {
    const en = [...Object.values(W), ...Object.values(REFUSAL)]
      .map((p) => p.en).join(" ");
    expect(en).not.toMatch(/approv/i);
  });

  it("an audit line names who did it and what", () => {
    const made: string[] = [];
    const make = (action: string, _area: string, _subj: unknown,
      summary: string) => {
      made.push(action, summary);
      return {} as never;
    };
    const ctx = { s: COMPETENCY_INITIAL, d: {} as never, who: "Lina", make };
    const a: CompetencyAction = { type: "comp-assess",
      employeeId: "emp-101", competencyId: "cmp-together", kind: "manager",
      level: 3, by: "emp-100", role: "manager", at: "2026-12-01",
      reports: ["emp-101"] };
    competencyAudit(a, ctx as never);
    expect(made[0]).toBe("competency.assess");
    expect(made[1]).toContain("Lina recorded a manager assessment");
  });
});
