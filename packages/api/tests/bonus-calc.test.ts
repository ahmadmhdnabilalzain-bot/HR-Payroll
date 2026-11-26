import { fils, formatAed } from "@payroll/engine";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { payCodeFor, proposeBonus } from "../src/talent/bonus-calc";

const base = { rating: 4, salaryVersion: 1 };

describe("proposeBonus (pure)", () => {
  it("bonus_calc_half_up", () => {
    expect(proposeBonus({ ...base, basicMonthly: fils(400000n), bps: 15000,
      rounding: "HALF_UP" }).amount).toBe(600000n);
    const odd = { ...base, basicMonthly: fils(333333n), bps: 5000 };
    expect(proposeBonus({ ...odd, rounding: "HALF_UP" }).amount)
      .toBe(166667n);
    expect(proposeBonus({ ...odd, rounding: "DOWN" }).amount).toBe(166666n);
  });
  it("bonus_calc_zero_bps", () => {
    const p = proposeBonus({ ...base, basicMonthly: fils(400000n), bps: 0,
      rounding: "HALF_UP" });
    expect(p.amount).toBe(0n);
    expect(p.trace.rules).toEqual([]);
    expect(p.trace.id).toBe("bonus.proposal");
  });
  it("bonus_calc_trace_matches", () => {
    const p = proposeBonus({ ...base, basicMonthly: fils(123456n), bps: 777,
      rounding: "DOWN" });
    expect(p.trace.result).toBe(formatAed(p.amount));
    expect(p.trace.inputs.bps).toBe("777");
  });
  it("bonus_pay_code", () => {
    expect(payCodeFor("00000000-0000-4000-8000-0000000000ab"))
      .toBe("bonus-0000000000ab");
  });
  it("bonus_calc_property", () => {
    fc.assert(fc.property(fc.bigInt({ min: 0n, max: 10n ** 11n }),
      fc.integer({ min: 0, max: 100000 }), (basic, bps) => {
        const i = { ...base, basicMonthly: fils(basic), bps };
        const down = proposeBonus({ ...i, rounding: "DOWN" }).amount;
        const up = proposeBonus({ ...i, rounding: "HALF_UP" }).amount;
        expect(down <= up && up <= down + 1n).toBe(true);
      }));
  });
});
