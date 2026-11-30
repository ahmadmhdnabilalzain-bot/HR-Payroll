import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useToast } from "../ui/Toast";
import type { PostOp } from "./state";

/**
 * The one way a screen writes to the postings log: it dispatches the
 * step as the viewer's own role, on the demo's date, and says what
 * happened. The career page uses it too (no one is signed in there:
 * the step still carries a role, and its audit line names the page).
 */
export function usePost() {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const send = (op: PostOp, say?: string): void => {
    dispatch({ type: "postings", op, by: personFor(data, state.role),
      role: state.role, on: data.hiring.asOf });
    if (say !== undefined) toast.show(say);
  };
  return { data, state, send };
}
