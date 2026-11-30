import { fils } from "@payroll/engine";
import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { formatDate, formatMoney } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf } from "../payrun/flow/view";
import { useMaskText } from "../ui/mask";
import { mayManage, mayWork, mktAccess, seatOfState } from "./access";
import type { MktAction } from "./actions";
import { crmLeads, crmOn, crmPeople } from "./ports";
import { useWords } from "./words";
import { world } from "./world";

/**
 * Everything a Marketing screen reads, in one place: the state, the
 * world (seed rows in front of state rows), the CRM readings through
 * the port, the demo clock's day, the seat and what it may do. Screens
 * never read the clock: `today` is the demo's day (the AS_OF clock).
 */
export function useMarketing() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const mask = useMaskText();
  const me = meOf(data, state);
  const seat = seatOfState(state);
  const access = mktAccess(seat);
  const w = useMemo(() => world(state.marketing), [state.marketing]);
  const people = useMemo(() => crmPeople(state), [state]);
  const leads = useMemo(() => crmLeads(state), [state]);
  const today = data.payCalendar().asOf;
  return {
    data, state, dispatch, lang, say, me, seat, access, w, today,
    /** The CRM's people and lead states through the port (read only). */
    crmPeople: people, crmLeads: leads, crmOn: crmOn(),
    allowed: access !== "none", canWork: mayWork(access),
    canManage: mayManage(access),
    act: (a: MktAction): void => dispatch(a),
    who: (id: string | null): string => id === null || id === "" ? ""
      : data.people.person(id)?.name[lang] ?? say("core.who.unknown"),
    day: (iso: string | null): string => iso === null || iso === ""
      ? "" : formatDate(iso, lang),
    /** A record's name in the page's language (falls back to English). */
    name: (x: { name: string; nameAr: string }): string =>
      lang === "ar" && x.nameAr !== "" ? x.nameAr : x.name,
    title: (x: { title: string; titleAr: string }): string =>
      lang === "ar" && x.titleAr !== "" ? x.titleAr : x.title,
    /** Plain text for aria; masked while amounts are hidden. */
    money: (n: number): string => mask(formatMoney(fils(BigInt(n)), lang)),
  };
}

export type Mkt = ReturnType<typeof useMarketing>;
