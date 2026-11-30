import { describe, expect, it } from "vitest";
import {
  fils,
  partleaveBalanceEffect,
  partleaveCheck,
  partleaveHalfMinutes,
  partleaveMilliDays,
  partleaveMinutes,
  partleavePayEffect,
  partleaveWindow,
  type PartleaveCheckIn,
} from "../src";

const base: PartleaveCheckIn = {
  span: { kind: "half-am", from: null, to: null }, standard: 480,
  dayStart: 480, minMinutes: 60, hoursAllowed: true,
  wholeDayLeave: false, others: [], worked: 0 };

describe("minutes and days", () => {
  it("a half day is half the standard day, also in Ramadan", () => {
    expect(partleaveHalfMinutes(480)).toBe(240);
    expect(partleaveHalfMinutes(360)).toBe(180);
    expect(partleaveHalfMinutes(481)).toBe(240);
  });
  it("hours span counts from to", () => {
    const h = { kind: "hours" as const, from: 600, to: 690 };
    expect(partleaveMinutes(h, 480)).toBe(90);
    expect(partleaveMinutes({ ...h, to: 600 }, 480)).toBe(0);
    expect(partleaveMinutes({ ...h, from: null }, 480)).toBe(0);
  });
  it("thousandths of a day on the standard day", () => {
    expect(partleaveMilliDays(240, 480)).toBe(500);
    expect(partleaveMilliDays(90, 480)).toBe(188);
    expect(partleaveMilliDays(90, 360)).toBe(250);
    expect(partleaveMilliDays(0, 480)).toBe(0);
    expect(partleaveMilliDays(60, 0)).toBe(0);
  });
  it("windows of the halves", () => {
    const am = { kind: "half-am" as const, from: null, to: null };
    expect(partleaveWindow(am, 480, 480)).toEqual([480, 720]);
    expect(partleaveWindow({ ...am, kind: "half-pm" }, 480, 480))
      .toEqual([720, 960]);
  });
});

describe("check", () => {
  it("accepts a half day", () => {
    const c = partleaveCheck(base);
    expect(c).toMatchObject({ ok: true, minutes: 240, room: 480 });
  });
  it("refuses over a whole-day leave", () => {
    expect(partleaveCheck({ ...base, wholeDayLeave: true }).reason)
      .toBe("whole-day-leave");
  });
  it("refuses an overlap and allows the other half", () => {
    const am = { window: [480, 720] as [number, number], minutes: 240 };
    expect(partleaveCheck({ ...base, others: [am] }).reason)
      .toBe("part-day-overlap");
    const pm = { ...base, span: { kind: "half-pm" as const,
      from: null, to: null }, others: [am] };
    expect(partleaveCheck(pm)).toMatchObject({ ok: true, room: 240 });
  });
  it("caps part-day plus worked at the standard day", () => {
    expect(partleaveCheck({ ...base, worked: 300 }).reason)
      .toBe("over-cap");
    expect(partleaveCheck({ ...base, worked: 240 }).ok).toBe(true);
  });
  it("min length, hours off, outside the day, bad span", () => {
    const h = (from: number, to: number) => ({ ...base,
      span: { kind: "hours" as const, from, to } });
    expect(partleaveCheck(h(600, 630)).reason).toBe("too-short");
    expect(partleaveCheck({ ...h(600, 700), hoursAllowed: false })
      .reason).toBe("hours-off");
    expect(partleaveCheck(h(400, 600)).reason).toBe("outside-day");
    expect(partleaveCheck(h(700, 600)).reason).toBe("span");
    expect(partleaveCheck(h(600, 700)).ok).toBe(true);
  });
  it("Ramadan day: a half is shorter and the cap follows", () => {
    const c = partleaveCheck({ ...base, standard: 360 });
    expect(c).toMatchObject({ ok: true, minutes: 180, room: 360 });
  });
});

describe("effects", () => {
  it("balance effect in hours and days, never below nothing silently", () => {
    const e = partleaveBalanceEffect(240, 480, 300);
    expect(e).toMatchObject({ hours: 4, restMinutes: 0, milliDays: 500,
      leftMilli: -200, enough: false });
    expect(partleaveBalanceEffect(90, 480, null).enough).toBe(true);
  });
  it("pay effect: basis over 30 days, share of the standard day", () => {
    // 30,000.00 / 30 = 1,000.00 a day; half a day is 500.00.
    expect(partleavePayEffect(240, 480, fils(3_000_000n), 30))
      .toBe(fils(50_000n));
    expect(partleavePayEffect(0, 480, fils(3_000_000n), 30)).toBe(0n);
    expect(partleavePayEffect(1, 480, fils(100n), 30)).toBe(0n);
  });
});
