import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { fils } from "../src/money";
import { leaveDaysShown, unusedLeaveAtExit } from "../src/leave-accrual";
import { GRATUITY_PACKS } from "../src/rules/gratuity-pack";
import { calculateSettlement } from "../src/settlement";

const gratuity = (basic = 2850000n) => ({
  joiningDate: "2019-03-10", lastWorkingDate: "2026-10-15",
  unpaidLeaveDays: 0, lastBasicMonthly: fils(basic),
  workerClass: "expat-full-time" as const });
const code = (c: string) => expect.objectContaining({ code: c });

describe("unused leave at exit (one rule, exact share of a day)", () => {
  const u = unusedLeaveAtExit({ joiningDate: "2019-03-10",
    lastWorkingDate: "2026-10-15", annualDays: 30, takenHalves: 10 });

  it("accrues nine full months and 15 of 31 days, less 5 taken", () => {
    expect(u.fullMonths).toBe(9);
    expect(u.num).toBe(30n * (9n * 31n + 15n) - 10n * 6n * 31n);
    expect(u.den).toBe(12n * 31n);
    expect(leaveDaysShown(u)).toBe(18.71);
  });

  it("pays the exact share, rounded once in fils (not 19 days)", () => {
    const r = calculateSettlement({ gratuity: gratuity(),
      unusedLeaveDays: u }, GRATUITY_PACKS);
    expect(r.value.leavePay).toBe(1777419n);
    const whole = calculateSettlement({ gratuity: gratuity(),
      unusedLeaveDays: 19 }, GRATUITY_PACKS);
    expect(whole.value.leavePay).toBe(1805000n);
  });

  it("a whole number and the same share give the same pay", () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 400 }),
      fc.bigInt({ min: 1n, max: 9_000_000n }), (d, basic) => {
        const a = calculateSettlement({ gratuity: gratuity(basic),
          unusedLeaveDays: d }, GRATUITY_PACKS).value.leavePay;
        const b = calculateSettlement({ gratuity: gratuity(basic),
          unusedLeaveDays: { num: BigInt(d) * 7n, den: 7n } },
        GRATUITY_PACKS).value.leavePay;
        expect(b).toBe(a);
      }), { numRuns: 100, seed: 20261129 });
  });

  it("never goes below nothing; refuses a bad share", () => {
    const none = unusedLeaveAtExit({ joiningDate: "2019-03-10",
      lastWorkingDate: "2026-01-05", annualDays: 30, takenHalves: 60 });
    expect(none.num).toBe(0n);
    expect(() => calculateSettlement({ gratuity: gratuity(),
      unusedLeaveDays: { num: 1n, den: 0n } }, GRATUITY_PACKS))
      .toThrow(code("INVALID_LEAVE_DAYS"));
    expect(() => calculateSettlement({ gratuity: gratuity(),
      unusedLeaveDays: { num: -1n, den: 3n } }, GRATUITY_PACKS))
      .toThrow(code("INVALID_LEAVE_DAYS"));
  });

  it("service of six months or less is refused (not covered)", () => {
    expect(() => unusedLeaveAtExit({ joiningDate: "2026-04-15",
      lastWorkingDate: "2026-10-15", annualDays: 30, takenHalves: 0 }))
      .toThrow(code("LEAVE_ACCRUAL_NOT_COVERED"));
    expect(() => unusedLeaveAtExit({ joiningDate: "2026-10-20",
      lastWorkingDate: "2026-12-15", annualDays: 30, takenHalves: 0 }))
      .toThrow(code("LEAVE_ACCRUAL_NOT_COVERED"));
  });

  it("six to twelve months: two days a month (Art 29(1)(b))", () => {
    const f = unusedLeaveAtExit({ joiningDate: "2026-01-10",
      lastWorkingDate: "2026-10-15", annualDays: 30, takenHalves: 2 });
    expect(f.firstYear).toBe(true);
    expect(f.annualDays).toBe(24);
    expect(f.fullMonths).toBe(8);
    expect(f.num).toBe(24n * (8n * 31n + 15n) - 2n * 6n * 31n);
    expect(f.den).toBe(12n * 31n);
    const across = unusedLeaveAtExit({ joiningDate: "2025-06-10",
      lastWorkingDate: "2026-03-20", annualDays: 30, takenHalves: 0 });
    expect(across.fullMonths).toBe(8);
    expect(unusedLeaveAtExit({ joiningDate: "2025-10-15",
      lastWorkingDate: "2026-10-15", annualDays: 30, takenHalves: 0 })
      .firstYear).toBe(false);
  });

  it("a full year of service still uses the annual days", () => {
    const ok = unusedLeaveAtExit({ joiningDate: "2025-10-15",
      lastWorkingDate: "2026-10-15", annualDays: 30, takenHalves: 0 });
    expect(ok.fullMonths).toBe(9);
  });
});
