import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { meOf } from "../payrun/flow/view";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { world as payWorld } from "../payables/world";
import type { World } from "../payables/model";
import { signRole, seatOfState, mayBuy, mayMatch, mayRaise, maySetUp,
  mayView } from "./access";
import { payablesPort } from "./ports";
import type { PurchaseAction } from "./state";
import { useWords, type Say } from "./words";

/** Everything a Purchase screen reads, in one place. */
export function usePur() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say: Say = useWords();
  const me = meOf(data, state);
  const seat = seatOfState(state);
  const p = state.purchase;
  const port = payablesPort();
  /** Payables' world, or null when Payables is off (port fallback). */
  const pay: World | null = useMemo(() => port.available
    ? payWorld(state.payables) : null, [port.available, state.payables]);
  const today = data.payCalendar().asOf;
  const centres = useMemo(() => data.team.costCentres().map((c) =>
    ({ id: c.code, name: c.departmentText })), [data]);
  return {
    data, state, dispatch, lang, say, me, seat, p, pay, today, centres,
    allowed: mayView(seat),
    can: { raise: mayRaise(seat), buy: mayBuy(seat),
      match: mayMatch(seat), setUp: maySetUp(seat) },
    signRole: signRole(seat),
    act: (a: PurchaseAction): void => dispatch(a),
    /** A person's name in the page's language. */
    who: (id: string | null): string => id === null ? "" :
      data.people.person(id)?.name[lang] ?? say("who.team"),
    day: (iso: string | null): string => iso === null || iso === "" ? ""
      : formatDate(iso, lang),
    /** A supplier's name (Payables' master), "" when unknown. */
    supplier: (id: string): string => pay?.suppliers.find((x) =>
      x.id === id)?.name ?? "",
    centre: (id: string): string => centres.find((c) => c.id === id)
      ?.name ?? id,
  };
}

export type Pur = ReturnType<typeof usePur>;
