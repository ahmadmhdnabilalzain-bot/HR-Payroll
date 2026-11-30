import { useLocale } from "../i18n/LocaleProvider";
import { AR_BILL, EN_BILL } from "./words-bill";
import { AR_CORE, EN_CORE } from "./words-core";

/**
 * Every word on the Subscriptions screens, in English and Arabic, owned by
 * the module. Two files per language half (core pages; billing, renewals,
 * plans and statements); the types keep Arabic key for key with English.
 */
export const EN = { ...EN_CORE, ...EN_BILL };
export type WordKey = keyof typeof EN;
export const AR: Record<WordKey, string> = { ...AR_CORE, ...AR_BILL };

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
