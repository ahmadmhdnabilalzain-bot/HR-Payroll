import { describe, expect, it } from "vitest";
import {
  buildDemoCompany,
  noticeDaysForGrade,
  unusedLeaveWholeDays,
  workforceSeed,
} from "../src";

const c = buildDemoCompany();
const seed = workforceSeed(c);

describe("the workforce seed", () => {
  it("holds everyone on the payroll on the demo date", () => {
    expect(seed.asOf).toBe(c.asOf);
    expect(seed.people).toHaveLength(c.nationalities.headcount);
    expect(new Set(seed.people.map((p) => p.id)).size)
      .toBe(seed.people.length);
  });

  it("works every figure out from the roster, not by hand", () => {
    for (const p of seed.people) {
      const e = c.employees.find((x) => x.id === p.id)!;
      const wage = e.allowances.reduce((s, a) => s + BigInt(a.monthly),
        BigInt(e.basicMonthly));
      expect(BigInt(p.monthlyWage)).toBe(wage);
      expect(p.basicMonthly).toBe(e.basicMonthly);
      expect(p.uaeNational).toBe(e.nationality === "AE");
      expect(p.contractNoticeDays).toBe(noticeDaysForGrade(e.grade));
      expect(p.contractNoticeDays).toBeGreaterThanOrEqual(30);
      expect(p.contractNoticeDays).toBeLessThanOrEqual(90);
      expect(BigInt(p.bandMid) - BigInt(p.bandFloor)).toBe(100000n);
      expect(p.basicMonthly >= p.bandFloor).toBe(true);
    }
  });

  it("flags the heads as authorised individuals, nobody else", () => {
    const flagged = seed.people.filter((p) => p.regulated !== null);
    expect(flagged.length).toBeGreaterThan(0);
    expect(flagged.every((p) => p.grade >= 8)).toBe(true);
    expect(seed.people.filter((p) => p.grade >= 8 && p.regulated === null))
      .toEqual([]);
  });

  it("gives every person but a probationer a latest rating", () => {
    const unrated = seed.people.filter((p) => p.rating === null);
    expect(unrated.length).toBeLessThanOrEqual(2);
    for (const p of seed.people) {
      if (p.rating !== null) {
        expect(p.rating).toBeGreaterThanOrEqual(1);
        expect(p.rating).toBeLessThanOrEqual(5);
      }
    }
  });

  it("has a line manager for everyone but the top", () => {
    const tops = seed.people.filter((p) => p.managerId === null);
    expect(tops).toHaveLength(1);
    expect(tops[0]!.jobKey).toBe("general-manager");
  });

  it("counts whole unused leave days and never a negative one", () => {
    for (const p of seed.people) {
      const days = unusedLeaveWholeDays(c, p.id, "2026-11-27");
      expect(Number.isInteger(days)).toBe(true);
      expect(days).toBeGreaterThanOrEqual(0);
      expect(days).toBeLessThanOrEqual(30);
    }
    expect(unusedLeaveWholeDays(c, "nobody", "2026-11-27")).toBe(0);
  });

  it("is pure: the same seed twice is the same", () => {
    expect(JSON.stringify(workforceSeed(c), (_k, v) =>
      typeof v === "bigint" ? String(v) : v)).toBe(JSON.stringify(seed,
      (_k, v) => typeof v === "bigint" ? String(v) : v));
  });
});
