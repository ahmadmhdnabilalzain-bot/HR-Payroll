import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { formatDate, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf } from "../payrun/flow/view";
import {
  mayEditSetup,
  mayPrice,
  mayView,
  mayWork,
  maySignOff,
  seatOfState,
  type Seat,
} from "./access";
import { CATEGORIES, type Product, type Sale } from "./model";
import type { PosAction } from "./state";
import { useWords, type Say } from "./words";
import { world } from "./world";

/** Everything a till screen reads, in one place. */
export function usePos() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say: Say = useWords();
  const me = meOf(data, state);
  const seat: Seat = seatOfState(state);
  const w = useMemo(() => world(state.pos), [state.pos]);
  const today = data.payCalendar().asOf;
  return {
    data, state, dispatch, lang, say, me, seat, w, today,
    allowed: mayView(seat), canWork: mayWork(seat),
    canPrice: mayPrice(seat), canSetup: mayEditSetup(seat),
    canSign: maySignOff(seat),
    act: (a: PosAction): void => dispatch(a),
    day: (iso: string): string => iso === "" ? "" : formatDate(iso, lang),
    num: (n: number): string => formatNumber(n, lang),
    /** A product's name in the page's language. */
    nameOf: (p: { name: string; nameAr: string }): string =>
      lang === "ar" && p.nameAr !== "" ? p.nameAr : p.name,
    catOf: (p: Product): string => {
      const c = CATEGORIES.find((x) => x.id === p.category);
      return c === undefined ? p.category : lang === "ar" ? c.ar : c.en;
    },
    /** A person's name in the page's language. */
    who: (id: string): string => id === "" ? "" :
      data.people.person(id)?.name[lang] ?? say("who.team"),
    /** Sales of today, not voided. */
    todays: (): Sale[] => w.sales.filter((x) => x.date === today &&
      x.void === null),
  };
}

export type Pos = ReturnType<typeof usePos>;
