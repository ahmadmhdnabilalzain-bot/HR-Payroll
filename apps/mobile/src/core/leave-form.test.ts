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

describe("requestDays", () => {
  it("counts both ends, across months and leap days", () => {
    expect(requestDays("2026-12-01", "2026-12-01")).toBe(1);
    expect(requestDays("2026-12-01", "2026-12-03")).toBe(3);
    expect(requestDays("2026-11-29", "2026-12-02")).toBe(4);
    expect(requestDays("2028-02-28", "2028-03-01")).toBe(3);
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
