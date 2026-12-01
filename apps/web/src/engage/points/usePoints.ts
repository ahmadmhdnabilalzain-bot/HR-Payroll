import { useMemo } from "react";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import { useToast } from "../../ui/Toast";
import type { PointsAction, PointsSlice } from "./state";
import type { PointsData } from "./types";
import { sayPoint, type PointWord, type SayPoint } from "./words";

/**
 * What every points screen reads: the demo data, the points state, who
 * is looking, the words in the page's language, and one way to act. An
 * action goes through the demo's reducer; the toast says what happened.
 * `today` is the demo's own date, never the machine's clock.
 */
export function usePoints() {
  const { data: d, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const toast = useToast();
  const s = state as typeof state & PointsSlice;
  const pts: PointsData = s.xpoints;
  const say: SayPoint = useMemo(() => sayPoint(lang), [lang]);
  const me = personFor(d, s.role);
  const nameOf = (id: string): string =>
    d.people.person(id)?.name[lang] ?? id;
  const act = (a: PointsAction, said: PointWord): void => {
    dispatch(a);
    toast.show(say(said));
  };
  return { d, s, pts, me, lang, say, nameOf, act, today: d.people.asOf,
    canAct: !s.readOnly, role: s.role };
}

export type Points = ReturnType<typeof usePoints>;
