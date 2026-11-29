import { calculateGratuity, GRATUITY_PACKS } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import {
  AS_OF,
  buildDemoCompany,
  FORBIDDEN_WORDS,
  LATTICE_ASSUMPTIONS,
  latticeOf,
  nextStep,
  personGrade,
} from "../src/index";

const c = buildDemoCompany();

describe("career lattice", () => {
  it("steps run A to B to C, then the next level", () => {
    const a = { code: "5A", grade: 5, sub: "A" as const, levelName: "x",
      newLevel: false };
    const b = nextStep(a)!;
    expect(b.code).toBe("5B");
    const cc = nextStep(b)!;
    expect(cc.code).toBe("5C");
    const up = nextStep(cc)!;
    expect(up.code).toBe("6A");
    expect(up.newLevel).toBe(true);
    expect(nextStep({ ...a, grade: 10, sub: "C" })).toBeNull();
  });

  it("every person gets the next two grades from their own", () => {
    for (const e of c.employees.filter((x) => x.leavingDate === null)) {
      const l = latticeOf(c, e.id, false)!;
      const pg = personGrade(c, e.id)!;
      expect(l.current.code).toBe(pg.code);
      expect(l.next.length).toBe(pg.grade === 10 && pg.sub !== "A"
        ? (pg.sub === "B" ? 1 : 0) : 2);
      expect(l.next[0]!.step.code).toBe(nextStep(l.current)!.code);
    }
  });

  it("a new level brings the roles and skills the department asks", () => {
    const e = c.employees.find((x) => x.id === "emp-005")!;
    const l = latticeOf(c, e.id, false)!;
    const up = l.next.find((n) => n.step.newLevel);
    if (up !== undefined) {
      expect(up.newCompetencies.length + up.roles.length).toBeGreaterThan(0);
    }
  });

  it("the projection is the engine's figure for the date and basic", () => {
    const e = c.employees.find((x) => x.id === "emp-016")!;
    const l = latticeOf(c, e.id, true)!;
    for (const p of l.projections) {
      const d = p.date <= AS_OF ? AS_OF : p.date;
      const g = calculateGratuity({ joiningDate: e.joiningDate,
        lastWorkingDate: d, unpaidLeaveDays: 0,
        lastBasicMonthly: e.basicMonthly, workerClass: e.workerClass },
      GRATUITY_PACKS).value;
      expect(p.atCurrentBasic).toBe(g.outcome === "paid" ? g.amount : null);
    }
    expect(l.projections[0]!.atNextBasic).not.toBeNull();
  });

  it("without pay there is no band figure and no next-basic estimate", () => {
    const l = latticeOf(c, "emp-016", false)!;
    expect(l.next.every((n) => n.basicFloor === null)).toBe(true);
    expect(l.projections.every((p) => p.atNextBasic === null)).toBe(true);
  });

  it("a UAE national has no labour-law gratuity and the lattice says why",
    () => {
      const l = latticeOf(c, "emp-001", false)!;
      expect(l.projections[0]!.atCurrentBasic).toBeNull();
      expect(l.projections[0]!.note).toMatch(/UAE national/);
    });

  it("no financial-promotion words anywhere in what it writes", () => {
    const texts = [...LATTICE_ASSUMPTIONS];
    for (const e of c.employees) {
      const l = latticeOf(c, e.id, true)!;
      texts.push(...l.projections.map((p) => p.note));
      for (const n of l.next) {
        texts.push(...n.newAsks, ...n.roles.map((r) => r.title));
      }
    }
    for (const t of texts) {
      for (const re of FORBIDDEN_WORDS) expect(t, String(re)).not.toMatch(re);
    }
  });
});
