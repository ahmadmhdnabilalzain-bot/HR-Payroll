import { useLocale } from "../i18n/LocaleProvider";
import { AR as AR_ASSIST, EN as EN_ASSIST } from "./words/assistant";
import { AR as AR_CORE, EN as EN_CORE } from "./words/core";
import { AR as AR_FORM, EN as EN_FORM } from "./words/form";
import { AR as AR_HOME, EN as EN_HOME } from "./words/home";
import { AR as AR_PAGE, EN as EN_PAGE } from "./words/page";

/**
 * Every word of the meeting screens, in English and Arabic, here and
 * not in the shared catalogue. The words are split by screen so that
 * each file stays short; a key is `<area>.<name>` and an Arabic key must
 * exist for every English one with the same {placeholders} (a unit test
 * checks this). Decisions are "accept", "decline" and "propose another
 * time", never "approved". The assistant is called the Meeting
 * assistant and says it follows the rules shown; nothing here claims AI.
 */
// NEEDS NATIVE REVIEW: the Arabic is authored by Claude and checked by
// the advisor method, not native reviewed.
export const EN: Record<string, string> = { ...EN_CORE, ...EN_FORM,
  ...EN_PAGE, ...EN_ASSIST, ...EN_HOME };
export const AR: Record<string, string> = { ...AR_CORE, ...AR_FORM,
  ...AR_PAGE, ...AR_ASSIST, ...AR_HOME };

type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

/** The module's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}
