import { describe, expect, it } from "vitest";
import { fils, type Fils } from "../src/money";
import { STAFFLOAN_PACKS } from "../src/rules/staffloans-pack";
import {
  addMonths,
  buildSchedule,
  capInstalments,
  earlySettlement,
  instalmentDue,
  instalmentFor,
  loanShareBpsOn,
  loanShareRoom,
  maxInstalmentsOn,
  projectedSchedule,
} from "../src/staffloans";

const F = (aed: number): Fils => fils(BigInt(aed) * 100n);
const ON = "2026-12-01";
const MAX = maxInstalmentsOn(ON);
const NOV = { year: 2026, month: 11 };
const amounts = (rows: { amount: Fils }[]) => rows.map((r) => Number(r.amount));

describe("instalmentFor", () => {
  it("rounds up to the fils so the loan clears in the agreed months", () => {
    expect(instalmentFor(F(10000), 3, MAX)).toBe(333334n);
    const rows = projectedSchedule(F(10000), instalmentFor(F(10000), 3, MAX),
      NOV, 120);
    expect(amounts(rows)).toEqual([333334, 333334, 333332]);
    expect(rows[2]!.balanceAfter).toBe(0n);
  });

  it("refuses zero amounts and too many instalments", () => {
    expect(() => instalmentFor(F(0), 3, MAX)).toThrow(/more than zero/);
    expect(() => instalmentFor(F(100), 61, MAX)).toThrow(/within the limit/);
    expect(() => instalmentFor(F(100), 0, MAX)).toThrow(/within the limit/);
  });
});

describe("buildSchedule remainder", () => {
  it("puts the explicit remainder in the last row", () => {
    const rows = buildSchedule(F(10000), 3, NOV, MAX);
    expect(amounts(rows)).toEqual([333334, 333334, 333332]);
  });
  it("adds up to the amount, with fewer rows when it clears early", () => {
    const rows = buildSchedule(fils(5n), 4, NOV, MAX);
    expect(amounts(rows)).toEqual([2, 2, 1]);
    const total = rows.reduce((s, r) => s + r.amount, 0n);
    expect(total).toBe(5n);
  });
  it("lets the last row take the rest under a nearest rounding", () => {
    const rows = buildSchedule(fils(100n), 3, NOV, MAX, "DOWN");
    expect(amounts(rows)).toEqual([33, 33, 34]);
  });
});

describe("projectedSchedule", () => {
  it("runs over the year end", () => {
    const rows = projectedSchedule(F(1000), F(400), NOV, 120);
    expect(rows.map((r) => `${r.year}-${r.month}:${r.amount}`)).toEqual(
      ["2026-11:40000", "2026-12:40000", "2027-1:20000"]);
  });
  it("is empty when nothing is owed", () => {
    expect(projectedSchedule(F(0), F(400), { year: 2026, month: 1 }, 120))
      .toEqual([]);
  });
  it("refuses a schedule longer than the row limit", () => {
    expect(() => projectedSchedule(fils(1000n), fils(1n), NOV, 10))
      .toThrow(/past the allowed/);
  });
});

describe("instalmentDue", () => {
  const loan = { outstanding: F(500), instalment: F(400),
    start: { year: 2026, month: 11 } };
  it("is nothing before the first month", () => {
    expect(instalmentDue(loan, { year: 2026, month: 10 })).toBe(0n);
  });
  it("is the instalment, or the balance when smaller", () => {
    expect(instalmentDue(loan, NOV)).toBe(40000n);
    expect(instalmentDue({ ...loan, outstanding: F(150) },
      { year: 2027, month: 2 })).toBe(15000n);
  });
});

describe("capInstalments", () => {
  it("withholds oldest first and never more than the pay allows", () => {
    const capped = capInstalments([{ amount: F(300) }, { amount: F(300) }],
      F(450));
    expect(amounts(capped)).toEqual([30000, 15000]);
    expect(capInstalments([{ amount: F(300) }], F(0))[0]!.amount).toBe(0n);
    expect(capInstalments([{ amount: F(300) }], fils(-5n))[0]!.amount)
      .toBe(0n);
  });
});

describe("addMonths", () => {
  it("moves across years", () => {
    expect(addMonths({ year: 2026, month: 12 }, 1))
      .toEqual({ year: 2027, month: 1 });
    expect(addMonths({ year: 2026, month: 1 }, -1))
      .toEqual({ year: 2025, month: 12 });
  });
});

describe("early settlement", () => {
  it("keeps the instalment and shortens the schedule", () => {
    const r = earlySettlement(F(1000), F(500), F(400), NOV, 120);
    expect(r.balanceAfter).toBe(F(500));
    expect(amounts(r.schedule)).toEqual([40000, 10000]);
    expect(r.instalmentsSaved).toBe(1);
    expect(r.cleared).toBe(false);
  });
  it("clears the loan when the whole balance is paid", () => {
    const r = earlySettlement(F(1000), F(1000), F(400), NOV, 120);
    expect(r.cleared).toBe(true);
    expect(r.schedule).toEqual([]);
    expect(r.instalmentsSaved).toBe(3);
  });
  it("refuses a repayment above the balance or at zero", () => {
    expect(() => earlySettlement(F(100), F(101), F(50), NOV, 120))
      .toThrow(/more than the balance/);
    expect(() => earlySettlement(F(100), F(0), F(50), NOV, 120))
      .toThrow(/more than zero/);
  });
});

describe("rule pack", () => {
  it("holds the instalment limit as an engine convention", () => {
    const p = STAFFLOAN_PACKS[0]!.params["maxInstalments"]!;
    expect(p.status).toBe("convention");
    expect(MAX).toBe(60);
  });
  it("has no value for the wage share and refuses to run without one", () => {
    const p = STAFFLOAN_PACKS[0]!.params["loanDeductionShareBps"]!;
    expect(p.status).toBe("unsourced");
    expect(p.value).toBeNull();
    expect(() => loanShareBpsOn(ON)).toThrow(/unsourced/);
    expect(loanShareBpsOn(ON, { loanDeductionShareBps: 2000 })).toBe(2000n);
    expect(() => loanShareBpsOn(ON, { loanDeductionShareBps: 0 }))
      .toThrow(/basis points/);
  });
  it("computes the room under a company-supplied share", () => {
    expect(loanShareRoom(F(6000), 2000n, F(200))).toBe(F(1000));
    expect(loanShareRoom(F(6000), 2000n, F(2000))).toBe(0n);
  });
});
