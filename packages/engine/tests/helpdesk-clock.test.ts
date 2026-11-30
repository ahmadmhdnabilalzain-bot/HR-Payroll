import { describe, expect, it } from "vitest";
import {
  addWorked,
  clockText,
  dayNo,
  dayOf,
  isoOfDay,
  minuteAt,
  workedBetween,
  type Cal,
} from "../src/helpdesk";

const CAL: Cal = { workDays: [1, 2, 3, 4, 5], startMin: 480, endMin: 1020 };

describe("helpdesk clock", () => {
  it("round-trips days without a Date object", () => {
    for (const d of ["2026-10-27", "2024-02-29", "2027-01-01",
      "2026-12-31", "1970-01-01", "2000-03-01"]) {
      expect(isoOfDay(dayNo(d))).toBe(d);
    }
    expect(dayNo("1970-01-01")).toBe(0);
    expect(dayNo("1970-01-02")).toBe(1);
    expect(dayNo("2026-11-30")).toBe(20_787);
    expect(dayOf(minuteAt("2026-10-27", 13, 5))).toBe("2026-10-27");
    expect(clockText(minuteAt("2026-10-27", 9, 5))).toBe("09:05");
  });

  it("counts working minutes over a weekend", () => {
    // Friday 2026-10-30 16:00 to Monday 2026-11-02 09:00: 60 + 60.
    const a = minuteAt("2026-10-30", 16);
    const b = minuteAt("2026-11-02", 9);
    expect(workedBetween(a, b, CAL)).toBe(120);
    expect(workedBetween(a, b, null)).toBe(b - a);
    expect(workedBetween(b, a, CAL)).toBe(0);
  });

  it("adds working minutes across a weekend and is the inverse", () => {
    const a = minuteAt("2026-10-30", 16);
    const due = addWorked(a, 120, CAL);
    expect(due).toBe(minuteAt("2026-11-02", 9));
    expect(workedBetween(a, due, CAL)).toBe(120);
    expect(addWorked(a, 90, null)).toBe(a + 90);
  });

  it("starts counting at opening time when made out of hours", () => {
    const sat = minuteAt("2026-10-31", 10);
    expect(addWorked(sat, 60, CAL)).toBe(minuteAt("2026-11-02", 9));
  });

  it("knows the weekday of day zero (a Thursday)", () => {
    const thu = minuteAt("1970-01-01", 9);
    expect(workedBetween(thu, thu + 60, CAL)).toBe(60);
    const sat = minuteAt("1970-01-03", 9);
    expect(workedBetween(sat, sat + 60, CAL)).toBe(0);
  });
});
