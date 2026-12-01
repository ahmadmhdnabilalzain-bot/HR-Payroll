import { describe, expect, it } from "vitest";
import {
  dayCapacity,
  leaveHalvesOn,
  weekCapacity,
  weekDays,
} from "../../src/projects/calc";

/** Monday to Friday of the week of 2 November 2026: five 8-hour days. */
const MON_FRI = weekDays("2026-11-02").slice(0, 5);
const SCHEDULED = 5 * 480;

interface Req { startDate: string; endDate: string; halves: number }

/** The week's capacity with these booked leave requests on it. */
function week(reqs: readonly Req[]) {
  return weekCapacity(MON_FRI.map((date) => ({ date, shiftMinutes: 480,
    workday: true,
    leaveHalves: reqs.reduce((n, r) => n + leaveHalvesOn(r, date), 0) })));
}

describe("leave in project capacity: full and half days", () => {
  it("a full day takes the whole shift off the week", () => {
    const w = week([{ startDate: "2026-11-04", endDate: "2026-11-04",
      halves: 2 }]);
    expect(w.leave).toBe(480);
    expect(w.capacity).toBe(SCHEDULED - 480);
  });

  it("a half day takes half the shift off that day only", () => {
    const req = { startDate: "2026-11-04", endDate: "2026-11-04",
      halves: 1 };
    expect(leaveHalvesOn(req, "2026-11-04")).toBe(1);
    expect(leaveHalvesOn(req, "2026-11-05")).toBe(0);
    const w = week([req]);
    expect(w.leave).toBe(240);
    expect(w.capacity).toBe(SCHEDULED - 240);
    expect(w.days.find((d) => d.date === "2026-11-04")?.capacity).toBe(240);
  });

  it("two half days in one week take one day between them", () => {
    const w = week([
      { startDate: "2026-11-02", endDate: "2026-11-02", halves: 1 },
      { startDate: "2026-11-05", endDate: "2026-11-05", halves: 1 },
    ]);
    expect(w.leave).toBe(480);
    expect(w.capacity).toBe(SCHEDULED - 480);
  });

  it("a week with no leave keeps its whole capacity", () => {
    const w = week([]);
    expect(w.leave).toBe(0);
    expect(w.capacity).toBe(SCHEDULED);
  });

  it("two requests on one day never take more than the shift", () => {
    const w = week([
      { startDate: "2026-11-03", endDate: "2026-11-03", halves: 2 },
      { startDate: "2026-11-03", endDate: "2026-11-03", halves: 1 },
    ]);
    expect(w.days.find((d) => d.date === "2026-11-03")).toEqual({
      date: "2026-11-03", scheduled: 480, leave: 480, capacity: 0 });
  });

  it("a request of several days counts each day in full", () => {
    const w = week([{ startDate: "2026-11-02", endDate: "2026-11-03",
      halves: 4 }]);
    expect(w.leave).toBe(960);
  });

  it("a half day on a day with no shift takes nothing off", () => {
    const d = dayCapacity({ date: "2026-11-07", shiftMinutes: 0,
      workday: false, leaveHalves: 1 });
    expect(d).toEqual({ date: "2026-11-07", scheduled: 0, leave: 0,
      capacity: 0 });
  });
});
