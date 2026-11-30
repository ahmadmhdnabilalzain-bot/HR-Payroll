import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf } from "../payrun/flow/view";
import { mayView, seatOfState, type Seat } from "./access";
import { customersOf, salesOn } from "./ports";
import { whyNotDated } from "./rules";
import type { SubsAction } from "./state";
import { useWords, type Say } from "./words";
import { insight, plansOf } from "./world";

/** Everything a Subscriptions screen reads, in one place. */
export function useSubs() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say: Say = useWords();
  const me = meOf(data, state);
  const seat: Seat = seatOfState(state);
  const p = state.subs;
  const today = data.payCalendar().asOf;
  const plans = useMemo(() => plansOf(p), [p]);
  const tiles = useMemo(() => insight(p, today), [p, today]);
  return {
    data, state, dispatch, lang, say, me, seat, p, plans, tiles, today,
    allowed: mayView(seat),
    act: (a: SubsAction): void => dispatch(a),
    /** Sales invoicing on: customers come from its list. */
    salesOn: salesOn(),
    customers: customersOf(state),
    day: (iso: string | null): string => iso === null || iso === "" ? ""
      : formatDate(iso, lang),
    /** Why a step may not be dated on this day: a plain code, or "". */
    lockWhy: (date: string): string =>
      whyNotDated(state.ledgerLog, date) ?? "",
  };
}

export type Subs = ReturnType<typeof useSubs>;
