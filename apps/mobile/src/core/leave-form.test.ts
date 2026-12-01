import { countDays } from "@payroll/demo-data/leave-days";
import { describe, expect, it } from "vitest";
import {
  isIsoDate, isOverBalance, requestDays, validateLeave,
} from "./leave-form";
import { minuteText } from "./minute-text";

const ok = { typeId: "annual", startDate: "2026-12-01",
  endDate: "2026-12-03" };

describe("isIsoDate", () => {
  it("accepts real dates and rejects the rest", () => {
    expect(isIsoDate("2028-02-29")).toBe(true);
    expect(isIsoDate("2026-02-29")).toBe(false);
    expect(isIsoDate("2026-13-01")).toBe(false);
    expect(isIsoDate("2026-4-01")).toBe(false);
    expect(isIsoDate("")).toBe(false);
  });
});

describe("validateLeave", () => {
  it("passes a good form", () => {
    expect(validateLeave(ok)).toEqual([]);
    expect(validateLeave({ ...ok, endDate: ok.startDate })).toEqual([]);
  });
  it("names each problem", () => {
    expect(validateLeave({ ...ok, typeId: "" })).toEqual(["type"]);
    expect(validateLeave({ ...ok, startDate: "x" })).toEqual(["start"]);
    expect(validateLeave({ ...ok, endDate: "2026-12-00" }))
      .toEqual(["end"]);
    expect(validateLeave({ ...ok, endDate: "2026-11-30" }))
      .toEqual(["order"]);
  });
});

describe("requestDays matches the web", () => {
  // The web leave pages call countDays from @payroll/demo-data with the
  // same request; the phone must give that exact figure.
  it("gives countDays halves / 2 for the same request", () => {
    const cases: [string, string][] = [
      ["2026-11-27", "2026-11-30"], ["2026-11-27", "2026-12-04"],
      ["2026-12-01", "2026-12-03"], ["2028-02-28", "2028-03-01"],
    ];
    for (const [a, b] of cases) {
      expect(requestDays(a, b)).toBe(countDays(a, b).halves / 2);
    }
  });
});

describe("requestDays", () => {
  it("counts working days, as the web leave pages do", () => {
    expect(requestDays("2026-12-01", "2026-12-01")).toBe(1);
    expect(requestDays("2026-12-07", "2026-12-07")).toBe(1);
    // Mon 30 Nov to Tue 1 Dec: both working days.
    expect(requestDays("2026-11-30", "2026-12-01")).toBe(2);
    // Mon 28 Feb, Tue 29 Feb (leap day), Wed 1 Mar.
    expect(requestDays("2028-02-28", "2028-03-01")).toBe(3);
  });
  it("skips a weekend: Fri 27 Nov to Mon 30 Nov is 2 days", () => {
    expect(requestDays("2026-11-27", "2026-11-30")).toBe(2);
  });
  it("skips National Day (2 and 3 Dec 2026): Fri 27 Nov to Fri 4 Dec",
    () => {
      // Fri 27, Mon 30, Tue 1, (Wed 2 and Thu 3 holiday), Fri 4.
      expect(requestDays("2026-11-27", "2026-12-04")).toBe(4);
    });
  it("is null until the range is valid", () => {
    expect(requestDays("", "2026-12-03")).toBeNull();
    expect(requestDays("2026-12-03", "2026-12-01")).toBeNull();
    expect(requestDays("2026-02-30", "2026-03-01")).toBeNull();
  });
});

describe("isOverBalance", () => {
  it("warns only when the request is more than the balance", () => {
    expect(isOverBalance(5, 4.5)).toBe(true);
    expect(isOverBalance(4.5, 4.5)).toBe(false);
    expect(isOverBalance(null, 2)).toBe(false);
    expect(isOverBalance(2, null)).toBe(false);
  });
});

describe("minuteText", () => {
  it("pads and rejects out-of-range", () => {
    expect(minuteText(545)).toBe("09:05");
    expect(minuteText(0)).toBe("00:00");
    expect(() => minuteText(1440)).toThrow(RangeError);
  });
});
