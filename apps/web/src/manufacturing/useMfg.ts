import { useDemo } from "../demo/state";
import { formatDate, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf } from "../payrun/flow/view";
import { UNITS } from "../stock/model";
import { mayView, mayWork, seatOfState, type Seat } from "./access";
import type { MfgAction } from "./state";
import type { Part } from "./model";
import { useWords, type Say } from "./words";

/** Everything a Manufacturing screen reads, in one place. */
export function useMfg() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say: Say = useWords();
  const me = meOf(data, state);
  const seat: Seat = seatOfState(state);
  const today = data.payCalendar().asOf;
  return {
    data, state, dispatch, lang, say, me, seat, today, m: state.mfg,
    allowed: mayView(seat), canWork: mayWork(seat),
    act: (a: MfgAction): void => dispatch(a),
    day: (iso: string): string => iso === "" ? "" : formatDate(iso, lang),
    /** A count of units or minutes, in the page's digits. */
    num: (n: number): string => formatNumber(n, lang),
    /** A part's name in the page's language. */
    nameOf: (p: Pick<Part, "name" | "nameAr">): string =>
      lang === "ar" && p.nameAr !== "" ? p.nameAr : p.name,
    unitOf: (u: string): string => {
      const x = UNITS.find((y) => y.id === u);
      return x === undefined ? u : lang === "ar" ? x.ar : x.en;
    },
    /** Basis points as a percentage, in the page's digits. */
    pct: (bp: number): string => `${formatNumber(Math.round(bp / 100),
      lang)}%`,
  };
}

export type Mfg = ReturnType<typeof useMfg>;
