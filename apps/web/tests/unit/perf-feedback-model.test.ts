import { describe, expect, it } from "vitest";
import {
  dayNumber,
  inWindow,
  isoFromDayNumber,
  lastDaysWindow,
  shiftDays,
} from "../../src/perf/feedback/model";

describe("feedback day helpers", () => {
  it("counts days from 1970-01-01 and back again", () => {
    expect(dayNumber("1970-01-01")).toBe(0);
    expect(dayNumber("1970-01-02")).toBe(1);
    expect(isoFromDayNumber(0)).toBe("1970-01-01");
    for (const iso of ["2026-12-01", "2028-02-29", "2000-02-29",
      "2100-03-01", "1999-12-31"]) {
      expect(isoFromDayNumber(dayNumber(iso))).toBe(iso);
    }
  });

  it("shifts across month, year and leap days", () => {
    expect(shiftDays("2026-12-01", -1)).toBe("2026-11-30");
    expect(shiftDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(shiftDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(shiftDays("2026-02-28", 1)).toBe("2026-03-01");
  });
});

describe("the 90-day window", () => {
  it("is the 90 days ending on the demo's today, today included", () => {
    const w = lastDaysWindow("2026-12-01");
    expect(w).toEqual({ from: "2026-09-03", to: "2026-12-01" });
    expect(dayNumber(w.to) - dayNumber(w.from) + 1).toBe(90);
  });

  it("includes both ends and leaves out the day before", () => {
    const w = lastDaysWindow("2026-12-01");
    expect(inWindow("2026-09-03", w)).toBe(true);
    expect(inWindow("2026-12-01", w)).toBe(true);
    expect(inWindow("2026-09-02", w)).toBe(false);
    expect(inWindow("2026-12-02", w)).toBe(false);
  });
});
