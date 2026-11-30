import { reduceTasks } from "../demo/tasks-state";
import type { EffectDef } from "../kernel/define";
import { dayOf } from "./clock";
import type { DeskAction } from "./actions";
import { world } from "./world";

/**
 * A ticket handed to a task (task list, core): the helpdesk reducer
 * records the task id on the ticket; this step makes the task in the
 * shared list, once. If the task list were ever removed the ticket would
 * keep its note and nothing else would change.
 */
export const TASK_EFFECT: EffectDef = {
  id: "helpdesk-task", types: ["hd-handoff-task"],
  run(_prev, next, a) {
    const x = a as unknown as DeskAction;
    if (x.type !== "hd-handoff-task") return next;
    const t = world(next.helpdesk).tickets.find((y) => y.id === x.id);
    if (t === undefined || t.taskId === null) return next;
    if (next.tasksMade.some((m) => m.id === t.taskId)) return next;
    return reduceTasks(next, { type: "task-assign", draft: {
      title: `${t.ref}: ${x.title}`, assigneeId: x.assignee,
      assignerId: x.by, dueDate: x.due, linkedTo: null, createdBy: x.by,
      createdOn: dayOf(x.at), note: t.subject } });
  },
};
