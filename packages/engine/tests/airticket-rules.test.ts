import { describe, expect, it } from "vitest";
import {
  airticketAccrual,
  airticketAddMonths,
  airticketAfterSignOff,
  airticketBalance,
  airticketCanClaim,
  airticketDueDates,
  airticketMonthsBetween,
  airticketPeopleCovered,
  type AirticketTerms,
} from "../src/airticket";
import { fils } from "../src/money";

const F = (n: number) => fils(BigInt(n));
const terms = (o: Partial<AirticketTerms> = {}): AirticketTerms => ({
  everyMonths: 12, cabin: "economy", route: "Dubai - Manila",
  allowance: F(360000), covered: { self: true, spouse: false,
    children: 0 }, forfeitAfterMonths: null, cashInLieu: false, ...o });

describe("months and dates", () => {
  it("counts whole months", () => {
    expect(airticketMonthsBetween("2025-01-15", "2025-02-14")).toBe(0);
    expect(airticketMonthsBetween("2025-01-15", "2025-02-15")).toBe(1);
    expect(airticketMonthsBetween("2025-01-31", "2025-02-28")).toBe(1);
    expect(airticketMonthsBetween("2025-05-01", "2025-01-01")).toBe(0);
  });
  it("adds months and clamps the day", () => {
    expect(airticketAddMonths("2025-01-31", 1)).toBe("2025-02-28");
    expect(airticketAddMonths("2025-03-15", -4)).toBe("2024-11-15");
    expect(airticketAddMonths("2024-02-29", 12)).toBe("2025-02-28");
  });
  it("lists due dates", () => {
    const d = airticketDueDates("2023-03-10", "2026-01-01", 12);
    expect(d.past).toEqual(["2024-03-10", "2025-03-10"]);
    expect(d.next).toBe("2026-03-10");
    expect(airticketDueDates("2025-01-01", "2025-01-01", 24).next)
      .toBe("2027-01-01");
  });
  it("counts people covered", () => {
    expect(airticketPeopleCovered({ self: true, spouse: true,
      children: 2 })).toBe(4);
  });
});

describe("accrual and balance", () => {
  it("accrues monthly in fils, rounding down", () => {
    const a = airticketAccrual("2025-01-01", "2025-04-01", terms());
    expect(a.months).toBe(3);
    expect(a.accrued).toBe(F(90000));
    const odd = airticketAccrual("2025-01-01", "2025-02-01",
      terms({ allowance: F(100) }));
    expect(odd.accrued).toBe(F(8));
  });
  it("takes booked and open claims off the balance", () => {
    const b = airticketBalance("2025-01-01", "2026-01-01", terms(), [
      { amount: F(100000), state: "booked" },
      { amount: F(50000), state: "open" },
      { amount: F(999999), state: "declined" }]);
    expect(b.accrual.accrued).toBe(F(360000));
    expect(b.claimed).toBe(F(100000));
    expect(b.pending).toBe(F(50000));
    expect(b.available).toBe(F(210000));
    expect(b.cashInLieu).toBeNull();
    expect(airticketCanClaim(b, F(210000))).toBe("ok");
    expect(airticketCanClaim(b, F(210001))).toBe("over");
    expect(airticketCanClaim(b, F(0))).toBe("zero");
  });
  it("forfeits only when configured, oldest first", () => {
    const none = airticketBalance("2024-01-01", "2026-01-01", terms(), []);
    expect(none.forfeited).toBe(F(0));
    const t = terms({ forfeitAfterMonths: 12 });
    const b = airticketBalance("2024-01-01", "2026-01-01", t, []);
    expect(b.forfeited).toBe(F(360000));
    expect(b.available).toBe(F(360000));
    const c = airticketBalance("2024-01-01", "2026-01-01", t,
      [{ amount: F(100000), state: "booked" }]);
    expect(c.forfeited).toBe(F(260000));
    expect(c.available).toBe(F(360000 * 2 - 260000 - 100000));
  });
  it("gives cash in lieu only when configured", () => {
    const b = airticketBalance("2025-01-01", "2025-07-01",
      terms({ cashInLieu: true }), []);
    expect(b.cashInLieu).toBe(b.available);
  });
  it("never goes below zero", () => {
    const b = airticketBalance("2025-01-01", "2025-02-01", terms(),
      [{ amount: F(999999), state: "booked" }]);
    expect(b.available).toBe(F(0));
  });
});

describe("the chain", () => {
  it("moves manager, HR, finance, then ready to book", () => {
    expect(airticketAfterSignOff("waiting-manager")).toBe("waiting-hr");
    expect(airticketAfterSignOff("waiting-hr")).toBe("waiting-finance");
    expect(airticketAfterSignOff("waiting-finance")).toBe("ready-to-book");
    expect(airticketAfterSignOff("booked")).toBeNull();
  });
});
