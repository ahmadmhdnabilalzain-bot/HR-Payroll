import { describe, expect, it } from "vitest";
import {
  addDays,
  dayNumber,
  isIsoDay,
  isoOfDay,
  reviewDates,
} from "../../src/perf/pip/schedule";

describe("plan dates", () => {
  it("counts days from 1970-01-01 and back", () => {
    expect(dayNumber("1970-01-01")).toBe(0);
    expect(isoOfDay(0)).toBe("1970-01-01");
    expect(isoOfDay(-1)).toBe("1969-12-31");
  });

  it("round-trips a long run of days", () => {
    for (let n = -20000; n <= 40000; n += 37) {
      const iso = isoOfDay(n);
      expect(dayNumber(iso)).toBe(n);
    }
  });

  it("rolls over month, year and leap days", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
  });

  it("refuses a day that does not exist", () => {
    expect(isIsoDay("2026-02-30")).toBe(false);
    expect(isIsoDay("2027-02-29")).toBe(false);
    expect(isIsoDay("2026-13-01")).toBe(false);
    expect(isIsoDay("26-10-01")).toBe(false);
    expect(isIsoDay("")).toBe(false);
    expect(isIsoDay("2028-02-29")).toBe(true);
    expect(addDays("nope", 3)).toBeNull();
  });

  it("puts review meetings every two weeks from the start", () => {
    expect(reviewDates("2026-10-01", 6, 14)).toEqual([
      "2026-10-15", "2026-10-29", "2026-11-12", "2026-11-26",
      "2026-12-10", "2026-12-24",
    ]);
  });

  it("gives no review dates for a start that is not a day", () => {
    expect(reviewDates("2026-02-31", 6, 14)).toEqual([]);
  });
});
