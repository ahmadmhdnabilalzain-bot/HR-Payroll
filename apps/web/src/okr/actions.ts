import type { OkrDraftEvent } from "../demo/okr-state";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useToast } from "../ui/Toast";

type NoMeta<E> = E extends unknown ? Omit<E, "by" | "on"> : never;
export type OkrMove = NoMeta<OkrDraftEvent>;

/**
 * One way to change the OKRs: a step goes into the log as the signed-in
 * person on the demo's today, and the toast says so with an undo that
 * takes the very same entry off again. Returns the entry's number.
 */
export function useOkrDo(): (move: OkrMove, said: string) => number {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  return (move, said) => {
    const seq = state.nextOkr;
    dispatch({ type: "okr-log", event: { ...move,
      by: personFor(data, state.role), on: data.people.asOf } as
      OkrDraftEvent });
    toast.show(said, () => dispatch({ type: "okr-unlog", seq }));
    return seq;
  };
}
