import { useLocale } from "../i18n/LocaleProvider";
import { AR1 } from "./words-ar";
import { AR2 } from "./words-ar2";
import { EN1 } from "./words-en";
import { EN2 } from "./words-en2";

/**
 * Every word on the Sales screens, in English and Arabic, owned by the
 * module (not the shared catalogue). The two halves of each language
 * are in their own files; the types keep Arabic key for key with the
 * English.
 */
export const EN = { ...EN1, ...EN2 };
export type WordKey = keyof typeof EN;
export const AR: Record<WordKey, string> = { ...AR1, ...AR2 };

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
