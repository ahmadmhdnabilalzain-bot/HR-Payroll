import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { meOf } from "../payrun/flow/view";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { seatOfState, mayView, type Seat } from "./access";
import { matchStatement } from "./match";
import { whyNotDated } from "./rules";
import type { SalesAction } from "./state";
import { useWords, type Say, type WordKey } from "./words";
import { world } from "./world";

/** Everything a Sales screen reads, in one place. */
export function useSales() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say: Say = useWords();
  const me = meOf(data, state);
  const seat: Seat = seatOfState(state);
  const w = useMemo(() => world(state.sales), [state.sales]);
  const match = useMemo(() => matchStatement(w), [w]);
  const today = data.payCalendar().asOf;
  return {
    data, state, dispatch, lang, say, me, seat, w, match, today,
    allowed: mayView(seat),
    act: (a: SalesAction): void => dispatch(a),
    /** A person's name in the page's language. */
    who: (id: string | null): string => id === null ? "" :
      data.people.person(id)?.name[lang] ?? say("who.team"),
    day: (iso: string | null): string => iso === null || iso === "" ? ""
      : formatDate(iso, lang),
    /** Why a step may not be dated on this day, in words, or "". */
    lockWhy: (date: string): string => {
      const why = whyNotDated(state.ledgerLog, date);
      return why === null ? "" : say(`lock.${why === "closed-month" ||
        why === "soft-closed-month" || why === "bad-date" ? why
        : "no-open-month"}` as WordKey);
    },
  };
}

export type Sales = ReturnType<typeof useSales>;
