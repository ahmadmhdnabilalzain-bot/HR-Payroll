import { describe, expect, it } from "vitest";
import { addDays, addMonths, isIso, mondayOf, weekDates, weekday }
  from "../../src/tempstaff/dates";
import { daysProblem, hoursText, invoiceWorking, isOvernight, lineFils,
  parseClock, sheetMinutes, spanMinutes, workedMinutes }
  from "../../src/tempstaff/hours";

describe("dates", () => {
  it("counts days without a clock", () => {
    expect(weekday("2026-11-30")).toBe(0);
    expect(mondayOf("2026-12-03")).toBe("2026-11-30");
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(weekDates("2026-11-30")).toHaveLength(7);
    expect(addMonths("2026-08-31", 6)).toBe("2027-02-28");
    expect(addMonths("2026-11-30", 12)).toBe("2027-11-30");
    expect(isIso("2026-02-30")).toBe(false);
    expect(isIso("2026-02-28")).toBe(true);
  });
});

describe("hours of a day", () => {
  it("reads a clock face", () => {
    expect(parseClock("07:30")).toBe(450);
    expect(parseClock("24:00")).toBeNull();
    expect(parseClock("7:30")).toBeNull();
  });
  it("a day is the end less the start less the break", () => {
    expect(workedMinutes({ start: "08:00", end: "17:00", breakMin: 60 }))
      .toBe(480);
    expect(hoursText(450)).toBe("7:30");
  });
  it("a shift past midnight counts across the day end", () => {
    expect(isOvernight("22:00", "06:00")).toBe(true);
    expect(spanMinutes("22:00", "06:00")).toBe(480);
    expect(workedMinutes({ start: "22:00", end: "06:00", breakMin: 30 }))
      .toBe(450);
  });
  it("an end equal to the start is 0 hours, never 24", () => {
    expect(workedMinutes({ start: "09:00", end: "09:00", breakMin: 0 }))
      .toBe(0);
    expect(isOvernight("09:00", "09:00")).toBe(false);
  });
  it("a break longer than the shift or a bad time is refused", () => {
    expect(workedMinutes({ start: "09:00", end: "10:00", breakMin: 90 }))
      .toBeNull();
    expect(workedMinutes({ start: "09:00", end: "10:00", breakMin: -1 }))
      .toBeNull();
    expect(workedMinutes({ start: "9", end: "10:00", breakMin: 0 }))
      .toBeNull();
  });
  it("checks the days of a week's sheet", () => {
    const mon = "2026-11-30";
    const d = (date: string) => ({ date, start: "08:00", end: "16:00",
      breakMin: 0 });
    expect(daysProblem(mon, [])).toBe("empty");
    expect(daysProblem(mon, [d(mon)])).toBe("none");
    expect(daysProblem(mon, [d(mon), d(mon)])).toBe("duplicate");
    expect(daysProblem(mon, [d("2026-12-07")])).toBe("outside-week");
    expect(daysProblem(mon, [d("nope")])).toBe("bad-date");
    expect(daysProblem(mon, [{ ...d(mon), end: "xx" }])).toBe("bad-time");
    expect(daysProblem(mon, [{ ...d(mon), breakMin: 600 }]))
      .toBe("bad-break");
    expect(sheetMinutes([d(mon), { ...d("2026-12-01"), end: "08:00" }]))
      .toBe(480);
  });
});

describe("money in fils", () => {
  it("rounds half up to the fil", () => {
    // 12.50 an hour is 1250 fils: 1 minute is 20.8333 fils.
    expect(lineFils(1, 1250)).toBe(21);
    // 0.30 an hour, 25 minutes is 12.5 fils: half goes up.
    expect(lineFils(25, 30)).toBe(13);
    expect(lineFils(24, 30)).toBe(12);
    expect(lineFils(450, 1250)).toBe(9375);
  });
  it("0 hours or no rate is nothing", () => {
    expect(lineFils(0, 1250)).toBe(0);
    expect(lineFils(60, 0)).toBe(0);
  });
  it("an invoice check adds the lines and shows the difference", () => {
    const line = (n: number, fils: number) => ({ sheetId: `s${n}`,
      ref: `TS-000${n}`, workerId: "w", weekStart: "2026-11-23",
      minutes: 60 * n, rateFils: 1000, fils });
    const w = invoiceWorking([line(2, 2000), line(1, 1000)], 3500, 0, 1);
    expect(w.expected).toBe(3000);
    expect(w.minutes).toBe(180);
    expect(w.diff).toBe(500);
    expect(w.lines[0]?.ref).toBe("TS-0001");
    expect(invoiceWorking([], null, 0, 0).diff).toBeNull();
    expect(invoiceWorking([line(1, 1000)], 900, 0, 0).diff).toBe(-100);
  });
});
