import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf, stampNow } from "../payrun/flow/view";
import { tenantCompany } from "../tenant/company";
import { isGm, isHr, mayView } from "./access";
import type { BulkExitAction } from "./state";
import { useWords } from "./words";

/** Everything a bulk settlement screen reads, in one place. */
export function useBulk() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const company = useMemo(() => tenantCompany(), []);
  return {
    data, state, lang, say, company,
    me: meOf(data, state),
    allowed: mayView(state), hr: isHr(state), gm: isGm(state),
    act: (a: BulkExitAction): void => dispatch(a),
    stamp: (): string => stampNow(data),
    today: data.payCalendar().asOf,
    name: (id: string): string => data.employee(id).name[lang],
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
  };
}

export type Bulk = ReturnType<typeof useBulk>;
