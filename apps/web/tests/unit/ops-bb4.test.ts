import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { buildTimeSource } from "../../src/demo/data/time";
import {
  INITIAL,
  reduce,
  type DemoState,
  type Role,
} from "../../src/demo/state";
import { visibleIds } from "../../src/demo/time-off";
import { inboxNotes } from "../../src/home/inbox/model";
import {
  exceptionsToday,
  mondayOf,
  onShift,
  presenceRows,
  rosterIds,
  scheduleRows,
  swapsOf,
  tasksOf,
  teamToday,
} from "../../src/ops/model";

const t = buildTimeSource().data;
const d = buildDemoData();
const as = (role: Role, more: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL, role, ...more });
const seen = (role: Role) => new Set(visibleIds(d, as(role)));

/** The rows the screens show for a role, from the one team definition. */
const rowsOf = (role: Role) => presenceRows(d, as(role),
  rosterIds(d, as(role), seen(role)));

describe("attendance today (bb4)", () => {
  const rows = rowsOf("gm");
  const count = (p: string) => rows.filter((r) => r.presence === p).length;

  it("counts present, late, absent, on leave and remote", () => {
    // Was absent 1: emp-020 has no record and the day is not over at
    // the demo clock (07:55), so he is Not recorded, not Absent.
    expect([count("present"), count("late"), count("absent"),
      count("leave"), count("remote"), count("not-yet")])
      .toEqual([27, 2, 0, 0, 0, 1]);
  });

  it("lists the exceptions with the decision they need", () => {
    const x = exceptionsToday(t, rows, INITIAL);
    expect(x.map((e) => [e.kind, e.employeeId, e.page.join("/")]))
      .toEqual([
        ["late", "emp-012", "register/emp-012"],
        ["late", "emp-025", "register/emp-025"],
        ["missing", null, "punches"],
        ["overtime", "emp-018", "overtime/ot-7"],
      ]);
    const s = reduce(INITIAL, { type: "time-decide", id: "ot-7",
      verdict: "accept", by: "emp-016" });
    expect(exceptionsToday(t, rows, s).some((e) => e.kind === "overtime"))
      .toBe(false);
  });

  it("a manager sees only their direct reports, not themselves", () => {
    // Was emp-016 to emp-020: the manager is not a member of the team.
    const mine = rowsOf("manager").map((r) => r.id);
    expect(mine.sort()).toEqual(["emp-017", "emp-018", "emp-019",
      "emp-020"]);
  });
});

describe("schedules (bb4)", () => {
  it("weeks start on Monday; today's column is in the first week", () => {
    expect(mondayOf("2026-10-27")).toBe("2026-10-26");
    expect(mondayOf("2026-11-01")).toBe("2026-10-26");
    expect(onShift(t.schedule.rows, "2026-10-27")).toBe(30);
    expect(onShift(t.schedule.rows, "2026-10-31")).toBe(0);
  });

  it("a swap asked and accepted changes both people's day", () => {
    const s1 = reduce(as("employee"), { type: "swap-ask", draft: {
      kind: "swap", fromId: "emp-017", toId: "emp-019",
      date: "2026-10-28", deciderId: "emp-016", reason: "",
      on: "2026-10-27" } });
    const id = s1.swapsMade[0]!.id;
    expect(swapsOf(t, s1).find((x) => x.id === id)?.state).toBe("waiting");
    const s2 = reduce(s1, { type: "swap-decide", id, verdict: {
      verdict: "accept", by: "emp-016", on: "2026-10-27" } });
    const cell = (s: DemoState, who: string) => scheduleRows(t, s)
      .find((r) => r.employeeId === who)!.cells
      .find((c) => c.date === "2026-10-28")!;
    expect(cell(s1, "emp-017").kind).toBe("late");
    expect(cell(s2, "emp-017").kind).toBe("day");
    expect(cell(s2, "emp-019").kind).toBe("late");
    const s3 = reduce(s2, { type: "swap-undecide", id });
    expect(cell(s3, "emp-019").kind).toBe("day");
  });
});

describe("team today (bb4)", () => {
  it("the GM sees everyone, overdue first, with the next deadline", () => {
    const rows = teamToday(t, d, as("gm"), rosterIds(d, as("gm"),
      seen("gm")));
    expect(rows).toHaveLength(30);
    expect(rows[0]!.overdue).toBeGreaterThan(0);
    for (const r of rows) {
      expect(r.tasks.length).toBeGreaterThanOrEqual(3);
      if (r.next !== null) expect(r.next.phase).not.toBe("done");
    }
    const over = rows.map((r) => r.overdue);
    expect([...over].sort((a, b) => b - a)).toEqual(over);
  });

  it("a task given in the demo is on the board and on My tasks", () => {
    const s = reduce(as("manager"), { type: "task-assign", draft: {
      title: "Check the payments queue", assigneeId: "emp-017",
      assignerId: "emp-016", dueDate: "2026-10-26", linkedTo: null,
      createdBy: "emp-016", createdOn: "2026-10-27", note: "" } });
    const jose = tasksOf(t, s, new Set(["emp-017"]));
    expect(jose[0]?.title).toBe("Check the payments queue");
    expect(jose[0]?.phase).toBe("overdue");
    const done = reduce(s, { type: "task-done", id: "task-new-1" });
    expect(tasksOf(t, done, new Set(["emp-017"])).find((x) =>
      x.id === "task-new-1")?.phase).toBe("done");
  });

  it("a task link opens only for the people the viewer may see", () => {
    const gmTask = t.workTasks.find((x) => x.assigneeId === "emp-001")!;
    expect(tasksOf(t, INITIAL, new Set(["emp-017"])).some((x) =>
      x.id === gmTask.id)).toBe(false);
    expect(tasksOf(t, INITIAL, seen("manager")).some((x) =>
      x.id === gmTask.id)).toBe(false);
    expect(tasksOf(t, INITIAL, seen("gm")).some((x) =>
      x.id === gmTask.id)).toBe(true);
  });

  it("a swap asked in the demo notifies the deciding manager", () => {
    expect(inboxNotes(d, as("manager")).some((n) =>
      n.source.kind === "swap")).toBe(false);
    const s = reduce(as("employee"), { type: "swap-ask", draft: {
      kind: "swap", fromId: "emp-017", toId: "emp-019",
      date: "2026-10-28", deciderId: "emp-016", reason: "",
      on: "2026-10-27" } });
    const notes = inboxNotes(d, { ...s, role: "manager" });
    expect(notes.find((n) => n.source.kind === "swap")?.title)
      .toBe("Jose Reyes asked for a shift swap");
  });
});
