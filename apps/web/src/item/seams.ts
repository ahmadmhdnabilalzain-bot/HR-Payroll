import type { ItemStepDraft } from "../demo/item-state";
import type { Action } from "../demo/state";

/**
 * Where an item page's next steps go. Each records an `item-step`
 * (History and the audit trail). Two are seams to other agents' work:
 *
 * - SEAM bb4 (shared task list, `task-assign` in demo/tasks-state.ts):
 *   once it lands, `assignTask` also dispatches
 *   `{ type: "task-assign", draft: { title, assigneeId: toId,
 *   assignerId: byId, dueDate: due, linkedTo, createdBy: byId,
 *   createdOn: on, note: text } }` so the task shows in the person's
 *   Home "To do".
 * - SEAM bb5 (messages): once it lands, `askPerson` opens an in-app
 *   thread with the person, its first message the question, linked to
 *   the item (`itemHref(type, id)`).
 *
 * Until then the step is kept on the item itself, so the demo works.
 */
type Dispatch = (a: Action) => void;

export function assignTask(dispatch: Dispatch, draft: ItemStepDraft): void {
  dispatch({ type: "item-step", draft: { ...draft, kind: "assign" } });
}

export function askPerson(dispatch: Dispatch, draft: ItemStepDraft): void {
  dispatch({ type: "item-step", draft: { ...draft, kind: "ask" } });
}

/** Remind, escalate, nudge and notes stay on the item. */
export function recordStep(dispatch: Dispatch, draft: ItemStepDraft):
  void {
  dispatch({ type: "item-step", draft });
}
