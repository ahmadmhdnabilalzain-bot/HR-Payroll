import { useDemo } from "../../demo/state";
import { useToast } from "../../ui/Toast";
import { viewerOf } from "./access";
import type { GovDraftEvent } from "./log";

type NoMeta<E> = E extends unknown ? Omit<E, "by" | "on"> : never;
export type GovMove = NoMeta<GovDraftEvent>;

/**
 * One way to change anything here: a step goes into the log as the
 * signed-in person on the demo's today, and the toast says so, with an
 * undo that takes the very same entry off (where the step may be taken
 * back: the binder's access log never is). Returns the entry's number.
 */
export function useGovDo(): (move: GovMove, said: string,
  undoable?: boolean) => number {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  return (move, said, undoable = true) => {
    const seq = state.nextGov;
    dispatch({ type: "gov-log", event: { ...move,
      by: viewerOf(data, state).me, on: data.people.asOf } as
      GovDraftEvent });
    if (undoable) {
      toast.show(said, () => dispatch({ type: "gov-unlog", seq }));
    } else {
      toast.show(said);
    }
    return seq;
  };
}
