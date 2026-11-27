import type { Issue } from "../demo/data/types";
import { nextItemStepId } from "../demo/item-state";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { issueItemId } from "./ids";
import { recordStep } from "./seams";

/**
 * "Nudge HR" on a pay-run issue HR owns: the GM asks where it stands
 * in the app (a History line and an audit entry), instead of a call.
 * Undo is in the toast.
 */
export function NudgeHr(p: { issue: Issue }) {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const hr = data.people.personas().hrId;
  const i = p.issue;
  const asOf = data.payCalendar().asOf;
  const nudge = (): void => {
    const id = nextItemStepId(state);
    recordStep(dispatch, { item: { type: "pay-issue", id: issueItemId(i) },
      kind: "nudge", toId: hr, byId: personFor(data, state.role),
      due: null, text: `Where does this stand? ${i.title.en}.`, on: asOf,
      personId: i.employeeId, label: i.title.en });
    toast.show(`Nudge sent to ${data.employee(hr).name.en}`,
      () => dispatch({ type: "item-step-undo", id }));
  };
  return (
    <button type="button" className={`${b.btn} ${b.quiet}`}
      onClick={nudge}>Nudge HR</button>
  );
}
