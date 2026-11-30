import { useLocale } from "../i18n/LocaleProvider";
import { EN } from "./wordsEn";
import { AR } from "./wordsAr";

/**
 * Every word on the Contracts screens, in English (wordsEn.ts) and Arabic
 * (wordsAr.ts), here and not in the shared catalogue (the module owns its
 * own text). Decisions are "sign off", "decline" and "end", never
 * "approved". Sign-off here is an internal record, never an electronic
 * signature, and no sentence says a clause or a contract is valid,
 * certified or accepted by anyone.
 */
export type WordKey = keyof typeof EN;
export type Vars = Record<string, string | number>;
export type Say = (k: WordKey, v?: Vars) => string;

function fill(text: string, v: Vars): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));
}

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

/** The module's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}

export { AR, EN };
