import { fils } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { formatDate, formatMoney } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf, stampNow } from "../payrun/flow/view";
import { useMaskText } from "../ui/mask";
import { useToast } from "../ui/Toast";
import type { HireCostAction, HireCostOp } from "./state";

type Bare<T> = T extends unknown ? Omit<T, "by" | "on"> : never;
import { useWords, type Key } from "./words";

/** Everything a cost of hire screen reads, in one place. */
export function useHc() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const toast = useToast();
  const mask = useMaskText();
  const me = meOf(data, state);
  const staff = state.role === "hr" || state.role === "gm";
  return {
    data, state, lang, say, hc: state.hireCost, me, staff,
    may: staff && !state.readOnly,
    /** Do one thing (the audit line is written by the module's audit). */
    run(op: Bare<HireCostOp>, said: Key): void {
      dispatch({ type: "hc", by: me, on: stampNow(data), ...op } as
        HireCostAction);
      toast.show(say(said));
    },
    /** An amount as text (masked while amounts are hidden). */
    money: (n: number): string =>
      mask(formatMoney(fils(BigInt(n)), lang)),
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
    who: (id: string): string => data.people.person(id)?.name[lang] ?? id,
  };
}

export type HcApi = ReturnType<typeof useHc>;
