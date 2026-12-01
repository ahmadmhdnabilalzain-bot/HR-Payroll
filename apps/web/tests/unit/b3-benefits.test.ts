import { describe, expect, it } from "vitest";
import {
  companyReport,
  costInYear,
  decide,
  isEligible,
  PAY_RUN_LINK,
  personTotal,
  requestBenefit,
  type CatalogueItem,
} from "../../src/benefits/model";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const CLUB: CatalogueItem = {
  code: "club", name: "Club membership", frequency: "yearly",
  costFils: 360000, minGrade: 5, maxGrade: 12,
};
const PHONE: CatalogueItem = {
  code: "phone", name: "Phone allowance", frequency: "monthly",
  costFils: 15000, minGrade: 1, maxGrade: 12,
};
const FEES: CatalogueItem = {
  code: "fees", name: "School fees support", frequency: "once",
  costFils: 1200000, minGrade: 6, maxGrade: 12,
};
const CAT = [CLUB, PHONE, FEES];

function req(item: CatalogueItem, over: Partial<{
  employeeId: string; grade: number; start: string; end: string | null;
}> = {}) {
  return requestBenefit(item, {
    id: `b-${item.code}-${over.employeeId ?? "e1"}`,
    employeeId: over.employeeId ?? "e1",
    grade: over.grade ?? 7,
    start: over.start ?? "2026-01-01",
    end: over.end ?? null,
    on: "2026-01-02",
  });
}

describe("benefits: eligibility and requests", () => {
  it("is eligible inside the grade band, inclusive", () => {
    expect(isEligible(CLUB, 5)).toBe(true);
    expect(isEligible(CLUB, 12)).toBe(true);
    expect(isEligible(CLUB, 4)).toBe(false);
  });

  it("refuses a request outside the grade band", () => {
    expect(() => req(CLUB, { grade: 3 })).toThrow("not eligible");
  });

  it("refuses an end date before the start date", () => {
    expect(() => req(PHONE, { start: "2026-06-01", end: "2026-05-01" }))
      .toThrow("end is before start");
  });

  it("only requests can be signed off or declined", () => {
    const b = req(PHONE);
    const ok = decide(b, "signed-off", "hr-1", "2026-01-03");
    expect(ok.status).toBe("signed-off");
    expect(ok.decidedBy).toBe("hr-1");
    expect(() => decide(ok, "declined", "hr-1", "2026-01-04"))
      .toThrow("not awaiting a decision");
  });
});

describe("benefits: cost lines", () => {
  it("a request costs nothing until signed off", () => {
    expect(costInYear(req(CLUB), CLUB, 2026)).toBe(0);
  });

  it("yearly items count once in an active year", () => {
    const b = decide(req(CLUB), "signed-off", "hr", "2026-01-03");
    expect(costInYear(b, CLUB, 2026)).toBe(360000);
    expect(costInYear(b, CLUB, 2027)).toBe(360000);
  });

  it("monthly items count each month the span touches", () => {
    const b = decide(
      req(PHONE, { start: "2026-03-15", end: "2026-06-10" }),
      "signed-off", "hr", "2026-03-01",
    );
    // March, April, May, June: four months at 150.00 AED each.
    expect(costInYear(b, PHONE, 2026)).toBe(4 * 15000);
  });

  it("one-off items count only in the year they start", () => {
    const b = decide(
      req(FEES, { start: "2026-09-01" }), "signed-off", "hr", "2026-08-01",
    );
    expect(costInYear(b, FEES, 2026)).toBe(1200000);
    expect(costInYear(b, FEES, 2027)).toBe(0);
  });

  it("a per-person total sums that person's signed-off benefits", () => {
    const a = decide(req(CLUB), "signed-off", "hr", "2026-01-03");
    const p = decide(req(PHONE, { employeeId: "e1" }), "signed-off", "hr", "x");
    const other = decide(req(PHONE, { employeeId: "e2" }),
      "signed-off", "hr", "x");
    expect(personTotal([a, p, other], CAT, "e1", 2026))
      .toBe(360000 + 12 * 15000);
  });

  it("the company report totals by benefit and counts people", () => {
    const a = decide(req(CLUB), "signed-off", "hr", "x");
    const b = decide(req(CLUB, { employeeId: "e2" }), "signed-off", "hr", "x");
    const rep = companyReport([a, b], CAT, 2026);
    const club = rep.rows.find((r) => r.code === "club");
    expect(club?.people).toBe(2);
    expect(club?.costFils).toBe(720000);
    expect(rep.totalFils).toBe(720000);
  });
});

describe("benefits: pay run isolation", () => {
  it("is declared as not linked to the pay run", () => {
    expect(PAY_RUN_LINK).toBe("none");
  });

  it("the benefits model imports no pay code", () => {
    const src = readFileSync(
      join(__dirname, "../../src/benefits/model.ts"), "utf8",
    );
    expect(src).not.toMatch(/from\s+["'][^"']*pay/);
    expect(src).not.toMatch(/payElements|addOf|payrun|pay-run/i);
  });
});
