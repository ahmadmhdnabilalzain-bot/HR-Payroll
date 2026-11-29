import { defineModule, slice } from "../kernel/define";
import {
  TASKS_INITIAL,
  type TasksAction,
  type TasksSlice,
  reduceTasks,
} from "../demo/tasks-state";
import { assignedNotes, swapNotes } from "./model";

declare module "../demo/state" {
  interface DemoState extends TasksSlice {}
  interface ActionMap { tasks: TasksAction }
}

export default defineModule({
  id: "tasks",
  slices: () => [
    slice<TasksAction>({ id: "tasks", initial: TASKS_INITIAL,
      types: {
        "swap-ask": true, "swap-ask-undo": true, "swap-decide": true,
        "swap-undecide": true, "task-assign": true, "task-comment": true,
        "task-mark-done": true, "task-reopen": true, "task-unassign": true,
        "task-uncomment": true,
      },
      reduce: reduceTasks }),
  ],
  notes: () => [
    { id: "tasks-assigned", place: "main",
      provide: (d, s) => assignedNotes(d, s) },
    { id: "tasks-swap", place: "main",
      provide: (d, s) => swapNotes(d, s) },
  ],
});
