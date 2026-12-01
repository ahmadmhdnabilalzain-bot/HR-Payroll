import { describe, expect, it } from "vitest";
import { ar } from "../../i18n/ar";
import { en } from "../../i18n/en";
import type { ShiftView, TodayView } from "../views";
import { clockCard, shiftText, type ShiftKey } from "./clock-card";

const day: ShiftView = {
  label: "Day", start: 480, end: 1020, breakMinutes: 60,
};

const today = (over: Partial<TodayView>): TodayView => ({
  date: "2026-12-01", phase: "not-in", events: [], next: ["in"],
  workedMinutes: 0, shift: day, ...over,
});

describe("shiftText", () => {
  it("names the shift with its times and break", () => {
    expect(shiftText(day)).toEqual({
      key: "today.shift.line",
      params: { label: "Day", start: "08:00", end: "17:00",
        breakMinutes: 60 },
    });
  });

  it("leaves out the break when there is none", () => {
    const s = shiftText({ ...day, breakMinutes: 0 });
    expect(s).toEqual({
      key: "today.shift.lineNoBreak",
      params: { label: "Day", start: "08:00", end: "17:00" },
    });
  });

  it("says rest day for no shift", () => {
    expect(shiftText(null)).toEqual({ key: "today.shift.rest",
      params: {} });
  });

  it("rejects a bad break and a bad minute", () => {
    expect(() => shiftText({ ...day, breakMinutes: -5 }))
      .toThrow(RangeError);
    expect(() => shiftText({ ...day, breakMinutes: 1.5 }))
      .toThrow(RangeError);
    expect(() => shiftText({ ...day, end: 1440 })).toThrow(RangeError);
  });

  it("has a translation for every shift key, in both languages", () => {
    const keys: ShiftKey[] = ["today.shift.line",
      "today.shift.lineNoBreak", "today.shift.rest"];
    for (const k of keys) {
      expect(Object.hasOwn(en, k), k).toBe(true);
      expect(Object.hasOwn(ar, k), k).toBe(true);
    }
  });
});

describe("clockCard shift", () => {
  it("carries the shift text", () => {
    expect(clockCard(today({}), "en").shift.key)
      .toBe("today.shift.line");
  });

  it("gives rest day on a day off", () => {
    const c = clockCard(today({ shift: null }), "en");
    expect(c.shift.key).toBe("today.shift.rest");
  });
});
