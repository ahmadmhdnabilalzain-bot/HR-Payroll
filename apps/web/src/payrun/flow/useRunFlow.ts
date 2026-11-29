import { useDemo } from "../../demo/state";
import { formatDate, formatTime } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import type { RunFlowAction } from "./state";
import { runView, stampNow } from "./view";
import { useFlowWords } from "./words";

/** Everything a screen of the chain or the file's life reads. */
export function useRunFlow() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useFlowWords();
  const v = runView(data, state);
  return {
    data, state, v, say, lang,
    act: (a: RunFlowAction): void => dispatch(a),
    /** The demo's own clock now (the run's day, from 09:42). */
    stamp: (): string => stampNow(data),
    /** A person's name in the page's language ("" for nobody). */
    who: (id: string): string => id === "" ? say("who.nobody")
      : data.employee(id).name[lang],
    role: (id: string): string => id === "" ? ""
      : data.employee(id).role[lang],
    /** "27 October 2026 at 09:38", or the date alone. */
    when: (iso: string): string => iso.length > 10
      ? say("when", { date: formatDate(iso.slice(0, 10), lang),
        time: formatTime(iso, lang) }) : formatDate(iso, lang),
  };
}

export type RunFlowApi = ReturnType<typeof useRunFlow>;
