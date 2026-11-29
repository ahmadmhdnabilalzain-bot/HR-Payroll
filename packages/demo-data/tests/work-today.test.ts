import { describe, expect, it } from "vitest";
import {
  attendanceToday,
  buildDemoCompany,
  rosterPlan,
  staffSchedule,
  swapCells,
  workTasks,
} from "../src/index";

const c = buildDemoCompany();
const sc = staffSchedule(c);
const tasks = workTasks(c);
const active = c.employees.filter((e) => e.leavingDate === null);

describe("staff schedules (bb4)", () => {
  it("six weeks from Monday 26 October, drafts from 16 November", () => {
    expect(sc.weeks.map((w) => [w.from, w.status])).toEqual([
      ["2026-10-26", "published"], ["2026-11-02", "published"],
      ["2026-11-09", "published"], ["2026-11-16", "draft"],
      ["2026-11-23", "draft"], ["2026-11-30", "draft"]]);
    expect(sc.weeks[0]!.id).toBe("roster-2026-10-26");
    expect(sc.rows).toHaveLength(active.length);
    for (const r of sc.rows) expect(r.cells).toHaveLength(42);
  });

  it("is the same as the roster plan on the dates they share", () => {
    const plan = rosterPlan(c);
    for (const p of plan.rows) {
      const row = sc.rows.find((r) => r.employeeId === p.employeeId)!;
      for (const x of p.cells) {
        const y = row.cells.find((z) => z.date === x.date)!;
        const kind = y.kind === "off" ? "rest" : y.kind === "leave"
          ? "leave" : "shift";
        expect([p.employeeId, x.date, x.kind, x.shiftId])
          .toEqual([p.employeeId, x.date, kind, y.shiftId]);
      }
    }
  });

  it("weekends are off, leave blocks the day, National Day is a " +
    "holiday", () => {
    for (const r of sc.rows) {
      for (const x of r.cells) {
        const wd = new Date(`${x.date}T00:00:00Z`).getUTCDay();
        if (wd === 0 || wd === 6) expect(x.kind).toBe("off");
        if (x.date === "2026-12-02") {
          expect([x.kind, x.holiday]).toEqual(["holiday",
            "UAE National Day"]);
        }
      }
    }
    for (const l of c.leaveRequests.filter((x) => x.status !== "rejected"
      && x.startDate >= "2026-10-26" && x.startDate <= "2026-12-06")) {
      const row = sc.rows.find((r) => r.employeeId === l.employeeId)!;
      const cell = row.cells.find((x) => x.date === l.startDate)!;
      expect([l.id, cell.kind, cell.pending]).toEqual([l.id, "leave",
        l.status === "pending"]);
    }
  });

  it("up to today everyone is on the day shift (clock-ins at 08:00)",
    () => {
      for (const r of sc.rows) {
        for (const x of r.cells.filter((y) => y.date <= c.asOf &&
          y.kind !== "off")) {
          expect([r.employeeId, x.date, x.kind])
            .toEqual([r.employeeId, x.date, "day"]);
          expect(x.hours).toBe("08:00 to 17:00");
        }
      }
    });

  it("has late and night shifts, and applies the agreed cover", () => {
    const kinds = new Set(sc.rows.flatMap((r) => r.cells.map((x) =>
      x.kind)));
    expect([...kinds].sort()).toEqual(["day", "holiday", "late", "leave",
      "night", "off"]);
    const on = (id: string, date: string) => sc.rows.find((r) =>
      r.employeeId === id)!.cells.find((x) => x.date === date)!;
    expect(on("emp-031", "2026-10-30").kind).toBe("night");
    expect(on("emp-030", "2026-10-30").kind).toBe("day");
    expect(on("emp-018", "2026-10-29").kind).toBe("late");
    expect(sc.swaps.map((s) => [s.id, s.status])).toEqual([
      ["sw-1", "waiting"], ["sw-2", "accepted"]]);
    const swapped = swapCells(sc.rows, sc.swaps[0]!);
    expect(swapped.find((r) => r.employeeId === "emp-017")!.cells
      .find((x) => x.date === "2026-10-29")!.kind).toBe("late");
  });
});

describe("today's attendance (bb4)", () => {
  it("two are late and one has not clocked in", () => {
    const t = attendanceToday(c);
    expect([t.active, t.present, t.notRecorded]).toEqual([30, 29, 1]);
    const late = c.attendance.filter((d) => d.date === c.asOf &&
      d.clockIn !== null && d.clockIn.slice(11, 16) > "08:15")
      .map((d) => [d.employeeId, d.clockIn!.slice(11, 16)]);
    expect(late).toEqual([["emp-012", "08:34"], ["emp-025", "08:21"]]);
  });
});

describe("work tasks (bb4)", () => {
  it("3 to 5 tasks for each person, ids unique, fixed", () => {
    const ids = new Set(tasks.map((t) => t.id));
    expect(ids.size).toBe(tasks.length);
    for (const e of active) {
      const n = tasks.filter((t) => t.assigneeId === e.id).length;
      expect([e.id, n >= 3 && n <= 5]).toEqual([e.id, true]);
    }
    expect(workTasks(buildDemoCompany())).toEqual(tasks);
  });

  it("ties tasks to the job and links real goals", () => {
    const jose = tasks.filter((t) => t.assigneeId === "emp-017");
    expect(jose.map((t) => t.title)).toContain(
      "Reconcile yesterday's settlements");
    expect(tasks.some((t) => t.title.startsWith("AML review"))).toBe(true);
    for (const t of tasks.filter((x) => x.linkedTo?.type === "goal")) {
      expect([t.id, t.linkedTo!.label === ""]).toEqual([t.id, false]);
    }
  });

  it("has overdue, due today and later work; done only when past", () => {
    const open = tasks.filter((t) => t.status === "open");
    expect(open.some((t) => t.dueDate < c.asOf)).toBe(true);
    expect(open.some((t) => t.dueDate === c.asOf)).toBe(true);
    expect(open.some((t) => t.dueDate > c.asOf)).toBe(true);
    const done = tasks.filter((x) => x.status === "done");
    expect(done.length).toBeGreaterThan(0);
    for (const t of done) {
      expect(t.dueDate < c.asOf).toBe(true);
    }
  });

  it("no amounts or long numbers in the titles", () => {
    for (const t of tasks) expect(t.title).not.toMatch(/\d/);
  });
});
