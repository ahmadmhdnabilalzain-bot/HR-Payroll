import { describe, expect, it } from "vitest";
import {
  computeDews,
  computeDifcGratuity,
  DEWS_PACKS,
  fils,
  type DewsInput,
} from "../src";

/**
 * Worked examples, each checked by hand against the DIFC Employment
 * Law text (Art 66(7), 66(8), 66(1)-(3)). AED 10,000.00 is 1000000.
 */
const base = (over: Partial<DewsInput> = {}): DewsInput => ({ year: 2026,
  month: 10, worker: "expat", joiningDate: "2023-03-01",
  leavingDate: null, monthlyBasic: fils(1000000n),
  monthlyWage: fils(1500000n), ...over });

describe("computeDews", () => {
  it("pays 5.83% of basic in the first five years (66(7)(a))", () => {
    const r = computeDews(base()).value;
    expect(r.status).toBe("computed");
    expect(r.amount).toBe(58300n);
    expect(r.rateBps).toBe(583n);
    expect(r.dueBy).toBe("2026-11-21");
  });
  it("pays 8.33% after five years (66(7)(b))", () => {
    const r = computeDews(base({ joiningDate: "2021-03-01" })).value;
    expect(r.amount).toBe(83300n);
    expect(r.rateBps).toBe(833n);
  });
  it("counts service before 1 Feb 2020 in the five years", () => {
    const r = computeDews(base({ joiningDate: "2018-06-01" })).value;
    expect(r.rateBps).toBe(833n);
  });
  it("lifts basic to half the wage (66(8)(b))", () => {
    const r = computeDews(base({ monthlyBasic: fils(400000n) })).value;
    expect(r.base).toBe(750000n);
    expect(r.amount).toBe(43725n);
  });
  it("splits the month that crosses the five-year day (66(8)(c))", () => {
    // 10 days at 5.83%, 21 at 8.33%: 1,000,000 x 23323 / 310,000
    const r = computeDews(base({ joiningDate: "2021-10-10" })).value;
    expect(r.amount).toBe(75235n);
    expect(r.rateBps).toBeNull();
  });
  it("pays a joining month on the daily rate (66(8)(c))", () => {
    // 12,000,000 x 16 / 365 = 526,027; x 5.83%
    const r = computeDews(base({ joiningDate: "2026-10-16" })).value;
    expect(r.base).toBe(526027n);
    expect(r.amount).toBe(30667n);
  });
  it("pays a leaving month for the days served", () => {
    const r = computeDews(base({ leavingDate: "2026-10-16" })).value;
    expect(r.base).toBe(526027n);
  });
  it("owes nothing before the start or after leaving", () => {
    expect(computeDews(base({ joiningDate: "2026-11-02" })).value.status)
      .toBe("none-due");
    expect(computeDews(base({ leavingDate: "2026-09-30" })).value.status)
      .toBe("none-due");
  });
  it("owes nothing before the 1 Feb 2020 commencement", () => {
    const r = computeDews(base({ year: 2020, month: 1,
      joiningDate: "2018-01-01" }), DEWS_PACKS[0]).value;
    expect(r.status).toBe("none-due");
  });
  it("starts a month later in a February commencement month", () => {
    const r = computeDews(base({ year: 2020, month: 2,
      joiningDate: "2018-01-01" }), DEWS_PACKS[0]).value;
    expect(r.status).toBe("computed");
    expect(r.rateBps).toBe(583n);
  });
  it("does not compute for nationals, with the reason", () => {
    const r = computeDews(base({ worker: "uae-national" }));
    expect(r.value.status).toBe("not-computed");
    expect(r.value.reason).toMatch(/Not computed/);
    expect(r.trace.map((l) => l.id)).toEqual(["dews.not-computed"]);
  });
  it("traces each value with its source and status", () => {
    const t = computeDews(base()).trace;
    const rule = t.find((l) => l.id === "employer.dews")?.rules.find(
      (x) => x.key === "dewsFirstTierBps");
    expect(rule).toMatchObject({ value: "583", status: "official" });
  });
  it("keeps the unconfirmed values out of use", () => {
    const p = DEWS_PACKS[0]!.params;
    for (const k of ["dewsNationalTopUp", "dewsContributionCap"]) {
      expect(p[k]).toEqual({ value: null, source: null,
        status: "unsourced" });
    }
  });
});

describe("computeDifcGratuity", () => {
  const g = (joining: string, end = "2026-10-31", basic = 1000000n,
    wage = 1500000n) => computeDifcGratuity({ joiningDate: joining,
    terminationDate: end, monthlyBasic: fils(basic),
    monthlyWage: fils(wage) }).value;
  it("pays 21 days a year for service before 2020 (66(2)(a))", () => {
    // 730 days: 12,000,000 x 21 x 730 / 365^2 = 1,380,821.9
    const r = g("2018-02-01");
    expect(r.amount).toBe(1380822n);
    expect(r.priorServiceDays).toBe(730);
  });
  it("pays 30 days a year after the first five (66(2)(b))", () => {
    // 2,922 days: 1,825 at 21 and 1,097 at 30 days a year
    expect(g("2012-02-01").amount).toBe(6416363n);
  });
  it("caps at twice the annual wage (66(2))", () => {
    const r = g("1980-01-01", "2026-10-31", 1000000n, 1000000n);
    expect(r.capped).toBe(true);
    expect(r.amount).toBe(24000000n);
  });
  it("pays nothing for a joiner after the start date", () => {
    expect(g("2020-02-01").amount).toBe(0n);
  });
  it("needs a year of continuous employment (66(1))", () => {
    expect(g("2019-12-01", "2020-06-30").amount).toBe(0n);
    expect(g("2019-12-01", "2020-12-01").amount).toBeGreaterThan(0n);
  });
  it("is paid on the termination-date wage (66(3)(c))", () => {
    expect(g("2018-02-01", "2026-10-31", 2000000n, 3000000n).amount)
      .toBe(2761644n);
  });
});
