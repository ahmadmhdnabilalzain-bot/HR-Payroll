import { describe, expect, it } from "vitest";
import type { SharedTask } from "../../src/demo/tasks-state";
import { withProjectTasks } from "../../src/ops/project-tasks";
import type { TaskView } from "../../src/ops/model";

const ASOF = "2026-11-01";
const ME = "emp-021";
const S = { tasksDone: [] as string[] };

const task = (over: Partial<SharedTask>): SharedTask => ({ id: "t1",
  title: "Draft the findings note", assigneeId: ME, assignerId: "emp-001",
  dueDate: "2026-11-06", status: "open",
  linkedTo: { type: "project", id: "pj-credit" }, createdBy: "emp-001",
  createdOn: "2026-10-01", note: "", ...over });

const row = (id: string, dueDate: string): TaskView => ({ id, title: id,
  assigneeId: ME, assignerId: "emp-001", dueDate, phase: "on-track",
  linkedTo: null, isNew: true, note: "" });

const PROJECT_TASKS: SharedTask[] = [
  task({ id: "p-mine", dueDate: "2026-11-06" }),
  task({ id: "p-late", dueDate: "2026-10-20" }),
  task({ id: "p-theirs", assigneeId: "emp-022" }),
  task({ id: "p-done", status: "done", dueDate: "2026-10-25" }),
  task({ id: "plain", linkedTo: null }),
];

describe("My tasks with the projects switch", () => {
  it("adds no project task while the projects switch is off", () => {
    const base = [row("w1", "2026-11-03")];
    const out = withProjectTasks(base, PROJECT_TASKS, S, ME, ASOF, false);
    expect(out).toEqual(base);
  });

  it("adds the project tasks given to me while the switch is on", () => {
    const out = withProjectTasks([row("w1", "2026-11-03")], PROJECT_TASKS,
      S, ME, ASOF, true);
    expect(out.map((x) => x.id).sort()).toEqual(["p-done", "p-late",
      "p-mine", "w1"]);
  });

  it("never adds another person's task or a task not linked to a project",
    () => {
      const out = withProjectTasks([], PROJECT_TASKS, S, ME, ASOF, true);
      expect(out.map((x) => x.id)).not.toContain("p-theirs");
      expect(out.map((x) => x.id)).not.toContain("plain");
    });

  it("gives each one its phase: overdue, on track or done", () => {
    const out = withProjectTasks([], PROJECT_TASKS, S, ME, ASOF, true);
    const phase = (id: string) => out.find((x) => x.id === id)?.phase;
    expect(phase("p-late")).toBe("overdue");
    expect(phase("p-mine")).toBe("on-track");
    expect(phase("p-done")).toBe("done");
  });

  it("counts a task done when the shared list says so", () => {
    const out = withProjectTasks([], PROJECT_TASKS, { tasksDone: ["p-mine"] },
      ME, ASOF, true);
    expect(out.find((x) => x.id === "p-mine")?.phase).toBe("done");
  });

  it("does not add a task twice when it is already in the list", () => {
    const out = withProjectTasks([row("p-mine", "2026-11-06")],
      PROJECT_TASKS, S, ME, ASOF, true);
    expect(out.filter((x) => x.id === "p-mine")).toHaveLength(1);
  });

  it("keeps the list in urgency order: overdue first", () => {
    const out = withProjectTasks([row("w1", "2026-11-03")], PROJECT_TASKS,
      S, ME, ASOF, true);
    expect(out[0]?.id).toBe("p-late");
  });
});
