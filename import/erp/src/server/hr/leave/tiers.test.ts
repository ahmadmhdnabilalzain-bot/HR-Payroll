import { describe, expect, it } from "vitest";
import { tieredUnpaidEquivalent } from "./pay-feed";
import { payPercentForDay, SICK_LEAVE_TIERS, splitByTier, unpaidEquivalent } from "./tiers";
import { chargeableDays, COUNT_EVERY_DAY } from "./charge-days";

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

describe("sick leave pay tiers", () => {
  it("pays 15 days in full, 30 at half and 45 unpaid", () => {
    expect(payPercentForDay(SICK_LEAVE_TIERS, 1)).toBe(100);
    expect(payPercentForDay(SICK_LEAVE_TIERS, 15)).toBe(100);
    expect(payPercentForDay(SICK_LEAVE_TIERS, 16)).toBe(50);
    expect(payPercentForDay(SICK_LEAVE_TIERS, 45)).toBe(50);
    expect(payPercentForDay(SICK_LEAVE_TIERS, 46)).toBe(0);
    expect(payPercentForDay(SICK_LEAVE_TIERS, 90)).toBe(0);
  });
  it("splits a request across tiers from the days already taken", () => {
    expect(splitByTier(SICK_LEAVE_TIERS, 10, 10)).toEqual([
      { percent: 100, days: 5 },
      { percent: 50, days: 5 },
    ]);
    expect(unpaidEquivalent(splitByTier(SICK_LEAVE_TIERS, 10, 10))).toBe(2.5);
    expect(unpaidEquivalent(splitByTier(SICK_LEAVE_TIERS, 40, 10))).toBe(5 * 0.5 + 5);
  });
  it("adds no unpaid days inside the first 15", () => {
    expect(unpaidEquivalent(splitByTier(SICK_LEAVE_TIERS, 0, 15))).toBe(0);
  });
});

describe("tieredUnpaidEquivalent (payroll feed)", () => {
  it("numbers the days from the first leave day of the year and counts only those in the month", () => {
    // 20 sick days from 1 Mar; payroll for March sees days 1-20: 15 full, 5 half -> 2.5 unpaid days.
    const requests = [{ startDate: day("2026-03-01"), endDate: day("2026-03-20") }];
    expect(tieredUnpaidEquivalent(requests, SICK_LEAVE_TIERS, { from: day("2026-03-01"), to: day("2026-03-31") })).toBe(
      2.5,
    );
  });
  it("counts earlier leave of the year towards the tier", () => {
    const requests = [
      { startDate: day("2026-01-10"), endDate: day("2026-01-24") },
      { startDate: day("2026-03-02"), endDate: day("2026-03-05") },
    ];
    // 15 days in January use the full-pay tier; the 4 March days are days 16-19 at half pay.
    expect(tieredUnpaidEquivalent(requests, SICK_LEAVE_TIERS, { from: day("2026-03-01"), to: day("2026-03-31") })).toBe(
      2,
    );
    expect(tieredUnpaidEquivalent(requests, SICK_LEAVE_TIERS, { from: day("2026-01-01"), to: day("2026-01-31") })).toBe(
      0,
    );
  });
  it("splits a request that runs over the month end", () => {
    const requests = [{ startDate: day("2026-02-20"), endDate: day("2026-03-10") }];
    const march = tieredUnpaidEquivalent(requests, SICK_LEAVE_TIERS, {
      from: day("2026-03-01"),
      to: day("2026-03-31"),
    });
    // Feb 20-28 are days 1-9; March 1-10 are days 10-19: days 16-19 at half pay.
    expect(march).toBe(2);
  });
});

describe("chargeableDays (open item A25)", () => {
  it("counts every day by default", () => {
    expect(chargeableDays(day("2026-03-01"), day("2026-03-14"), COUNT_EVERY_DAY)).toBe(14);
  });
  it("leaves out rest days and holidays when the policy says so", () => {
    const rules = {
      countRestDays: false,
      countPublicHolidays: false,
      restWeekdays: [0],
      holidays: new Set(["2026-03-17"]),
    };
    // 1 to 14 March 2026 holds two Sundays (1 and 8): 12 days left; with the holiday on the 17th, 12-day request 9-20 loses Sunday 15 and the 17th.
    expect(chargeableDays(day("2026-03-01"), day("2026-03-14"), rules)).toBe(12);
    expect(chargeableDays(day("2026-03-09"), day("2026-03-20"), rules)).toBe(10);
  });
  it("can charge holidays but not rest days", () => {
    const rules = {
      countRestDays: false,
      countPublicHolidays: true,
      restWeekdays: [5, 6],
      holidays: new Set<string>(),
    };
    expect(chargeableDays(day("2026-03-02"), day("2026-03-08"), rules)).toBe(5);
  });
});
