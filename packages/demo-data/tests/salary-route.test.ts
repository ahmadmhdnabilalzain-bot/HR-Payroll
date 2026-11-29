import { describe, expect, it } from "vitest";
import {
  applyIbanFix,
  buildDemoCompany,
  buildStatement,
  employeesWithCase,
  expectedItems,
  fakeIban,
  type DemoCompany,
} from "../src/index";

/**
 * The salary-file route (tenant-configuration spec 2.5). `wps` (the
 * default, and what every existing test expects) builds the WPS file
 * and its statement vocabulary; `plain` builds a salary payment file in
 * a sample layout with none of that wording. Only words differ: the
 * people, the amounts, the line counts and the references' order are
 * the same.
 */
const WORDS = /\bWPS\b|\bSIF\b|Wage Protection/;

function wordsOf(c: DemoCompany): string[] {
  const out: string[] = [c.sif.fileName, c.sif.report];
  for (const p of ["2026-09", "2026-10"] as const) {
    const s = buildStatement(c, p);
    out.push(s.fileName);
    for (const l of s.lines) out.push(l.reference, l.narrative,
      l.ourRef ?? "");
    for (const x of expectedItems(c, p)) out.push(x.ourRef, x.source);
  }
  return out;
}

describe("the salary-file route", () => {
  const wps = buildDemoCompany();
  const plain = buildDemoCompany(undefined, { salaryRoute: "plain" });

  it("defaults to the WPS route, as before", () => {
    expect(wps.salaryRoute).toBe("wps");
    expect(wps.sif.fileName).toMatch(/\.SIF$/);
    expect(wordsOf(wps).some((w) => WORDS.test(w))).toBe(true);
    const s = buildStatement(wps, "2026-10");
    expect(s.lines.some((l) => l.narrative.startsWith("WPS CREDIT")))
      .toBe(true);
    expect(s.lines.some((l) => l.narrative === "WPS FILE PROCESSING FEE"))
      .toBe(true);
  });

  it("the plain route has no WPS, SIF or Wage Protection wording", () => {
    expect(plain.salaryRoute).toBe("plain");
    expect(plain.sif.fileName).toMatch(/\.txt$/);
    expect(wordsOf(plain).filter((w) => WORDS.test(w))).toEqual([]);
  });

  it("keeps the route when HR enters an IBAN (the file is rebuilt)", () => {
    const held = employeesWithCase(plain, "missing-iban")[0]!;
    const n = Number(held.id.slice(4));
    const r = applyIbanFix(plain, held.id, fakeIban(n).value);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.demo.salaryRoute).toBe("plain");
    expect(r.demo.sif.employees).toBe(plain.sif.employees + 1);
    expect(wordsOf(r.demo).filter((w) => WORDS.test(w))).toEqual([]);
    const w = applyIbanFix(wps, held.id, fakeIban(n).value);
    expect(w.ok && w.demo.sif.fileName).toMatch(/\.SIF$/);
  });

  it("only words differ: same file, same amounts, same lines", () => {
    expect(plain.sif.total).toBe(wps.sif.total);
    expect(plain.sif.employees).toBe(wps.sif.employees);
    expect(plain.sif.recordCount).toBe(wps.sif.recordCount);
    expect(plain.sif.text).toBe(wps.sif.text);
    expect(plain.sif.fileName.replace(/\.txt$/, "")).toBe(
      wps.sif.fileName.replace(/\.SIF$/, ""));
    for (const p of ["2026-09", "2026-10"] as const) {
      const a = buildStatement(wps, p);
      const b = buildStatement(plain, p);
      expect(b.lines.map((l) => [l.date, l.amount, l.direction, l.memo]))
        .toEqual(a.lines.map((l) => [l.date, l.amount, l.direction,
          l.memo]));
      expect(b.closing).toBe(a.closing);
      expect(expectedItems(plain, p).map((x) => [x.employeeId, x.amount]))
        .toEqual(expectedItems(wps, p).map((x) => [x.employeeId,
          x.amount]));
    }
  });
});
