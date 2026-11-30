import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf, stampNow } from "../payrun/flow/view";
import { rulesOf, uptimeOf, versionOf, viewOf, type MonStep } from "./model";
import { useSay } from "./words";

/** Everything a monitoring screen reads, in one place. */
export function useMon() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useSay();
  const me = meOf(data, state);
  const asOf = data.payCalendar().asOf;
  return {
    data, state, lang, say, me, asOf,
    /** Only the IT manager reads these pages. */
    work: state.role === "it" && !state.readOnly,
    view: viewOf(state.monLog, asOf),
    rules: rulesOf(state.monLog),
    version: versionOf(state.monLog),
    uptime: uptimeOf(asOf),
    add: (step: MonStep): void => dispatch({ type: "mon-log",
      event: { ...step, by: me, on: stampNow(data) } as never }),
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
    time: (iso: string): string => iso.slice(11, 16),
  };
}

export type Mon = ReturnType<typeof useMon>;
