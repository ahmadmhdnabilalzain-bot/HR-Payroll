import { describe, expect, it } from "vitest";
import { fils, mulDiv } from "@payroll/engine";
import { buildDemoSource } from "../../src/demo/data/adapter";
import type { WfPerson } from "../../src/demo/data/intel-workforce-types";
import {
  analysedCount,
  equityRows,
  METHOD,
  ols,
} from "../../src/intel/workforce/equity";
import { equityDoc } from "../../src/intel/workforce/docs";
import { FORBIDDEN } from "../../src/intel/workforce/rules";

const seed = buildDemoSource().at({}).workforce.seed;
const asOf = seed.asOf;
const tpl = seed.people[0]!;

/** A synthetic person whose pay is exactly what the formula says. */
function make(i: number, female: boolean, tenureYears: number,
  rating: number, gapBps: number, national = false): WfPerson {
  const mid = 2000000n;
  const y = 10000 + 100 * tenureYears + 300 * rating + (female ? gapBps : 0);
  const joined = String(2026 - tenureYears) + "-10-27";
  return { ...tpl, id: `s-${String(i)}`, gender: female ? "female"
    : "male", uaeNational: national, joiningDate: joined, rating,
  bandMid: fils(mid), basicMonthly: fils(mid * BigInt(y) / 10000n) };
}

const crowd = (nWomen: number, nMen: number, gap: number): WfPerson[] => {
  const out: WfPerson[] = [];
  for (let i = 0; i < nWomen; i += 1) {
    out.push(make(i, true, 1 + (i % 4) * 3, 2 + (i % 3), gap));
  }
  for (let i = 0; i < nMen; i += 1) {
    out.push(make(100 + i, false, 2 + (i % 5) * 2, 1 + (i % 4), gap));
  }
  return out;
};

describe("least squares", () => {
  it("recovers the coefficients of an exact relationship", () => {
    const x: number[][] = [];
    const y: number[] = [];
    for (let t = 0; t < 6; t += 1) {
      for (const r of [1, 3, 5]) {
        for (const g of [0, 1]) {
          x.push([1, t, r, g]);
          y.push(100 + 2 * t + 5 * r - 3 * g);
        }
      }
    }
    const b = ols(x, y)!;
    [100, 2, 5, -3].forEach((v, i) => expect(b[i]).toBeCloseTo(v, 6));
  });

  it("returns null when the columns cannot be told apart", () => {
    expect(ols([[1, 1], [1, 1], [1, 1]], [1, 2, 3])).toBeNull();
  });
});

describe("the gap that is left at equal tenure and rating", () => {
  it("finds the planted gap and its cost, in basis points of the band",
    () => {
      const people = crowd(8, 9, -400);
      const row = equityRows(people, asOf).find((r) => r.id === "gender")!;
      expect(row.suppressed).toBe(false);
      expect(row.adjustedBps).toBeGreaterThanOrEqual(-401);
      expect(row.adjustedBps).toBeLessThanOrEqual(-399);
      expect(row.highlight).toBe(true);
      const women = people.filter((p) => p.gender === "female");
      const want = women.reduce((s, p) =>
        s + mulDiv(p.bandMid, BigInt(-row.adjustedBps!), 10000n, "HALF_UP"),
      0n);
      expect(row.costMonthly).toBe(want);
      expect(row.costAnnual).toBe(want * 12n);
    });

  it("no gap, no highlight and no cost", () => {
    const row = equityRows(crowd(8, 9, 0), asOf)
      .find((r) => r.id === "gender")!;
    expect(Math.abs(row.adjustedBps!)).toBeLessThan(2);
    expect(row.highlight).toBe(false);
    expect(row.costMonthly).toBeNull();
  });

  it("a nationality row is context: it never carries a cost", () => {
    const people = crowd(8, 9, 0).map((p, i) => i < 6 ? { ...p,
      uaeNational: true, basicMonthly: fils(p.basicMonthly * 9n / 10n) }
      : p);
    const row = equityRows(people, asOf)
      .find((r) => r.id === "nationality")!;
    expect(row.suppressed).toBe(false);
    expect(row.context).toBe(true);
    expect(row.costMonthly).toBeNull();
  });
});

describe("small groups are hidden whole", () => {
  it("fewer than 5 on a side leaves no number at all", () => {
    const rows = equityRows(crowd(4, 12, -500), asOf);
    const g = rows.find((r) => r.id === "gender")!;
    expect(g.suppressed).toBe(true);
    expect(g.rawBps).toBeNull();
    expect(g.adjustedBps).toBeNull();
    expect(g.explainedBps).toBeNull();
    expect(g.costMonthly).toBeNull();
    expect(g.costAnnual).toBeNull();
    expect(g.reason).toMatch(/fewer than 5/);
    expect(JSON.stringify(g, (_k, v) => typeof v === "bigint"
      ? String(v) : v)).not.toMatch(/\b[0-4]\b people/);
  });

  it("exactly 5 and 5 is shown", () => {
    const g = equityRows(crowd(5, 5, -300), asOf)
      .find((r) => r.id === "gender")!;
    expect(g.suppressed).toBe(false);
  });

  it("the PDF and CSV rows are built from the suppressed rows", () => {
    const people = crowd(4, 12, -500);
    const doc = equityDoc(equityRows(people, asOf), analysedCount(people),
      asOf);
    const text = JSON.stringify(doc, (_k, v) => typeof v === "bigint"
      ? String(v) : v);
    const g = doc.sections.flatMap((s) => s.table?.rows ?? [])
      .find((r) => r[0] === "Gender")!;
    expect(g.slice(3, 7).every((c) => c === "" || c === "Hidden"))
      .toBe(true);
    expect(text).toMatch(/Hidden/);
    expect(text).not.toMatch(FORBIDDEN);
  });

  it("never lists a person and never shows a group size", () => {
    const people = crowd(8, 9, -400);
    const text = JSON.stringify(equityRows(people, asOf),
      (_k, v) => typeof v === "bigint" ? String(v) : v);
    for (const p of people) expect(text).not.toContain(p.id);
    expect(Object.keys(equityRows(people, asOf)[0]!)
      .some((k) => /^(n|size|count|people)/i.test(k))).toBe(false);
  });
});

describe("the demo company", () => {
  it("shows only rows whose both sides hold five or more", () => {
    const rows = equityRows(seed.people, asOf);
    expect(rows.length).toBe(5);
    const rated = seed.people.filter((p) => p.rating !== null);
    expect(rated.length).toBe(analysedCount(seed.people));
    expect(rated.length).toBeGreaterThan(25);
    for (const r of rows) {
      if (!r.suppressed) expect(typeof r.adjustedBps).toBe("number");
      else expect(r.adjustedBps).toBeNull();
    }
    expect(JSON.stringify(rows, (_k, v) => typeof v === "bigint"
      ? String(v) : v)).not.toMatch(FORBIDDEN);
  });

  it("explains its method in plain words", () => {
    expect(METHOD.length).toBeGreaterThanOrEqual(4);
    expect(METHOD.join(" ")).toMatch(/fewer|under 5/);
  });
});
