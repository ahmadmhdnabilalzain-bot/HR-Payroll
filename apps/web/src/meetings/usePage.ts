import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf, stampNow } from "../payrun/flow/view";
import { mayOpenBrief, mayRead, mayWork } from "./access";
import type { Meeting } from "./model";
import type { MeetingAction } from "./state";
import { useWords } from "./words";

/** Everything the meeting page reads, in one place. */
export function usePage() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const me = meOf(data, state);
  return {
    data, state, dispatch, lang, say, me,
    today: data.people.asOf,
    act: (a: MeetingAction): void => dispatch(a),
    stamp: (): string => stampNow(data),
    name: (id: string): string => data.employee(id).name[lang],
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
    mayRead: (m: Meeting): boolean => mayRead(state, me, m),
    mayWork: (m: Meeting): boolean => mayWork(state, me, m),
    mayBrief: (id: string): boolean => mayOpenBrief(data, state, id),
  };
}

export type Page = ReturnType<typeof usePage>;
