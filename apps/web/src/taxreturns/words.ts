import { useLocale } from "../i18n/LocaleProvider";
import { AR } from "./words-ar";
import { AR2 } from "./words-ar2";
import { EN } from "./words-en";
import { EN2 } from "./words-en2";

/**
 * Every word of the tax return screens and their PDF, in English and
 * Arabic, here and not in the shared catalogue. The two languages hold
 * the same keys with the same placeholders (a unit test checks it).
 */
export const WORDS_EN: Readonly<Record<string, string>> = { ...EN, ...EN2 };
export const WORDS_AR: Readonly<Record<string, string>> = { ...AR, ...AR2 };

type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? WORDS_AR : WORDS_EN)[k] ?? k, v);

/** The module's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}
