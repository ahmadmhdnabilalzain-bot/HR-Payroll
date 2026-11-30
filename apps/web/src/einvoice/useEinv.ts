import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { mayView, seatOfState } from "../payables/access";
import { meOf } from "../payrun/flow/view";
import { runChecks, type Checked } from "./checks";
import { companyOf, docsOf } from "./docs";
import type { EinvDraft, EinvStep } from "./model";
import { useSay, type Say } from "./words";

export interface EinvApi {
  say: Say;
  lang: "en" | "ar";
  today: string;
  me: string;
  allowed: boolean;
  checked: Checked;
  log: readonly import("./model").EinvEntry[];
  who(id: string): string;
  day(iso: string): string;
  /** Writes one step to the log (who and when are filled in). */
  add(step: EinvStep): void;
}

/** Everything an e-invoicing screen reads, in one place. */
export function useEinv(): EinvApi {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useSay();
  const me = meOf(data, state);
  const today = data.payCalendar().asOf;
  const company = data.companyName.en;
  const checked = useMemo(() => runChecks(
    docsOf(state.payables, companyOf(company)), today),
  [state.payables, company, today]);
  return { say, lang, today, me, checked, log: state.einvoice.log,
    allowed: mayView(seatOfState(state)),
    who: (id) => data.people.person(id)?.name[lang] ?? say("x.who"),
    day: (iso) => iso === "" ? "" : formatDate(iso, lang),
    add: (step) => dispatch({ type: "einv-log",
      entry: { ...step, by: me, on: today } as EinvDraft }) };
}
