import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf, stampNow } from "../payrun/flow/view";
import { mayAsk, mayWork, seatOf, seesNames } from "./access";
import type { LoanAskAction } from "./state";
import { useWords } from "./words";

/** Everything a loan request screen reads, in one place. */
export function useLoan() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const names = seesNames(state);
  return {
    data, state, lang, say,
    policy: state.loanAsk.policy,
    me: meOf(data, state),
    seat: seatOf(state),
    work: mayWork(state),
    ask: mayAsk(state),
    act: (a: LoanAskAction): void => dispatch(a),
    stamp: (): string => stampNow(data),
    who: (id: string): string => data.employee(id).name[lang],
    /** The person who asked: named to HR, the General Manager and the
     * person themselves, not to the Finance seat. */
    person: (id: string): string => names || id === meOf(data, state)
      ? data.employee(id).name[lang] : say("who.hidden"),
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
  };
}

export type Loan = ReturnType<typeof useLoan>;
