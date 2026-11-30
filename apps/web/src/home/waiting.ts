import { waitingList } from "../demo/approvals";
import type { Approval, DemoData } from "../demo/data/types";
import type { HomeTask } from "../demo/data/home-types";
import type { DemoState } from "../demo/state";
import { hiringTasks } from "../people/hiring/model";

/** A sign-off that is an Inbox task (a hiring request, a budget
 * change), not an approval record. */
export type SignOffTask = HomeTask & { href: string };

/**
 * The General manager's hiring and budget sign-offs still open. They
 * are Inbox tasks, so they are counted with what waits for a decision
 * (the Inbox lists them; Home must say the same number). Nobody else
 * has any: HR's count is the approvals alone.
 */
export function signOffTasks(d: DemoData, s: DemoState): SignOffTask[] {
  if (s.role !== "gm") return [];
  return hiringTasks(d, s).filter((t) => (t.id.startsWith("hiring:signoff:")
    || t.id.startsWith("hiring:budget:")) && !s.tasksDone.includes(t.id));
}

/** What "Waiting for a decision" counts and lists: approvals, then the
 * sign-off tasks. One source for Home and the Inbox badge. */
export function waitingRows(d: DemoData, s: DemoState):
  { approvals: Approval[]; tasks: SignOffTask[]; total: number } {
  const approvals = waitingList(d, s);
  const tasks = signOffTasks(d, s);
  return { approvals, tasks, total: approvals.length + tasks.length };
}
