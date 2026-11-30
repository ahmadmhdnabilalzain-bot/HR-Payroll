import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { formatDate, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf } from "../payrun/flow/view";
import { mayView, mayWork, seatOfState, type Seat } from "./access";
import { UNITS, type Item, type UnitId } from "./model";
import type { StockAction } from "./state";
import { useWords, type Say } from "./words";
import { world } from "./world";

/** Everything a Stock screen reads, in one place. */
export function useStock() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say: Say = useWords();
  const me = meOf(data, state);
  const seat: Seat = seatOfState(state);
  const w = useMemo(() => world(state.stock), [state.stock]);
  const today = data.payCalendar().asOf;
  return {
    data, state, dispatch, lang, say, me, seat, w, today,
    allowed: mayView(seat), canWork: mayWork(seat),
    act: (a: StockAction): void => dispatch(a),
    day: (iso: string): string => iso === "" ? "" : formatDate(iso, lang),
    /** A count of units, in the page's digits. */
    num: (n: number): string => formatNumber(n, lang),
    /** An item's name in the page's language. */
    nameOf: (i: Item): string => lang === "ar" && i.nameAr !== ""
      ? i.nameAr : i.name,
    unitOf: (u: UnitId): string => {
      const x = UNITS.find((y) => y.id === u);
      return x === undefined ? u : lang === "ar" ? x.ar : x.en;
    },
    /** A person's name in the page's language. */
    who: (id: string): string => data.people.person(id)?.name[lang] ??
      say("who.team"),
  };
}

export type Stock = ReturnType<typeof useStock>;
