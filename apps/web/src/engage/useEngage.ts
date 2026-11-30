import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { useToast } from "../ui/Toast";
import { viewerOf } from "./access";
import { engageView } from "./model";
import type { EngageAction } from "./state";
import { sayIn, type Say, type WordKey } from "./words";

/**
 * What every Engagement screen reads: the demo data, the picture (seed
 * plus what people did), who is looking, the words in the page's
 * language, and one way to act. An action goes through the demo's
 * reducer, so it is audited; the toast says what happened.
 */
export function useEngage() {
  const { data: d, state: s, dispatch } = useDemo();
  const { lang } = useLocale();
  const toast = useToast();
  const say = useMemo<Say>(() => sayIn(lang), [lang]);
  const view = useMemo(() => engageView(d, s), [d, s]);
  const viewer = useMemo(() => viewerOf(d, s), [d, s]);
  const nameOf = (id: string): string =>
    d.people.person(id)?.name[lang] ?? id;
  const act = (a: EngageAction, said: WordKey): void => {
    dispatch(a);
    toast.show(say(said));
  };
  return { d, s, view, viewer, say, lang, nameOf, act, dispatch,
    today: view.today };
}

export type Engage = ReturnType<typeof useEngage>;
