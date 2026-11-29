import { useMemo } from "react";
import { decidesProposals, isHr, isOffice, type Who }
  from "../intel/workforce/access";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { useToast } from "../ui/Toast";
import { recordsOf } from "./model";
import type { EmiratiOp } from "./state";
import { useWords, type WordKey } from "./words";

/**
 * What every screen of the Emirati records reads: the people with their
 * records, the company record, who is looking and one way to change
 * things (a step goes through the demo's reducer, so it is audited, and
 * the toast says what happened). Nothing here edits the workforce data.
 */
export function useEmirati() {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const say = useWords();
  const { lang } = useLocale();
  const who: Who = { role: state.role, readOnly: state.readOnly };
  const seed = data.workforce.seed;
  const em = state.emirati;
  const recs = useMemo(() => recordsOf(seed.people, em),
    [seed.people, em]);
  const actor = personFor(data, state.role);
  const run = (op: EmiratiOp, said: WordKey): void => {
    dispatch({ type: "emirati", ...op });
    toast.show(say(said));
  };
  const nameOf = (id: string): string => {
    const p = data.people.person(id);
    return p === null ? id : p.name[lang];
  };
  return { data, seed, asOf: seed.asOf, state, em, recs, who, actor, run,
    say, lang, nameOf, office: isOffice(who), hr: isHr(who),
    signs: decidesProposals(who) };
}
