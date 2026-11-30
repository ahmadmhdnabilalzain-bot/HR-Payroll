import { describe, expect, it } from "vitest";
import {
  DAYRULES_DEFAULT_POLICY as D,
  dayrulesAbsentCentiDays,
  dayrulesAbsentPay,
  dayrulesEvaluate,
  dayrulesNormalise,
  dayrulesOverlap,
  dayrulesProblems,
  fils,
  type DayrulesFacts,
} from "../src";

const day = (f: Partial<DayrulesFacts>): DayrulesFacts => ({
  dayType: "working", inMinute: 480, outMinute: 1020, ...f });
const P = { ...D, windows: { ...D.windows,
  working: { on: true, from: 1020, to: 1320 } } };

describe("dayrulesEvaluate: classes", () => {
  it("8 h 08:00 to 17:00 with a 60 min break is a full day", () => {
    const r = dayrulesEvaluate(day({}), P);
    expect(r).toMatchObject({ cls: "full", workedMinutes: 480,
      breakMinutes: 60, regularMinutes: 480, overtimeMinutes: 0 });
  });
  it("classes by the half-day minimum and length", () => {
    const at = (w: number) => dayrulesEvaluate(day({ workedMinutes: w,
      inMinute: null, outMinute: null }), P).cls;
    expect(at(179)).toBe("absence");
    expect(at(180)).toBe("half");
    expect(at(240)).toBe("half");
    expect(at(241)).toBe("below");
    expect(at(479)).toBe("below");
    expect(at(480)).toBe("full");
  });
  it("no clock at all is an absence", () => {
    const r = dayrulesEvaluate(day({ inMinute: null, outMinute: null }),
      P);
    expect(r.cls).toBe("absence");
    expect(r.trace.map((x) => x.code)).toContain("no-clock");
  });
  it("tolerance credits a small shortfall as a full day", () => {
    const p = { ...P, toleranceMinutes: 10 };
    const r = dayrulesEvaluate(day({ workedMinutes: 472 }), p);
    expect(r.cls).toBe("full");
    expect(r.creditedMinutes).toBe(480);
    expect(r.shortfallMinutes).toBe(0);
    expect(dayrulesEvaluate(day({ workedMinutes: 460 }), p).cls)
      .toBe("below");
  });
  it("uses a shorter standard day when given one", () => {
    expect(dayrulesEvaluate(day({ standardMinutes: 360,
      workedMinutes: 360 }), P).cls).toBe("full");
  });
});

describe("dayrulesEvaluate: grace and breaks", () => {
  const f = day({ inMinute: 490, outMinute: 1010, shiftStart: 480,
    shiftEnd: 1020 });
  it("grace moves a late arrival and an early leave to the shift", () => {
    const p = { ...P, graceLateMinutes: 10, graceEarlyMinutes: 10 };
    expect(dayrulesEvaluate(f, p).workedMinutes).toBe(480);
    expect(dayrulesEvaluate(f, P).workedMinutes).toBe(460);
    const late = dayrulesEvaluate(f, { ...p, graceLateMinutes: 9 });
    expect(late.workedMinutes).toBe(470);
  });
  it("break rules: none, fixed (after a threshold), clocked", () => {
    const x = day({ inMinute: 480, outMinute: 780, breakClocked: 20 });
    expect(dayrulesEvaluate(x, { ...P, breakRule: "none" })
      .workedMinutes).toBe(300);
    expect(dayrulesEvaluate(x, P).workedMinutes).toBe(240);
    expect(dayrulesEvaluate(x, { ...P, breakAfterMinutes: 400 })
      .workedMinutes).toBe(300);
    expect(dayrulesEvaluate(x, { ...P, breakRule: "clocked" })
      .workedMinutes).toBe(280);
  });
});

