import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";

/** What every location-trail screen reads: the slice, the person
 * signed in, and the demo's date (the demo clock; never the device's). */
export function useTrail() {
  const { data, state, dispatch } = useDemo();
  const { t, lang } = useLocale();
  const me = state.meId ?? personFor(data, state.role);
  return { data, state, dispatch, t, lang, me, w: state.locTrail,
    date: data.payCalendar().asOf, readOnly: state.readOnly };
}
