import { describe, expect, it } from "vitest";
import {
  activeIn,
  addDays,
  covers,
  dayCapacity,
  fitOf,
  hoursAgainstPlan,
  loadMinutes,
  mondayOf,
  overdueOf,
  phaseState,
  plannedMinutes,
  plannedToDate,
  progressOf,
  tasksInPhase,
  usedByPerson,
  usedMinutes,
  weekCapacity,
  weekDays,
  weeksFrom,
  weeksSpan,
} from "../../src/projects/calc";
import type { Assignment, HourEntry } from "../../src/projects/types";

const as = (over: Partial<Assignment> = {}): Assignment => ({ id: "a",
  projectId: "p", personId: "x", hoursPerWeek: 10, from: "2026-10-19",
  to: "2026-11-01", ...over });

const day = (date: string, shiftMinutes: number | null, workday = true,
  leaveHalves = 0) => ({ date, shiftMinutes, workday, leaveHalves });

describe("dates", () => {
  it("steps across months and finds the Monday", () => {
    expect(addDays("2026-10-30", 3)).toBe("2026-11-02");
    expect(addDays("2026-11-02", -3)).toBe("2026-10-30");
    expect(mondayOf("2026-10-27")).toBe("2026-10-26");
    expect(mondayOf("2026-11-01")).toBe("2026-10-26");
    expect(weekDays("2026-10-26")).toHaveLength(7);
    expect(weeksFrom("2026-10-27", 3)).toEqual(["2026-10-26",
      "2026-11-02", "2026-11-09"]);
  });
});

describe("capacity", () => {
  it("is the shift hours less the leave signed off", () => {
    const week = weekCapacity([
      day("2026-11-02", 480), day("2026-11-03", 480),
      day("2026-11-04", 480, true, 2), day("2026-11-05", 600),
      day("2026-11-06", 480), day("2026-11-07", 0, false),
      day("2026-11-08", 0, false)]);
    expect(week.scheduled).toBe(2520);
    expect(week.leave).toBe(480);
    expect(week.capacity).toBe(2040);
  });

  it("uses a standard 8-hour day where no roster covers the date", () => {
    expect(dayCapacity(day("2026-10-26", null)).scheduled).toBe(480);
    expect(dayCapacity(day("2026-10-31", null, false)).scheduled).toBe(0);
  });

  it("takes no leave off a day with no shift", () => {
    const d = dayCapacity(day("2026-11-07", 0, false, 2));
    expect(d).toEqual({ date: "2026-11-07", scheduled: 0, leave: 0,
      capacity: 0 });
  });

  it("reads leave ranges as inclusive", () => {
    const r = [{ start: "2026-11-02", end: "2026-11-04" }];
    expect(covers(r, "2026-11-02")).toBe(true);
    expect(covers(r, "2026-11-04")).toBe(true);
    expect(covers(r, "2026-11-05")).toBe(false);
  });
});

describe("load and fit", () => {
  it("adds the weekly hours of the plans on in that week", () => {
    const list = [as(), as({ id: "b", projectId: "q", hoursPerWeek: 5,
      from: "2026-11-02", to: "2026-11-30" }),
    as({ id: "c", personId: "y", hoursPerWeek: 40 })];
    expect(loadMinutes(list, "x", "2026-10-26")).toBe(600);
    expect(loadMinutes(list, "x", "2026-10-19")).toBe(600);
    expect(loadMinutes(list, "x", "2026-11-02")).toBe(300);
    expect(loadMinutes(list, "x", "2026-11-09")).toBe(300);
    expect(loadMinutes(list, "x", "2026-12-07")).toBe(0);
    expect(activeIn(as(), "2026-10-26")).toBe(true);
    expect(activeIn(as(), "2026-11-02")).toBe(false);
    expect(activeIn(as(), "2026-10-12")).toBe(false);
  });

  it("calls a week over, fit, under or away", () => {
    expect(fitOf(2641, 2400)).toBe("over");
    expect(fitOf(2400, 2400)).toBe("fit");
    expect(fitOf(1920, 2400)).toBe("fit");
    expect(fitOf(1919, 2400)).toBe("under");
    expect(fitOf(0, 2400)).toBe("under");
    expect(fitOf(0, 0)).toBe("away");
    expect(fitOf(60, 0)).toBe("over");
  });
});

