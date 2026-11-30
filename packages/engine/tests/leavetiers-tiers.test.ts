import { describe, expect, it } from "vitest";
import {
  payPercentForDay, splitByTier, tiersFromPack, unpaidHundredths,
} from "../src/leavetiers";
import { LEAVE_TIER_PACKS } from "../src/rules/leave-tiers-pack";

const tiers = tiersFromPack("2026-11-30");

describe("leave tiers from the pack", () => {
  it("builds 15 full, 30 half and 45 unpaid days", () => {
    expect(tiers).toEqual([
      { fromDay: 1, toDay: 15, payPercent: 100 },
      { fromDay: 16, toDay: 45, payPercent: 50 },
      { fromDay: 46, toDay: 90, payPercent: 0 },
    ]);
  });
  it("marks every value as a convention, not law", () => {
    const params = LEAVE_TIER_PACKS[0]!.params;
    for (const p of Object.values(params)) expect(p.status).toBe("convention");
  });
  it("lets a company override a step", () => {
    const t = tiersFromPack("2026-11-30", { tier1ToDay: 10 });
    expect(t[0]!.toDay).toBe(10);
    expect(t[1]!.fromDay).toBe(11);
  });
});

describe("pay percent for a day", () => {
  it("follows the tier the day falls in", () => {
    expect(payPercentForDay(tiers, 1)).toBe(100);
    expect(payPercentForDay(tiers, 15)).toBe(100);
    expect(payPercentForDay(tiers, 16)).toBe(50);
    expect(payPercentForDay(tiers, 45)).toBe(50);
    expect(payPercentForDay(tiers, 46)).toBe(0);
  });
  it("is full pay when no tier covers the day", () => {
    expect(payPercentForDay(tiers, 91)).toBe(100);
  });
});

describe("split by tier", () => {
  it("splits a spell that crosses a step", () => {
    expect(splitByTier(tiers, 10, 10)).toEqual([
      { percent: 100, days: 5 }, { percent: 50, days: 5 }]);
  });
  it("keeps one part inside one tier", () => {
    expect(splitByTier(tiers, 0, 3)).toEqual([{ percent: 100, days: 3 }]);
  });
  it("walks all three tiers", () => {
    expect(splitByTier(tiers, 40, 10)).toEqual([
      { percent: 50, days: 5 }, { percent: 0, days: 5 }]);
  });
});

describe("unpaid equivalent", () => {
  it("counts a half-pay day as half a day unpaid, in hundredths", () => {
    expect(unpaidHundredths([{ percent: 100, days: 5 },
      { percent: 50, days: 4 }, { percent: 0, days: 2 }])).toBe(400);
  });
  it("is zero at full pay", () => {
    expect(unpaidHundredths([{ percent: 100, days: 9 }])).toBe(0);
  });
});
