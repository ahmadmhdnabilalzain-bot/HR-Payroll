import { describe, expect, it } from "vitest";
import { reportPdf } from "../../src/pdf/report";
import { pensionView, type PensionInputs } from "../../src/pension/model";
import { runOfTenant } from "../../src/pension/source";
import { dewsTable, dueWindow, pensionTable }
  from "../../src/reports/pension/tables";
import { AR, EN } from "../../src/reports/pension/words";

const BANNED = /\b(compliant|approved|certified|guaranteed)\b/i;
const run = runOfTenant();
const make = (computePension: boolean, difcEmployer: boolean,
  cohort = true) => {
  const x: PensionInputs = { settings: { computePension, difcEmployer },
    emirateOf: (s) => (s.includes("abu-dhabi") ? "AD" : "DU"),
    cohortOf: (id) => (cohort && id.length % 2 === 0 ? "law7-1999"
      : cohort ? "dl57-2023" : null) };
  return pensionView(run.people, run.year, run.month, x);
};
const sum = (rows: unknown[][], j: number): bigint =>
  rows.reduce<bigint>((n, r) => {
    const c = r[j] as unknown;
    return typeof c === "object" && c !== null && "fils" in c
      ? n + (c as { fils: bigint }).fils : n;
  }, 0n);

describe("pension report", () => {
  it("is an empty state with no rows or figure when off", () => {
    const t = pensionTable(make(false, true), "en");
    expect(t.off).toBe(true);
    expect(t.rows).toEqual([]);
    expect(t.figure).toBe(0n);
    expect(dewsTable(make(true, false), "en", () => "-").off).toBe(true);
  });

  it("totals equal the sum of the computed rows", () => {
    const v = make(true, false);
    const t = pensionTable(v, "en");
    expect(t.off).toBe(false);
    expect(t.computed).toBeGreaterThan(0);
    for (const [j, key] of [[4, "employee"], [6, "govSupport"],
      [7, "employerPayable"]] as const) {
      expect(sum(t.rows, j)).toBe(v.totals[key]);
      expect(sum([t.total], j)).toBe(v.totals[key]);
    }
    expect(t.figure).toBe(v.totals.employerPayable);
  });

  it("lists not-computed people with a reason, never zero", () => {
    const t = pensionTable(make(true, false, false), "en");
    expect(t.computed).toBe(0);
    expect(t.rows.length).toBeGreaterThan(0);
    for (const r of t.rows) {
      expect(String(r[8])).toMatch(/^Not computed/);
      expect(r.slice(3, 8)).toEqual(["-", "-", "-", "-", "-"]);
    }
    expect(sum([t.total], 7)).toBe(0n);
    expect(t.note).toMatch(/not computed/);
  });

  it("the due-by window is the 1st to 15th of next month", () => {
    expect(dueWindow(2026, 10)).toEqual({ from: "2026-11-01",
      to: "2026-11-15" });
    expect(dueWindow(2026, 12).from).toBe("2027-01-01");
  });

  it("the PDF carries the screen's rows and total", () => {
    const t = pensionTable(make(true, false), "en");
    const doc = reportPdf({ title: "x", columns: t.columns, rows: t.rows,
      total: t.total, note: t.note });
    expect(doc.sections[0]?.table?.rows).toBe(t.rows);
    expect(doc.sections[0]?.table?.total).toBe(t.total);
  });
});

describe("DEWS statement", () => {
  it("shows nationals as not computed with the reason", () => {
    const v = make(false, true);
    const t = dewsTable(v, "en", () => "2022-01-01");
    expect(t.rows.length).toBe(v.rows.length);
    const skipped = t.rows.filter((r) => r[3] === "-");
    expect(skipped.length).toBe(t.skipped);
    for (const r of skipped) expect(String(r[6])).toMatch(/Not computed/);
  });

  it("the total equals the sum of computed rows", () => {
    const v = make(false, true);
    const t = dewsTable(v, "en", () => "2022-01-01");
    expect(sum(t.rows, 4)).toBe(v.totals.dews);
    expect(t.figure).toBe(v.totals.dews);
  });
});

describe("report words", () => {
  it("have Arabic for every key and no banned claim", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const [k, v] of Object.entries(EN)) {
      expect(BANNED.test(v)).toBe(false);
      expect(AR[k as keyof typeof EN].trim()).not.toBe("");
    }
  });
});