describe("planned and used hours", () => {
  it("counts every calendar week a span touches", () => {
    expect(weeksSpan({ from: "2026-10-19", to: "2026-11-01" })).toBe(2);
    expect(weeksSpan({ from: "2026-10-21", to: "2026-10-22" })).toBe(1);
    expect(weeksSpan({ from: "2026-10-28", to: "2026-11-02" })).toBe(2);
    expect(weeksSpan({ from: "2026-11-02", to: "2026-10-28" })).toBe(0);
    expect(plannedMinutes([as(), as({ hoursPerWeek: 5 })])).toBe(1800);
  });

  it("plans to date only the weeks so far", () => {
    const a = as({ from: "2026-10-05", to: "2026-12-04" });
    expect(plannedToDate([a], "2026-10-27")).toBe(4 * 600);
    expect(plannedToDate([a], "2026-09-01")).toBe(0);
    expect(plannedToDate([a], "2027-01-01")).toBe(9 * 600);
  });

  const entries: HourEntry[] = [
    { employeeId: "x", projectId: "bp", date: "2026-10-05", minutes: 300 },
    { employeeId: "x", projectId: "bp", date: "2026-10-20", minutes: 120 },
    { employeeId: "y", projectId: "bp", date: "2026-10-21", minutes: 60 },
    { employeeId: "y", projectId: "bp", date: "2026-11-02", minutes: 999 },
    { employeeId: "y", projectId: "other", date: "2026-10-21",
      minutes: 777 }];

  it("counts the hours logged to the linked billing project to date", () => {
    expect(usedMinutes(entries, "bp", "2026-10-27")).toBe(480);
    expect(usedMinutes(entries, null, "2026-10-27")).toBe(0);
    expect(usedByPerson(entries, "bp", "2026-10-27")).toEqual([
      { employeeId: "x", minutes: 420 }, { employeeId: "y", minutes: 60 }]);
  });

  it("says whether the hours are within, ahead of or over the plan", () => {
    const plan = [as({ from: "2026-10-05", to: "2026-11-27",
      hoursPerWeek: 10 })];
    const at = (e: HourEntry[]) => hoursAgainstPlan(plan, e, "bp",
      "2026-10-27");
    expect(at(entries).planned).toBe(4800);
    expect(at(entries).toDate).toBe(2400);
    expect(at(entries).state).toBe("within");
    expect(at(entries).pct).toBe(10);
    const more = [...entries, { employeeId: "x", projectId: "bp",
      date: "2026-10-26", minutes: 2000 }];
    expect(at(more).state).toBe("ahead");
    const way = [...more, { employeeId: "x", projectId: "bp",
      date: "2026-10-27", minutes: 2500 }];
    expect(at(way).state).toBe("over");
    expect(hoursAgainstPlan(plan, entries, null, "2026-10-27").state)
      .toBe("untracked");
    expect(hoursAgainstPlan([], entries, "bp", "2026-10-27").state)
      .toBe("none");
  });
});

describe("tasks", () => {
  const tasks = [
    { id: "1", dueDate: "2026-10-10", done: true },
    { id: "2", dueDate: "2026-10-20", done: false },
    { id: "3", dueDate: "2026-10-27", done: false },
    { id: "4", dueDate: "2026-11-05", done: false }];

  it("works progress as done over set, in whole per cent", () => {
    expect(progressOf(tasks)).toEqual({ done: 1, total: 4, pct: 25 });
    expect(progressOf([])).toEqual({ done: 0, total: 0, pct: 0 });
    expect(progressOf([{ done: true }, { done: false }, { done: false }])
      .pct).toBe(33);
    expect(progressOf([{ done: true }, { done: true }, { done: false }])
      .pct).toBe(67);
  });

  it("finds overdue tasks: open and due before today", () => {
    expect(overdueOf(tasks, "2026-10-27").map((t) => t.id)).toEqual(["2"]);
    expect(overdueOf(tasks, "2026-10-28").map((t) => t.id))
      .toEqual(["2", "3"]);
  });

  it("puts a task in the phase its due date falls in", () => {
    const ph = { start: "2026-10-15", end: "2026-10-31" };
    expect(tasksInPhase(tasks, ph).map((t) => t.id)).toEqual(["2", "3"]);
    expect(phaseState(ph, "2026-10-14")).toBe("upcoming");
    expect(phaseState(ph, "2026-10-27")).toBe("current");
    expect(phaseState(ph, "2026-11-01")).toBe("past");
  });
});
