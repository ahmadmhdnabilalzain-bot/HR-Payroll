import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf, stampNow } from "../payrun/flow/view";
import { tenantCompany } from "../tenant/company";
import { amountsHidden } from "../ui/mask";
import type { PayHistAction } from "./state";
import { useWords } from "./words";

/** Everything a salary history or bank record screen reads. */
export function useHist() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const company = useMemo(() => tenantCompany(), []);
  const open = !state.readOnly && (state.role === "hr" ||
    state.role === "gm");
  return {
    data, state, lang, say, company,
    me: meOf(data, state),
    allowed: open, hr: open && state.role === "hr",
    hidden: amountsHidden(state),
    act: (a: PayHistAction): void => dispatch(a),
    stamp: (): string => stampNow(data),
    today: data.payCalendar().asOf,
    name: (id: string): string => data.employee(id).name[lang],
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
  };
}

export type Hist = ReturnType<typeof useHist>;
