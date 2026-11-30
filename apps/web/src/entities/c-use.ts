import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf, stampNow } from "../payrun/flow/view";
import { accessOf } from "./access";
import { GROUP_EMPLOYEES, entityOf } from "./data";
import { useWords } from "./words";

/** Everything the Moves and Recharges screens read, in one place. */
export function useC() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const acc = accessOf(state);
  return {
    data, state, dispatch, lang, say,
    e: state.entities,
    office: acc.office,
    money: acc.money,
    /** The demo's today. */
    today: data.payCalendar().asOf,
    me: meOf(data, state),
    stamp: (): string => stampNow(data),
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
    entity: (id: string): string => entityOf(id)?.name[lang] ?? id,
    /** A person of the group, or of the bank, by name. */
    person: (id: string): string => {
      const g = GROUP_EMPLOYEES.find((x) => x.id === id);
      if (g !== undefined) return g.name[lang];
      return (data.people.person(id) ?? data.employee(id)).name[lang];
    },
  };
}

export type C = ReturnType<typeof useC>;
