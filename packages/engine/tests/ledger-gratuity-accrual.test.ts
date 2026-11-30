import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  accountNet,
  accrualKeyOf,
  checkBalanced,
  fils,
  gratuityAccrualForRun,
  gratuityLiability,
  loanLimitOf,
  provisionTargets,
  type AccrualPerson,
} from "../src";

const person = (o: Partial<AccrualPerson> = {}): AccrualPerson => ({
  ref: "p1", department: "Ops", joiningDate: "2019-01-01",
  lastWorkingDate: null, basicMonthly: fils(10_000_00n),
  workerClass: "expat-full-time", unpaidLeaveDays: 0, leaveHalves: 0,
  ...o });

const crew = (n: number, dept = "Ops"): AccrualPerson[] =>
  Array.from({ length: n }, (_, i) => person({ ref: `p${i + 1}`,
    department: dept, joiningDate: `201${i % 9}-0${(i % 9) + 1}-15` }));

const run = (people: AccrualPerson[], posted: string[] = []) =>
  gratuityAccrualForRun({ runId: "2026-10", period: "2026-10", people,
    method: "statutory-entitlement", posted });

describe("the gratuity accrual of a signed-off run", () => {
  it("is the entitlement at month end less the month before's", () => {
    const p = person();
    const a = run([p]);
    const end = provisionTargets([p], "2026-10-31",
      "statutory-entitlement").people[0]!.gratuity;
    const start = provisionTargets([p], "2026-09-30",
      "statutory-entitlement").people[0]!.gratuity;
    expect(a.asOf).toBe("2026-10-31");
    expect(a.openingAsOf).toBe("2026-09-30");
    expect(a.people[0]!.movement).toBe(end - start);
    expect(a.up).toBe(end - start);
    expect(a.up > 0n).toBe(true);
  });

  it("posts a balanced journal: 5210 debit, 2210 credit", () => {
    const a = run(crew(4));
    expect(a.skipped).toBeNull();
    const j = a.journal!;
    expect(checkBalanced(j.lines)).toBe(j.total);
    expect(accountNet(j.lines, "5210")).toBe(a.up);
    expect(accountNet(j.lines, "2210")).toBe(-a.up);
    expect(j.lines.some((l) => l.departmentId === "Ops")).toBe(true);
  });

  it("rolls a department under three people into the company", () => {
    const a = run(crew(2, "Tiny"));
    expect(a.journal!.lines.every((l) => l.departmentId === null))
      .toBe(true);
  });

  it("is idempotent per run: a posted key gives no journal", () => {
    const a = run(crew(3), [accrualKeyOf("2026-10")]);
    expect(a.key).toBe("gratuity-accrual:2026-10");
    expect(a.skipped).toBe("already-posted");
    expect(a.journal).toBeNull();
    expect(run(crew(3), ["gratuity-accrual:2026-09"]).journal)
      .not.toBeNull();
  });

  it("releases (2210 debit) when the opening was higher", () => {
    const p = person();
    const a = gratuityAccrualForRun({ runId: "r", period: "2026-10",
      people: [p], method: "statutory-entitlement", posted: [],
      opening: new Map([["p1", 999_999_00n]]) });
    expect(a.down > 0n).toBe(true);
    expect(accountNet(a.journal!.lines, "2210")).toBe(a.down);
    expect(a.openingAsOf).toBeNull();
  });

  it("flags a UAE national and posts nothing for them", () => {
    const a = run([person({ workerClass: "uae-national" })]);
    expect(a.flags[0]!.code).toBe("GRATUITY_NOT_APPLICABLE");
    expect(a.skipped).toBe("no-movement");
  });

  it("explains each person and the total, with the pack's rules", () => {
    const a = run(crew(3));
    const total = a.trace.find((t) => t.id === "accrual.total")!;
    expect(total.result).toBe(String(a.journal!.total));
    expect(total.rules.some((r) => r.key === "dailyWageDivisor"))
      .toBe(true);
    expect(a.trace.filter((t) => t.id.startsWith("accrual.p")))
      .toHaveLength(3);
  });

  it("refuses a month that is not YYYY-MM", () => {
    expect(() => gratuityAccrualForRun({ runId: "x", period: "2026-1",
      people: [], method: "statutory-entitlement", posted: [] }))
      .toThrow(/YYYY-MM/);
  });

  it("always balances, and debits equal the charge (property)", () => {
    fc.assert(fc.property(fc.array(fc.record({
      year: fc.integer({ min: 2000, max: 2026 }),
      basic: fc.integer({ min: 1_000_00, max: 90_000_00 }),
      dept: fc.constantFrom("A", "B", null) }), { minLength: 1,
      maxLength: 8 }), (xs) => {
      const people = xs.map((x, i) => person({ ref: `r${i}`,
        department: x.dept, joiningDate: `${x.year}-03-10`,
        basicMonthly: fils(BigInt(x.basic)) }));
      const a = run(people);
      if (a.journal === null) return a.up === 0n && a.down === 0n;
      checkBalanced(a.journal.lines);
      return accountNet(a.journal.lines, "5210") === a.up - a.down;
    }), { numRuns: 40 });
  });
});

