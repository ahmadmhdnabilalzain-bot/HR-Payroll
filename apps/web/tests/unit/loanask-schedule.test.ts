import { describe, expect, it } from "vitest";
import { LOAN_START, effectsOf, type LoanAsk } from "../../src/loanask/model";
import { scheduleOf } from "../../src/loanask/schedule";

const ask = (over: Partial<LoanAsk> = {}): LoanAsk => ({
  id: "L1", employeeId: "e1", by: "e1", on: "2026-10-01", amount: 1000000,
  months: 3, reason: "test", chain: LOAN_START.chain, accrued: null,
  limit: 2000000, firstMonth: "2026-11", signs: [], declined: null,
  withdrawn: null, paid: { by: "fin", on: "2026-10-02", ref: "P1" } as
    LoanAsk["paid"],
  ...over,
});

describe("loan schedule view", () => {
  it("adds up to the amount and starts in the first month", () => {
    const rows = scheduleOf(ask());
    expect(rows.map((r) => `${r.year}-${r.month}`)).toEqual(
      ["2026-11", "2026-12", "2027-1"]);
    expect(rows.reduce((s, r) => s + Number(r.amount), 0)).toBe(1000000);
  });
  it("uses the same instalment the pay run recovery uses", () => {
    const a = ask();
    const effect = effectsOf([a], "2026-11")[0]!;
    expect(scheduleOf(a)[0]!.amount).toBe(effect.instalment);
  });
  it("leaves the explicit remainder in the last row", () => {
    const rows = scheduleOf(ask({ amount: 1000001 }));
    expect(rows.reduce((s, r) => s + Number(r.amount), 0)).toBe(1000001);
    expect(Number(rows[2]!.balanceAfter)).toBe(0);
  });
});
