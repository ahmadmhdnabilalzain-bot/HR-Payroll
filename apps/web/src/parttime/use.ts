import { useMemo } from "react";
import { fils } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { formatDate, formatMoney } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf, stampNow } from "../payrun/flow/view";
import { tenantCompany } from "../tenant/company";
import { useMaskText } from "../ui/mask";
import { useToast } from "../ui/Toast";
import type { PartTimeAction, PartTimeOp } from "./state";
import { useWords, type Key } from "./words";

type Bare<T> = T extends unknown ? Omit<T, "by" | "on"> : never;

/** Everything a part-time screen reads, in one place. */
export function usePt() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const toast = useToast();
  const mask = useMaskText();
  const me = meOf(data, state);
  const staff = state.role === "hr" || state.role === "gm";
  const emps = useMemo(() => tenantCompany().employees, []);
  return {
    data, state, lang, say, pt: state.partTime, me, staff, emps,
    asOf: data.payCalendar().asOf,
    may: staff && !state.readOnly,
    /** Do one thing (the audit line is written by the module's audit). */
    run(op: Bare<PartTimeOp>, said: Key): void {
      dispatch({ type: "pt", by: me, on: stampNow(data), ...op } as
        PartTimeAction);
      toast.show(say(said));
    },
    /** An amount as text (masked while amounts are hidden). */
    money: (n: bigint): string => mask(formatMoney(fils(n), lang)),
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
    name: (id: string): string => data.employee(id).name[lang],
    dept: (id: string): string => data.employee(id).department[lang],
  };
}

export type PtApi = ReturnType<typeof usePt>;
