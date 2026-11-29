import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf, stampNow } from "../payrun/flow/view";
import { seesNames, mayView, seatOf } from "./access";
import type { OtherAction } from "./state";
import { useWords } from "./words";

/** Everything an Other payments screen reads, in one place. */
export function useOther() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const names = seesNames(state);
  return {
    data, state, dispatch, lang, say, names,
    me: meOf(data, state),
    seat: seatOf(state),
    allowed: mayView(state),
    act: (a: OtherAction): void => dispatch(a),
    stamp: (): string => stampNow(data),
    /** A person who acted: always named. */
    who: (id: string): string => data.employee(id).name[lang],
    /** The person paid: named only to HR and the General Manager. */
    payee: (id: string): string => names ? data.employee(id).name[lang]
      : say("who.hidden"),
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
  };
}

export type Other = ReturnType<typeof useOther>;