describe("dayrulesEvaluate: overtime, night, holiday", () => {
  it("counts overtime inside the window at the overtime multiplier",
    () => {
      // 08:00 to 19:00 less 60 = 600 worked; 120 over; last 120 minutes
      // are 17:00-19:00, all inside 17:00-22:00.
      const r = dayrulesEvaluate(day({ outMinute: 1140 }), P);
      expect(r).toMatchObject({ workedMinutes: 600, overtimeMinutes: 120,
        regularMinutes: 480, outsideWindowMinutes: 0 });
      expect(r.weightedBpsMinutes).toBe(480 * 10000 + 120 * 12500);
      expect(r.weightedMinutes).toBe(630);
    });
  it("overtime outside the window is listed, paid as plain minutes",
    () => {
      const p = { ...P, windows: { ...P.windows,
        working: { on: true, from: 1080, to: 1320 } } };
      const r = dayrulesEvaluate(day({ outMinute: 1140 }), p);
      expect(r.overtimeMinutes).toBe(60);
      expect(r.outsideWindowMinutes).toBe(60);
      expect(r.regularMinutes + r.overtimeMinutes +
        r.outsideWindowMinutes).toBe(r.workedMinutes);
    });
  it("a window that is off counts no overtime", () => {
    const p = { ...P, windows: { ...P.windows,
      working: { on: false, from: 0, to: 0 } } };
    const r = dayrulesEvaluate(day({ outMinute: 1140 }), p);
    expect(r.overtimeMinutes).toBe(0);
    expect(r.outsideWindowMinutes).toBe(120);
  });
  it("tolerance ignores a small overrun", () => {
    const r = dayrulesEvaluate(day({ outMinute: 1030 }),
      { ...P, toleranceMinutes: 15 });
    expect(r.overtimeMinutes).toBe(0);
  });
  it("night minutes add the night extra, across midnight", () => {
    // 20:00 to 02:00 is 360 minutes; 22:00 to 02:00 of it is night.
    const r = dayrulesEvaluate(day({ inMinute: 1200, outMinute: 120,
      breakRule: undefined } as never), { ...P, breakRule: "none" });
    expect(r.workedMinutes).toBe(360);
    expect(r.nightMinutes).toBe(240);
    expect(r.weightedBpsMinutes).toBe(360 * 10000 + 240 * 2500);
  });
  it("a rest day counts all worked minutes in the window as overtime",
    () => {
      const r = dayrulesEvaluate({ dayType: "rest", inMinute: 540,
        outMinute: 840 }, P);
      expect(r).toMatchObject({ cls: "full", workedMinutes: 240,
        overtimeMinutes: 240, regularMinutes: 0 });
      expect(r.weightedBpsMinutes).toBe(240 * 12500);
    });
  it("a holiday uses the holiday multiplier and counts holiday minutes",
    () => {
      const r = dayrulesEvaluate({ dayType: "holiday", inMinute: 540,
        outMinute: 840 }, { ...P, breakRule: "none" });
      expect(r.holidayMinutes).toBe(300);
      expect(r.weightedBpsMinutes).toBe(300 * 15000);
    });
  it("a rest day with no work is off, not an absence", () => {
    const r = dayrulesEvaluate({ dayType: "rest", inMinute: null,
      outMinute: null }, P);
    expect(r.cls).toBe("off");
  });
  it("is deterministic and carries a trace of codes and numbers", () => {
    const a = dayrulesEvaluate(day({ outMinute: 1140 }), P);
    const b = dayrulesEvaluate(day({ outMinute: 1140 }), P);
    expect(a).toEqual(b);
    expect(a.trace.every((s) => typeof s.code === "string")).toBe(true);
  });
});

describe("helpers", () => {
  it("overlap handles midnight and the whole day", () => {
    expect(dayrulesOverlap(1300, 1500, 1320, 240)).toBe(180);
    expect(dayrulesOverlap(0, 100, 5, 5)).toBe(100);
    expect(dayrulesOverlap(100, 50, 0, 10)).toBe(0);
  });
  it("normalise clamps and fills", () => {
    const n = dayrulesNormalise({ standardMinutes: 99999,
      overtimeBps: 3, breakRule: "x" as never });
    expect(n.standardMinutes).toBe(1440);
    expect(n.overtimeBps).toBe(10000);
    expect(n.breakRule).toBe("fixed");
    expect(dayrulesNormalise(undefined)).toEqual(D);
  });
  it("problems name what to fix", () => {
    expect(dayrulesProblems({ ...D, halfMinMinutes: 300 }))
      .toContain("half-order");
    expect(dayrulesProblems(D)).toEqual([]);
  });
  it("pay for absent days is exact, rounded once", () => {
    expect(dayrulesAbsentCentiDays(3, { absentPayCentiDays: 150 }))
      .toBe(450);
    expect(dayrulesAbsentPay(450, fils(100001n))).toBe(fils(450005n));
    expect(dayrulesAbsentPay(0, fils(100001n))).toBe(fils(0n));
  });
});
