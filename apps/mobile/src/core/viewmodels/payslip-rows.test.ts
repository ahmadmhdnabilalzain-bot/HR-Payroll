import { describe, expect, it } from "vitest";
import type { PayslipDetail } from "../views";
import { payslipRows, periodOf, periodText } from "./payslip-rows";

const slip = (): PayslipDetail => ({
  id: "ps-2", month: "2026-10", netFils: "93373094", status: "paid",
  employer: { en: "Demo Co", ar: "شركة تجريبية" },
  lines: [
    { id: "basic", label: { en: "Basic", ar: "الأساسي" },
      kind: "earning", fils: "100000000" },
    { id: "tax", label: { en: "Levy", ar: "رسم" },
      kind: "deduction", fils: "6626906" },
    { id: "loan", label: { en: "Loan", ar: "قرض" },
      kind: "deduction", fils: "0" },
    { id: "net", label: { en: "Net pay", ar: "صافي الراتب" },
      kind: "total", fils: "93373094" },
  ],
  explain: [
    { lineId: "tax", title: { en: "Levy", ar: "رسم" },
      text: { en: "6.6% of basic", ar: "6.6% من الأساسي" },
      source: "Levy table 2026" },
    { lineId: "basic", title: { en: "Basic", ar: "الأساسي" },
      text: { en: "Contract", ar: "العقد" }, source: null },
  ],
});

const monthName = (n: number) => `M${n}`;

describe("payslipRows groups", () => {
  it("splits earnings, deductions and totals in order", () => {
    const r = payslipRows(slip(), "en", false);
    expect(r.earnings.map((x) => x.id)).toEqual(["basic"]);
    expect(r.deductions.map((x) => x.id)).toEqual(["tax", "loan"]);
    expect(r.totals.map((x) => x.id)).toEqual(["net"]);
    expect(r.employer).toBe("Demo Co");
  });

  it("gives deductions a negative signed figure, zero plain", () => {
    const r = payslipRows(slip(), "en", false);
    expect(r.earnings[0]?.signedFils).toBe("100000000");
    expect(r.deductions[0]?.signedFils).toBe("-6626906");
    expect(r.deductions[1]?.signedFils).toBe("0");
  });
});

describe("payslipRows steps", () => {
  it("numbers the steps from 1 and keeps the source", () => {
    const r = payslipRows(slip(), "en", false);
    expect(r.steps.map((s) => s.n)).toEqual([1, 2]);
    expect(r.steps[0]?.text).toBe("6.6% of basic");
    expect(r.steps[0]?.source).toBe("Levy table 2026");
    expect(r.steps[1]?.source).toBeNull();
  });

  it("drops the explanation and source when hidden", () => {
    const r = payslipRows(slip(), "ar", true);
    expect(r.steps.every((s) => s.text === null && s.source === null))
      .toBe(true);
    expect(r.steps[0]?.title).toBe("رسم");
    expect(r.net).toContain("••••");
    expect(r.deductions.every((x) => x.masked)).toBe(true);
  });
});

describe("periodOf and periodText", () => {
  it("reads a YYYY-MM month", () => {
    expect(periodOf("2026-10")).toEqual({ year: "2026", month: 10 });
    expect(periodOf("2026-01")).toEqual({ year: "2026", month: 1 });
  });

  it("rejects anything that is not a month", () => {
    expect(periodOf("2026-13")).toBeNull();
    expect(periodOf("Oct 2026")).toBeNull();
    expect(periodOf("2026-1")).toBeNull();
  });

  it("names the month and year, or falls back to the raw text", () => {
    expect(periodText("2026-10", monthName)).toBe("M10 2026");
    expect(periodText("Oct 2026", monthName)).toBe("Oct 2026");
  });
});
