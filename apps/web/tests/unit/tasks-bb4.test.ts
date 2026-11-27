import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { waitingList } from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import {
  INITIAL,
  reduce,
  type Action,
  type DemoState,
  type Role,
} from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import { dueWords, phaseOf } from "../../src/tasks/model";

const d = buildDemoData();
const ROLES: Role[] = ["hr", "gm", "it", "manager", "employee"];
const as = (role: Role, more: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL, role, ...more });
const run = (s: DemoState, ...xs: Action[]): DemoState =>
  xs.reduce(reduce, s);
const openTasks = (s: DemoState): number =>
  inboxTasks(d, s).filter((x) => !x.done).length;
const waiting = (s: DemoState): number =>
  waitingList(d, s).length;

describe("the shared task list (bb4)", () => {
  it("leaves Home's counts at the start as they were", () => {
    expect(openTasks(as("hr"))).toBe(13);
    expect(openTasks(as("gm"))).toBe(9);
    expect(waiting(as("hr"))).toBe(4);
    for (const r of ROLES) {
      expect(as(r).tasksMade).toEqual([]);
    }
  });

  it("a task a manager gives lands in the assignee's To do and " +
    "notifications, never in Waiting for a decision", () => {
    const boss = personFor(d, "manager");
    const jose = personFor(d, "employee");
    const before = waiting(as("hr"));
    const s = run(as("manager"), { type: "task-assign", draft: {
      title: "Check the payments queue", assigneeId: jose,
      assignerId: boss, dueDate: "2026-10-28", linkedTo: { type: "goal",
        id: "goal-ops-1" }, createdBy: boss, createdOn: d.people.asOf,
      note: "" } });
    expect(s.tasksMade[0]?.id).toBe("task-new-1");
    const me = { ...s, role: "employee" as const };
    const row = inboxTasks(d, me).find((x) => x.id === "task-new-1");
    expect(row?.title).toBe("Check the payments queue");
    expect(row?.done).toBe(false);
    expect(row?.dueText).toBe("Due tomorrow");
    expect(inboxNotes(d, me).some((n) => n.id === "note-task-new-1" &&
      n.unread)).toBe(true);
    expect(waiting({ ...s, role: "hr" })).toBe(before);
    // The manager does not get their own task in their To do.
    expect(inboxTasks(d, s).some((x) => x.id === "task-new-1")).toBe(false);
    // Home's Mark done and the task list share one fact.
    const done = run(me, { type: "task-done", id: "task-new-1" });
    expect(inboxTasks(d, done).find((x) => x.id === "task-new-1")?.done)
      .toBe(true);
    const back = run(done, { type: "task-reopen", id: "task-new-1" });
    expect(back.tasksDone).not.toContain("task-new-1");
    const marked = run(me, { type: "task-mark-done", id: "task-new-1",
      by: jose, on: d.people.asOf });
    expect(marked.tasksDone).toContain("task-new-1");
    expect(marked.taskDoneBy["task-new-1"]?.by).toBe(jose);
  });

  it("comments and undo", () => {
    const boss = personFor(d, "manager");
    const s = run(as("manager"), { type: "task-assign", draft: {
      title: "A", assigneeId: "emp-018", assignerId: boss,
      dueDate: "2026-10-27", linkedTo: null, createdBy: boss,
      createdOn: "2026-10-27", note: "" } }, { type: "task-comment",
      taskId: "task-new-1", byId: boss, on: "2026-10-27", text: "Thanks" });
    expect(s.taskComments).toHaveLength(1);
    const gone = run(s, { type: "task-unassign", id: "task-new-1" });
    expect(gone.tasksMade).toEqual([]);
    expect(gone.taskComments).toEqual([]);
  });

  it("writes an audit line for each step", () => {
    const boss = personFor(d, "manager");
    const a: Action = { type: "task-assign", draft: { title: "B",
      assigneeId: "emp-017", assignerId: boss, dueDate: "2026-10-30",
      linkedTo: null, createdBy: boss, createdOn: "2026-10-27",
      note: "" } };
    expect(auditFor(a, as("manager"), d)?.action)
      .toBe("time.task-assigned");
  });

  it("words the phase and the due date", () => {
    expect(phaseOf("2026-10-26", "2026-10-27", false)).toBe("overdue");
    expect(phaseOf("2026-10-27", "2026-10-27", false)).toBe("due-today");
    expect(phaseOf("2026-11-02", "2026-10-27", false)).toBe("on-track");
    expect(phaseOf("2026-10-20", "2026-10-27", true)).toBe("done");
    expect(dueWords("2026-10-25", "2026-10-27")).toBe("2 days overdue");
    expect(dueWords("2026-11-03", "2026-10-27")).toBe("Due 3 Nov");
  });
});
