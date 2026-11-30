import { describe, expect, it } from "vitest";
import { computeGccContribution, type GccInput } from "../src/gcc-pension";
import { GCC_PACKS, GCC_PARAMS } from "../src/rules/gcc-pack";
import { gccShare } from "../src/emiratisation/rules-calc";
import { fils } from "../src/money";

/** AED 10,000.00 is 1000000 fils. */
const base = (over: Partial<GccInput> = {}): GccInput => ({ year: 2026,
  month: 10, country: "OM", monthlyBasic: fils(1000000n),
  monthlyWage: fils(1000000n), ...over });

describe("computeGccContribution", () => {
  it("Oman: total wage, 11% / 7.5%, both under the cap", () => {
    // 1,000,000 x 1100 / 10000 = 110,000; x 750 / 10000 = 75,000
    const r = computeGccContribution(base()).value;
    expect(r.status).toBe("computed");
    expect(r.salary).toBe(1000000n);
    expect(r.employer).toBe(110000n);
    expect(r.employee).toBe(75000n);
    expect(r.employeeExtraBps).toBe(0);
    expect(r.dueBy).toBe("2026-11-15");
  });
  it("rolls the due date into January from December", () => {
    expect(computeGccContribution(base({ month: 12 })).value.dueBy)
      .toBe("2027-01-15");
  });
  const bh = (year: number) => computeGccContribution(base({
    year, country: "BH", monthlyBasic: fils(1000000n),
    monthlyWage: fils(1500000n), fixedAllowance: fils(200000n) })).value;
  it("Bahrain 2026: 15% / 7% on basic + fixed allowance", () => {
    // salary 1,000,000 + 200,000 = 1,200,000; 15% = 180,000;
    // 7% = 84,000
    const r = bh(2026);
    expect(r.salary).toBe(1200000n);
    expect(r.employer).toBe(180000n);
    expect(r.employee).toBe(84000n);
    expect(r.employeeExtraBps).toBe(0);
  });
  it("Bahrain 2027: employer over the cap, employee bears 1 point", () => {
    // home 16%, cap 15% -> employer 180,000; employee 7% + 1% = 8%
    // of 1,200,000 = 96,000
    const r = bh(2027);
    expect(r.homeEmployerBps).toBe(1600);
    expect(r.employerBps).toBe(1500);
    expect(r.employeeExtraBps).toBe(100);
    expect(r.employer).toBe(180000n);
    expect(r.employee).toBe(96000n);
  });
  it("Bahrain 2028: employee bears 2 points", () => {
    // 17% -> extra 2; employee 9% of 1,200,000 = 108,000
    const r = bh(2028);
    expect(r.employeeExtraBps).toBe(200);
    expect(r.employee).toBe(108000n);
  });
  it("Bahrain without a fixed allowance is not computed", () => {
    const r = computeGccContribution(base({ country: "BH" })).value;
    expect(r.status).toBe("not-computed");
    expect(r.reason).toContain("fixed allowance");
    expect(r.employer).toBe(0n);
  });
  it("Saudi Arabia is not computed: base needs a split", () => {
    const r = computeGccContribution(base({ country: "SA" })).value;
    expect(r.status).toBe("not-computed");
    expect(r.reason).toContain("housing");
  });
  it("Kuwait and Qatar are not computed: KD and QR ceilings", () => {
    const k = computeGccContribution(base({ country: "KW" })).value;
    const q = computeGccContribution(base({ country: "QA" })).value;
    expect(k.status).toBe("not-computed");
    expect(k.reason).toContain("KD");
    expect(q.status).toBe("not-computed");
    expect(q.reason).toContain("QR");
  });
  it("country null and unknown countries are not computed", () => {
    const n = computeGccContribution(base({ country: null })).value;
    expect(n.reason).toBe("home country not recorded. Not computed.");
    const u = computeGccContribution(base({ country: "XX" })).value;
    expect(u.status).toBe("not-computed");
  });
  it("is not computed before the row's effective date", () => {
    const r = computeGccContribution(base({ year: 2023, month: 12 }))
      .value;
    expect(r.status).toBe("not-computed");
    expect(r.reason).toContain("starts after");
    const b = computeGccContribution(base({ country: "BH", year: 2025,
      month: 12, fixedAllowance: fils(0n) })).value;
    expect(b.status).toBe("not-computed");
  });
  it("matches gccShare for the employer share", () => {
    for (const [cc, y] of [["OM", 2026], ["BH", 2026]] as const) {
      const r = computeGccContribution(base({ country: cc, year: y,
        fixedAllowance: fils(0n) })).value;
      const s = gccShare(cc, `${y}-10-01`);
      expect(r.employerBps).toBe(s.employerBps);
      expect(r.homeEmployerBps).toBe(s.homeEmployerBps);
    }
    const s = gccShare("BH", "2028-03-01");
    const r = computeGccContribution(base({ country: "BH", year: 2028,
      month: 3, fixedAllowance: fils(0n) })).value;
    expect(r.employerBps).toBe(s.employerBps);
    expect(r.employeeExtraBps).toBe(s.employeeExtraBps);
  });
  it("writes trace lines for a computed result", () => {
    expect(computeGccContribution(base()).trace.map((l) => l.id))
      .toEqual(["gcc.base", "gcc.shares", "employer.gcc"]);
  });
});

describe("GCC_PACKS integrity", () => {
  it("every param has status, and sourced ones a source and tier", () => {
    expect(GCC_PACKS.length).toBeGreaterThan(0);
    for (const [key, p] of Object.entries(GCC_PARAMS)) {
      if (p.status === "unsourced") {
        expect(p.value, key).toBeNull();
        continue;
      }
      expect(p.value, key).not.toBeNull();
      expect(p.source, key).not.toBeNull();
      if (p.status !== "convention") {
        expect(p.source!.note, key).toMatch(/tier [12]/);
      }
    }
  });
  it("holds the late penalty and the Qatar start as unsourced", () => {
    expect(GCC_PARAMS["latePenaltyBpsPerDay"]!.status).toBe("unsourced");
    expect(GCC_PARAMS["QA.from"]!.value).toBeNull();
  });
});
