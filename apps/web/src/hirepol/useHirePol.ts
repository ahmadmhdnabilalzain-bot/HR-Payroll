import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { seatOfSession } from "../payrun/flow/model";
import { meOf, stampNow } from "../payrun/flow/view";
import type { HirePolAction } from "./state";
import { useWords } from "./words";

/** Everything a hiring-settings screen reads, in one place. */
export function useHirePol() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  return {
    data, state, dispatch, lang, say, pol: state.hirePol,
    me: meOf(data, state),
    seat: seatOfSession(state),
    act: (a: HirePolAction): void => dispatch(a),
    stamp: (): string => stampNow(data),
    who: (id: string): string => data.employee(id).name[lang],
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
  };
}

export type HirePolApi = ReturnType<typeof useHirePol>;
