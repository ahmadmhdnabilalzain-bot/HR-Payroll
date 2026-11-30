import { useLocale } from "../i18n/LocaleProvider";
import { COMMON_AR, COMMON_EN } from "./wordsCommon";
import { MASTER_AR, MASTER_EN } from "./wordsMaster";
import { OPS_AR, OPS_EN } from "./wordsOps";

/**
 * Every word on the Manufacturing screens, in English and Arabic, here
 * and not in the shared catalogue (the module owns its own text). Same
 * `{name}` placeholders in both languages. Decisions are "sign off",
 * "book" and "decline", never "approved"; no sentence claims that a
 * figure or document is valid, certified or accepted by anyone.
 */
export const EN = { ...COMMON_EN, ...MASTER_EN, ...OPS_EN };
export const AR: Record<keyof typeof EN, string> = { ...COMMON_AR,
  ...MASTER_AR, ...OPS_AR };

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
