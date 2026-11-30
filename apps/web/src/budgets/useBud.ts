import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { meOf } from "../payrun/flow/view";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { accountOf } from "../ledger/accounts";
import { mayView, mayViewPayCost, seatOfState, type Seat } from "./access";
import { costCentres, type CostCentre } from "./chart";
import type { BudgetsAction } from "./state";
import { useWords, type Say } from "./words";
import { world } from "./world";

/** Everything a Budgets screen reads, in one place. */
export function useBud() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say: Say = useWords();
  const me = meOf(data, state);
  const seat: Seat = seatOfState(state);
  const w = useMemo(() => world(state.budgets), [state.budgets]);
  const ccs = useMemo<CostCentre[]>(() => costCentres(data), [data]);
  const today = data.payCalendar().asOf;
  return {
    data, state, dispatch, lang, say, me, seat, w, ccs, today,
    year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) - 1,
    allowed: mayView(seat), payOk: mayViewPayCost(seat),
    act: (a: BudgetsAction): void => dispatch(a),
    /** A person's name in the page's language. */
    who: (id: string | null): string => id === null ? "" :
      data.people.person(id)?.name[lang] ?? say("who.team"),
    day: (iso: string | null): string => iso === null || iso === "" ? ""
      : formatDate(iso, lang),
    /** A cost centre's name in the page's language. */
    ccName: (key: string): string => {
      const c = ccs.find((x) => x.key === key);
      return c === undefined ? key : lang === "ar" ? c.ar : c.en;
    },
    /** "5010 Salaries": the code always with its words. */
    acctName: (code: string): string => {
      const a = accountOf(code);
      return a === undefined ? code
        : `${code} ${lang === "ar" ? a.nameAr : a.name}`;
    },
  };
}

export type Bud = ReturnType<typeof useBud>;
