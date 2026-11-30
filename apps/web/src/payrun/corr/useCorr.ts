import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { createT, errorText } from "../../i18n/t";
import { stampNow, runView } from "../flow/view";
import type { Correction, Why } from "./model";
import type { PayCorrAction } from "./state";
import { useCorrWords } from "./words";

/** Everything a screen of the corrections reads and does. */
export function useCorr() {
  const { data, state, dispatch } = useDemo();
  const { lang, t } = useLocale();
  const say = useCorrWords();
  const v = runView(data, state);
  const known = data.employees().map((e) => e.id);
  const fileOut = v.flow.file !== null;
  const items = state.payCorr.items.filter((c) => c.run === v.run);
  const stamp = (): string => stampNow(data);
  return {
    data, state, v, say, lang, known, fileOut, items, stamp,
    signedOff: v.signedOff,
    act: (a: PayCorrAction): void => dispatch(a),
    /** A person's name in the page's language ("" for nobody). */
    who: (id: string): string => id === "" ? say("who.nobody")
      : data.employee(id).name[lang],
    role: (id: string): string => id === "" ? ""
      : data.employee(id).role[lang],
    /** A refusal's text, from the one catalogue of API messages. */
    refusal: (code: Why): string => errorText({ code }, t),
    day: (iso: string): string => formatDate(iso.slice(0, 10), lang),
    find: (id: string): Correction | undefined =>
      state.payCorr.items.find((c) => c.id === id),
  };
}

export type CorrApi = ReturnType<typeof useCorr>;

/** The text of an error code in a given language (for tests). */
export const refusalIn = (lang: "en" | "ar", code: string): string =>
  errorText({ code }, createT(lang));