describe("the gratuity liability report", () => {
  it("one date: the entitlement on the day, change from the day before",
    () => {
      const r = gratuityLiability([person()], "2026-10-31", "2026-10-31",
        "statutory-entitlement");
      const on = provisionTargets([person()], "2026-10-31",
        "statutory-entitlement").people[0]!.gratuity;
      expect(r.closing).toBe(on);
      expect(r.openingAsOf).toBe("2026-10-30");
      expect(r.change).toBe(r.closing - r.opening);
    });

  it("a range sums per person, and totals equal the rows", () => {
    const r = gratuityLiability(crew(5), "2026-01-01", "2026-10-31",
      "statutory-entitlement");
    expect(r.rows).toHaveLength(5);
    expect(r.closing).toBe(r.rows.reduce((n, x) => n + x.closing, 0n));
    expect(r.trace.at(-1)!.result).toBe(String(r.closing));
  });

  it("leaves out people who had left before and hold nothing", () => {
    const r = gratuityLiability([person({ lastWorkingDate: "2025-01-01" })],
      "2026-10-01", "2026-10-31", "statutory-entitlement");
    expect(r.rows).toHaveLength(0);
  });

  it("refuses a range that ends before it starts", () => {
    expect(() => gratuityLiability([], "2026-10-31", "2026-10-01",
      "statutory-entitlement")).toThrow(/ends before/);
  });
});

describe("the loan limit from accrued gratuity", () => {
  it("takes the share, rounded down", () => {
    const l = loanLimitOf(10_001n, { pctOfGratuity: 50, maxAmount: 0n });
    expect(l.limit).toBe(5_000n);
    expect(l.basis).toBe("gratuity");
  });

  it("the smaller of the share and the fixed most", () => {
    expect(loanLimitOf(100_000_00n, { pctOfGratuity: 50,
      maxAmount: 20_000_00n }).limit).toBe(20_000_00n);
    expect(loanLimitOf(10_000_00n, { pctOfGratuity: 50,
      maxAmount: 20_000_00n }).basis).toBe("both");
  });

  it("is not computed with no gratuity and no fixed most", () => {
    const l = loanLimitOf(null, { pctOfGratuity: 50, maxAmount: 0n });
    expect(l.limit).toBeNull();
    expect(l.reason).toMatch(/no accrued gratuity/);
    expect(loanLimitOf(0n, { pctOfGratuity: 0, maxAmount: 0n }).reason)
      .toMatch(/no loan limit/);
  });

  it("falls back to the fixed most when no gratuity is accrued", () => {
    expect(loanLimitOf(null, { pctOfGratuity: 50, maxAmount: 5_00n }))
      .toMatchObject({ limit: 5_00n, basis: "fixed" });
  });

  it("refuses a share above 100", () => {
    expect(() => loanLimitOf(1n, { pctOfGratuity: 101, maxAmount: 0n }))
      .toThrow();
  });
});
