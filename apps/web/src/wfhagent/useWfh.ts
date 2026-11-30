import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { sessionOf } from "./state";

/** What every work-from-home agent screen reads: the slice, the
 * person signed in, the demo's date and their agent session. */
export function useWfh() {
  const { data, state, dispatch } = useDemo();
  const { t, lang } = useLocale();
  const me = personFor(data, state.role);
  const w = state.wfhAgent;
  return { data, state, dispatch, t, lang, me, w,
    asOf: data.payCalendar().asOf, session: sessionOf(w, me),
    readOnly: state.readOnly };
}
