import { describe, expect, it } from "vitest";
import {
  awardBadges,
  badgesEarned,
  type DayMark,
  leaderboard,
  steadyMonths,
  streakOf,
} from "../src/streaks";

/** Marks for consecutive calendar days from a start date. */
const run = (start: string, pattern: (boolean | null)[]): DayMark[] => {
  const t0 = Date.parse(`${start}T00:00:00Z`);
  return pattern.map((onTime, i) => ({
    date: new Date(t0 + i * 86_400_000).toISOString().slice(0, 10),
    onTime,
  }));
};
const days = (n: number, onTime: boolean | null = true) =>
  Array.from({ length: n }, () => onTime);

describe("streakOf: the current and best on-time streaks", () => {
  it("counts on-time working days ending at the latest day", () => {
    expect(streakOf(run("2026-11-02", days(3)))).toEqual({
      current: 3, best: 3, working: 3 });
  });

  it("a non-working day (null) is skipped, not a break", () => {
    const m = run("2026-11-02", [true, true, null, null, true]);
    expect(streakOf(m)).toEqual({ current: 3, best: 3, working: 3 });
  });

  it("a public holiday (null) is skipped in the streak", () => {
    const m = run("2026-12-01", [true, null, true, true]);
    expect(streakOf(m).current).toBe(3);
  });

  it("a single day not on time resets the current streak to zero", () => {
    const m = run("2026-11-02", [true, true, true, false]);
    expect(streakOf(m)).toEqual({ current: 0, best: 3, working: 4 });
  });

  it("counts again after a miss, and keeps the best run", () => {
    const m = run("2026-11-02", [true, true, true, true, true, false,
      true, true]);
    expect(streakOf(m)).toEqual({ current: 2, best: 5, working: 8 });
  });

  it("sorts the marks by date, so the input order does not matter", () => {
    const m = run("2026-11-02", [true, true, false, true]).reverse();
    expect(streakOf(m).current).toBe(1);
  });

  it("a list with no working days has nothing to count", () => {
    expect(streakOf(run("2026-11-07", [null, null]))).toEqual({
      current: 0, best: 0, working: 0 });
  });
});

describe("badges: fixed set, earned from the marks", () => {
  it("First week on time needs five on-time working days in a row", () => {
    expect(badgesEarned(run("2026-11-02", days(4)))).toEqual([]);
    expect(badgesEarned(run("2026-11-02", days(5)))).toEqual([
      "first-week"]);
  });

  it("Ten in a row and Twenty in a row follow the same run length", () => {
    const ten = badgesEarned(run("2026-11-02", days(10)));
    // Ten days inside November are also a steady month.
    expect(ten).toEqual(["first-week", "ten-in-a-row", "steady-month"]);
    const twenty = badgesEarned(run("2026-11-02", days(20)));
    expect(twenty).toEqual(["first-week", "ten-in-a-row",
      "twenty-in-a-row", "steady-month"]);
  });

  it("Steady month needs at least ten working days, all on time", () => {
    const nine = run("2026-11-02", days(9));
    expect(steadyMonths(nine)).toEqual([]);
    const ten = run("2026-11-02", days(10));
    expect(steadyMonths(ten)).toEqual(["2026-11"]);
    expect(badgesEarned(ten)).toContain("steady-month");
  });

  it("a month with one day not on time is not a steady month", () => {
    const m = run("2026-11-02", [...days(9), false, true]);
    expect(steadyMonths(m)).toEqual([]);
  });

  it("a badge is never removed once earned", () => {
    const held = awardBadges([], run("2026-11-02", days(5)));
    expect(held).toEqual(["first-week"]);
    // A later miss takes the streak to zero but the badge stays.
    const later = run("2026-11-02", [...days(5), false]);
    expect(awardBadges(held, later)).toEqual(["first-week"]);
  });

  it("a badge is not added twice when it is earned again", () => {
    const m = run("2026-11-02", days(12));
    const once = awardBadges([], m);
    const again = awardBadges(once, m);
    expect(again).toEqual(once);
    expect(new Set(again).size).toBe(again.length);
  });
});

describe("leaderboard: a streak of one or more, nobody for a miss", () => {
  it("leaves out everyone whose current streak is zero", () => {
    const rows = leaderboard([
      { id: "a", name: "Asha", current: 0 },
      { id: "b", name: "Bilal", current: 4 },
      { id: "c", name: "Chen", current: 0 },
    ]);
    expect(rows.map((r) => r.id)).toEqual(["b"]);
  });

  it("ranks by streak, longest first, with ties sharing a rank", () => {
    const rows = leaderboard([
      { id: "x", name: "Xu", current: 2 },
      { id: "y", name: "Yara", current: 5 },
      { id: "z", name: "Zaid", current: 2 },
    ]);
    expect(rows.map((r) => [r.id, r.rank])).toEqual([
      ["y", 1], ["x", 2], ["z", 2]]);
  });

  it("returns an empty list when no one has a streak", () => {
    expect(leaderboard([{ id: "q", name: "Q", current: 0 }])).toEqual([]);
  });
});
