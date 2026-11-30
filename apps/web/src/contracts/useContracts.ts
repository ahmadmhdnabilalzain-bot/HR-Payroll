import { fils } from "@payroll/engine";
import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { formatDate, formatMoney, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf } from "../payrun/flow/view";
import { tenantConfig } from "../tenant/tenant";
import { useMaskText } from "../ui/mask";
import { accessOf, mayView, mayWork, seatOfState, type Seat } from "./access";
import type { Contract } from "./model";
import type { PortHost } from "./ports";
import type { ContractsAction } from "./state";
import { useWords, type Say } from "./words";
import { countsOf, readable, statusOf } from "./world";

/** Everything a Contracts screen reads, in one place. Screens never read
 * the clock: `today` is the demo's day (the AS_OF clock). */
export function useContracts() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say: Say = useWords();
  const mask = useMaskText();
  const me = meOf(data, state);
  const seat: Seat = seatOfState(state);
  const st = state.contracts;
  const today = data.payCalendar().asOf;
  const list = useMemo(() => readable(st, seat, me),
    [st, seat.role, seat.readOnly, me]);
  const counts = useMemo(() => countsOf(st, list, today), [st, list, today]);
  const host: PortHost = { d: data, s: state };
  return {
    data, state, dispatch, lang, say, me, seat, st, today, list, counts,
    host, settings: st.settings, access: accessOf(seat),
    allowed: mayView(seat), canWork: mayWork(seat),
    act: (a: ContractsAction): void => dispatch(a),
    status: (c: Contract): ReturnType<typeof statusOf> =>
      statusOf(c, today, st.settings.expiryLeadDays),
    day: (iso: string): string => iso === "" ? "" : formatDate(iso, lang),
    num: (n: number): string => formatNumber(n, lang),
    /** Our side: the written name, or the tenant's own name. */
    own: (c: Contract): string => c.ownParty !== "" ? c.ownParty
      : lang === "ar" && tenantConfig().identity.nameAr ?
        tenantConfig().identity.nameAr! : tenantConfig().identity.name,
    title: (c: Contract): string => lang === "ar" && c.titleAr !== ""
      ? c.titleAr : c.titleEn,
    /** A person's name in the page's language. */
    who: (id: string): string => data.people.person(id)?.name[lang] ??
      say("who.unknown"),
    /** Plain text for aria; masked while amounts are hidden. */
    money: (n: number): string => mask(formatMoney(fils(BigInt(n)), lang)),
  };
}

export type Contracts = ReturnType<typeof useContracts>;
