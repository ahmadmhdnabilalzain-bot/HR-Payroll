import { hirecost as AR } from "../i18n/ar/hirecost";
import { hirecost as EN } from "../i18n/en/hirecost";
import { useLocale } from "../i18n/LocaleProvider";

/**
 * The module's words in the page's language: the catalogue files
 * `i18n/en/hirecost.ts` and `i18n/ar/hirecost.ts`, read here so the
 * module needs no shared registry line to work.
 */
export type Key = keyof typeof EN;
type Vars = Record<string, string | number>;
export type Say = (key: Key, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k], v);

export function useWords(): Say {
  return sayIn(useLocale().lang);
}
