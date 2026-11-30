import { useLocale } from "../i18n/LocaleProvider";
import { EN } from "./wordsEn";
import { AR } from "./wordsAr";

/**
 * Every word on the Stock screens, in English (wordsEn.ts) and Arabic
 * (wordsAr.ts), here and not in the shared catalogue (the module owns its
 * own text). Decisions are "sign off", "book" and "decline", never
 * "approved". No sentence says a document or a figure is valid, certified
 * or accepted by anyone: stock is shown at cost and nothing more.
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
