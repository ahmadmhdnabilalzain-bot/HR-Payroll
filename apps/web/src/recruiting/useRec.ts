import { useDemo } from "../demo/state";
import type { RecOp } from "../demo/recruiting-state";
import { personFor } from "../demo/time-off";
import { useToast } from "../ui/Toast";

/**
 * The one way a screen writes to the recruiting log: it dispatches the
 * step as the viewer's own role, says what happened and offers the undo.
 * `run` returns the number the first entry got (the id of what it made:
 * `rcand-<n>`, `rint-<n>`, `roffer-<n>`). Several steps in one tap
 * (`many`) get consecutive numbers and one undo.
 */
export function useRec() {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const me = personFor(data, state.role);
  const on = data.hiring.asOf;
  const send = (op: RecOp): void => dispatch({ type: "rec", op, by: me,
    role: state.role, on });
  const many = (items: { op: RecOp }[],
    say: string): number => {
    const first = state.nextRec;
    items.forEach((x) => send(x.op));
    toast.show(say, () => {
      items.forEach((_x, i) => send({ kind: "undo",
        of: first + items.length - 1 - i }));
    });
    return first;
  };
  const run = (op: RecOp, say: string): number => many([{ op }], say);
  return { me, on, role: state.role, run, many, undo: (seq: number) =>
    send({ kind: "undo", of: seq }), nextSeq: state.nextRec, data, state };
}
