import { useDemo } from "../demo/state";
import { invertOps, type Op, type ShiftsAudit } from "../demo/shifts-state";
import { useToast } from "../ui/Toast";

/**
 * Dispatch a Shifts action with an exact undo on the toast. The undo
 * is worked out from the state as it is now; it is a new action with
 * its own audit line (the trail is append only).
 */
export function useShiftsAct(): (ops: Op[], a: ShiftsAudit, said: string)
  => void {
  const { state, dispatch } = useDemo();
  const toast = useToast();
  return (ops, a, said) => {
    const back = invertOps(state.shifts, ops);
    dispatch({ type: "sh-do", ops, audit: a });
    toast.show(said, () => dispatch({ type: "sh-do", ops: back,
      audit: { ...a, action: `${a.action}-undone`, summary:
        `{who} took back a step: ${a.summary.replace("{who} ", "")}` } }));
  };
}
