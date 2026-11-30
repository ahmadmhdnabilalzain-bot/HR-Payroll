import type { TimeData } from "../../demo/data/time-types";
import type { DeskCtx } from "../ctx";
import type { TrackerItem, WorkTrackerPort } from "./port";

/**
 * "This app's tasks": the demo company's own open tasks, read through
 * the same port. The team is the assignee's department; the assignee
 * himself or herself is dropped before the radar sees the item. Tasks
 * the radar's own "talk" step booked are left out (`skip`), so a
 * booked conversation is never matched against its own cause.
 */
export function ownTasks(c: DeskCtx, t: TimeData | null,
  skip: ReadonlySet<string>): WorkTrackerPort {
  const made = new Map<string, string>([
    ...(t?.workTasks ?? []).map((x): [string, string] =>
      [x.id, x.createdOn]),
    ...c.s.tasksMade.map((x): [string, string] => [x.id, x.createdOn])]);
  return {
    adapter: { id: "own-tasks", demo: false, asOf: c.asOf },
    label: { en: "This app's tasks", ar: "مهام هذا التطبيق" },
    items: (): readonly TrackerItem[] => c.tasks
      .filter((x) => !skip.has(x.id))
      .map((x): TrackerItem => ({ id: x.id, tracker: "Tasks",
        team: c.person(x.assigneeId)?.department.en ?? "",
        title: x.title, created: made.get(x.id) ?? c.asOf,
        status: x.phase === "done" ? "done" : "open" })),
  };
}
