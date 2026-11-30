import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey, Vars } from "../i18n/t";
import { useToast } from "../ui/Toast";
import type { LearnDraft } from "./state";

type NoMeta<E> = E extends unknown ? Omit<E, "by" | "on"> : never;
export type LearnMove = NoMeta<LearnDraft>;

/**
 * One way to change Learning: a step goes into the log as the signed-in
 * person on the demo's today, and the toast says so with an undo that
 * takes the very same entry off again. Returns the entry's number.
 */
export function useLearnDo(): (move: LearnMove, said: MessageKey,
  vars?: Vars) => number {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const { t } = useLocale();
  return (move, said, vars) => {
    const seq = state.nextLearn;
    dispatch({ type: "learn-log", event: { ...move,
      by: state.meId ?? personFor(data, state.role),
      on: data.people.asOf } as LearnDraft });
    toast.show(t(said, vars), () => dispatch({ type: "learn-unlog", seq }));
    return seq;
  };
}
