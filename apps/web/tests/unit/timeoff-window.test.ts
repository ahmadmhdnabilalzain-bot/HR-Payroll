import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { leaveIds, type RequestRow } from "../../src/demo/time-off";
import {
  addDays,
  dayNumber,
  daysFrom,
  groupByWeek,
  isoOfDay,
  isWeekend,
  monthDays,
  offIn,
  shiftMonth,
  weekdayOf,
  weekStartOf,
} from "../../src/timeoff/window";
import { offInMonth } from "../../src/timeoff/TeamCalendar";

/**
 * "Who is off" opens on today and shows six weeks. These tests cover the
 * calendar arithmetic (no Date objects, the demo clock's day), a request
 * that crosses a month end as one row, the phone list grouped by week,
 * and that the manager's view is limited to the people the product lets
 * them see.
 */
const d = buildDemoData();
const MANAGER = "emp-016";

const row = (id: string, startDate: string, endDate: string,
  state: "booked" | "waiting" = "booked"): RequestRow =>
  ({ id, employeeId: `emp-${id}`, leaveTypeId: "lt-annual", startDate,
    endDate, state, halves: 1 }) as unknown as RequestRow;

describe("calendar arithmetic on ISO dates", () => {
  it("knows the epoch and the demo day", () => {
    expect(dayNumber("1970-01-01")).toBe(0);
    expect(weekdayOf("1970-01-01")).toBe(4);
    // The demo day, 27 October 2026, is a Tuesday.
    expect(weekdayOf("2026-10-27")).toBe(2);
  });

  it("round-trips a span of dates", () => {
    for (let n = dayNumber("2024-02-25"); n <= dayNumber("2028-03-02");
      n++) {
      expect(dayNumber(isoOfDay(n))).toBe(n);
    }
    expect(isoOfDay(dayNumber("2028-02-29"))).toBe("2028-02-29");
  });

  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });

  it("marks Saturday and Sunday as the weekend", () => {
    expect(isWeekend("2026-10-31")).toBe(true);
    expect(isWeekend("2026-11-01")).toBe(true);
    expect(isWeekend("2026-10-27")).toBe(false);
  });

  it("starts the week on Monday", () => {
    expect(weekStartOf("2026-11-28")).toBe("2026-11-23");
    expect(weekStartOf("2026-11-23")).toBe("2026-11-23");
  });

  it("counts the days of each month, leap years included", () => {
    expect(monthDays("2026-11")).toHaveLength(30);
    expect(monthDays("2026-12")).toHaveLength(31);
    expect(monthDays("2028-02")).toHaveLength(29);
    expect(monthDays("2027-02")).toHaveLength(28);
  });

  it("moves between months", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftMonth("2026-10", 3)).toBe("2027-01");
  });
});

describe("the six-week window", () => {
  it("opens on today and runs six weeks, 42 days", () => {
    const days = daysFrom("2026-10-27", 42);
    expect(days[0]).toBe("2026-10-27");
    expect(days.at(-1)).toBe("2026-12-07");
    expect(days).toHaveLength(42);
  });

  it("shows a request that crosses a month end as one row", () => {
    const days = daysFrom("2026-10-27", 42);
    const crossing = row("x", "2026-11-28", "2026-12-03");
    const rows = offIn([crossing], days[0]!, days.at(-1)!);
    expect(rows).toEqual([crossing]);
  });

  it("lists a request under the week it starts in, once", () => {
    const days = daysFrom("2026-10-27", 42);
    const crossing = row("x", "2026-11-28", "2026-12-03");
    const early = row("e", "2026-10-20", "2026-10-30");
    const groups = groupByWeek([crossing, early], days);
    // The early one started before the window, so it sits in its first
    // week (the week of 27 October); the crossing one in the week of 23 Nov.
    expect(groups.map((g) => g.weekStart)).toEqual(["2026-10-26",
      "2026-11-23"]);
    expect(groups.flatMap((g) => g.rows.map((r) => r.id)).sort())
      .toEqual(["e", "x"]);
  });

  it("keeps the month view's rows for a month", () => {
    const rows = [row("m", "2026-11-28", "2026-12-03")];
    expect(offInMonth(rows, "2026-11")).toEqual(rows);
    expect(offInMonth(rows, "2027-01")).toEqual([]);
  });
});

describe("who the manager may see", () => {
  it("lists only the manager and the manager's own reports", () => {
    const s: DemoState = { ...INITIAL, role: "manager" };
    for (const id of leaveIds(d, s)) {
      const p = d.people.person(id);
      expect(id === MANAGER || p?.approverId === MANAGER).toBe(true);
    }
  });
});
