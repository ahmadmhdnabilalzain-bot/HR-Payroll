import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { meOf, stampNow } from "../payrun/flow/view";
import { accessOf } from "./access";
import { GROUP_EMPLOYEES } from "./data";
import { withSeed } from "./seed";
import { useWords } from "./words";
import type { EntitiesAction } from "./state";

/** Everything the rates, pay and ledger screens read, in one place. */
export function useFx() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const me = meOf(data, state);
  // The seeded recharges (seed.ts) ahead of the session's.
  const es = useMemo(() => withSeed(state.entities), [state.entities]);
  const name = (id: string): string => {
    const g = GROUP_EMPLOYEES.find((x) => x.id === id);
    if (g !== undefined) return g.name[lang];
    try { return data.employee(id).name[lang]; } catch { return id; }
  };
  return {
    state, es, lang, say, name,
    access: accessOf(state), me,
    today: stampNow(data).slice(0, 10),
    stamp: (): string => stampNow(data),
    act: (a: EntitiesAction): void => dispatch(a),
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
  };
}

export type Fx = ReturnType<typeof useFx>;
