import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { seatOfState, mayView, type Seat } from "./access";
import type { PayablesAction } from "./state";
import { useWords, type Say } from "./words";
import { reconcile, world } from "./world";

/** Everything a Payables screen reads, in one place. */
export function usePay() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say: Say = useWords();
  const me = personFor(data, state.role);
  const seat: Seat = seatOfState(state);
  const w = useMemo(() => world(state.payables), [state.payables]);
  const rec = useMemo(() => reconcile(w), [w]);
  const today = data.payCalendar().asOf;
  return {
    data, state, dispatch, lang, say, me, seat, w, rec, today,
    allowed: mayView(seat),
    act: (a: PayablesAction): void => dispatch(a),
    /** A person's name in the page's language. */
    who: (id: string | null): string => id === null ? "" :
      data.people.person(id)?.name[lang] ?? say("who.team"),
    day: (iso: string | null): string => iso === null || iso === "" ? ""
      : formatDate(iso, lang),
  };
}

export type Pay = ReturnType<typeof usePay>;
