import { calculatePayslip, DEFAULT_PAYROLL_PACKS } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { buildDemoCompany } from "../src/index";
import { gccOutcome, type GccContext } from "../src/gcc-lines";
import { payslipInput } from "../src/pay-inputs";

/**
 * GCC nationals' pension beside the run (UAE-015): off by default,
 * only for GCC nationals, Not computed with a reason where the sources
 * do not settle it, and never a change to the payslip.
 */
const c = buildDemoCompany();
const base = c.employees[1]!;
const slip = (wc: typeof base.workerClass) => payslipInput(
  { ...base, workerClass: wc }, { year: 2026, month: 10 });
const on = { computePension: true, difcEmployer: false };
const ctx = (over: Partial<GccContext> = {}): GccContext => ({
  settings: on, emirate: "DU", homeCountry: "OM", ...over });

describe("gccOutcome", () => {
  it("is off for every person when the setting is off", () => {
    for (const wc of ["gcc-national", "uae-national",
      "expat-full-time"] as const) {
      expect(gccOutcome(slip(wc), ctx({ settings: { computePension: false,
        difcEmployer: false } })).status).toBe("off");
    }
  });

  it("is not applicable for anyone who is not a GCC national", () => {
    for (const wc of ["uae-national", "expat-full-time"] as const) {
      expect(gccOutcome(slip(wc), ctx()).status).toBe("not-applicable");
    }
  });

  it("is not computed with no home country, Abu Dhabi, Kuwait, Qatar",
    () => {
      for (const o of [ctx({ homeCountry: null }), ctx({ emirate: "AD" }),
        ctx({ homeCountry: "KW" }), ctx({ homeCountry: "QA" })]) {
        const r = gccOutcome(slip("gcc-national"), o);
        expect(r.status).toBe("not-computed");
        if (r.status === "not-computed") {
          expect(r.reason.en).toMatch(/^Not computed/);
          expect(r.reason.ar.length).toBeGreaterThan(0);
        }
      }
    });

  it("computes for Oman, with a trace and the capped employer share",
    () => {
      const r = gccOutcome(slip("gcc-national"), ctx());
      expect(r.status).toBe("computed");
      if (r.status === "computed") {
        expect(r.result.employer).toBeGreaterThan(0n);
        expect(r.result.employerBps).toBeLessThanOrEqual(1500);
        expect(r.trace.length).toBeGreaterThan(0);
      }
    });

  it("computes for Bahrain, capped at 15% for the employer", () => {
    const r = gccOutcome(slip("gcc-national"), ctx({ homeCountry: "BH" }));
    expect(r.status).toBe("computed");
    if (r.status === "computed") {
      expect(r.result.employerBps).toBeLessThanOrEqual(1500);
    }
  });

  it("never changes the payslip or its input", () => {
    const input = slip("expat-full-time");
    const before = calculatePayslip(input, DEFAULT_PAYROLL_PACKS).value;
    const gcc = slip("gcc-national");
    const copy = structuredClone(gcc);
    for (const h of ["OM", "BH", "KW", null]) {
      gccOutcome(gcc, ctx({ homeCountry: h }));
      gccOutcome(input, ctx({ homeCountry: h }));
    }
    expect(gcc).toEqual(copy);
    const after = calculatePayslip(input, DEFAULT_PAYROLL_PACKS).value;
    expect(after.net).toBe(before.net);
    expect(after.gross).toBe(before.gross);
  });
});
