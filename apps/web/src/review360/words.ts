import { useLocale } from "../i18n/LocaleProvider";
import type { Lang } from "../i18n/types";
import { ar } from "./words.ar";
import { en, type Words } from "./words.en";

/**
 * The words of 360 feedback and the nine-box, in the module's own
 * files (words.en.ts, words.ar.ts): the shared catalogues are never
 * edited. `useW()` gives the words for the language in use; `fill`
 * puts values into the {placeholders}.
 */
export type { Words };
export const wordsFor = (lang: Lang): Words => lang === "ar" ? ar : en;

export function fill(text: string, vars: Record<string, string | number>)
  : string {
  return text.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = vars[k];
    return v === undefined ? all : String(v);
  });
}

export function useW(): { w: Words; lang: Lang;
  f(key: keyof Words, vars?: Record<string, string | number>): string } {
  const { lang } = useLocale();
  const w = wordsFor(lang);
  return { w, lang, f: (key, vars = {}) => fill(w[key], vars) };
}
