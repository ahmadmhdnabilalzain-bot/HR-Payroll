import type { DemoState } from "../demo/state";
import type { SharedTask } from "../demo/tasks-state";
import { isDone, phaseOf } from "../tasks/model";
import { byUrgency, type TaskView } from "./model";

/**
 * The projects' tasks on "My tasks" (pure). The caller reads the
 * projects switch and passes it as `on`: with it off the list comes
 * back as it was, with no project task added. A project task already in
 * the list (by id) is not added twice. Sorted as the list is: overdue
 * first.
 */
export function withProjectTasks(rows: readonly TaskView[],
  projectTasks: readonly SharedTask[], s: Pick<DemoState, "tasksDone">,
  me: string, asOf: string, on: boolean): TaskView[] {
  if (!on) return [...rows];
  const have = new Set(rows.map((r) => r.id));
  const extra: TaskView[] = projectTasks.filter((t) =>
    t.linkedTo?.type === "project" && t.assigneeId === me &&
    !have.has(t.id)).map((t) => ({ id: t.id, title: t.title,
    assigneeId: t.assigneeId, assignerId: t.assignerId,
    dueDate: t.dueDate, phase: phaseOf(t.dueDate, asOf, isDone(s, t)),
    linkedTo: t.linkedTo === null ? null : { ...t.linkedTo, label: "" },
    isNew: false, note: t.note }));
  return [...rows, ...extra].sort(byUrgency);
}
