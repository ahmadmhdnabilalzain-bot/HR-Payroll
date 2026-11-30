import { useLocale } from "../i18n/LocaleProvider";
import { AR_CORE, EN_CORE } from "./words-core";
import { AR_KB, EN_KB } from "./words-kb";
import { AR_REP, EN_REP } from "./words-reports";
import { AR_TICKETS, EN_TICKETS } from "./words-tickets";

/**
 * Every word on the service desk screens, English and Arabic, in one
 * file per area (the module owns its own text). Keys are prefixed by
 * area (core, tk, my, intake, kb, vis, set, ov, rep) so files never
 * clash; each Arabic record is typed `Record<keyof English, string>`, so
 * a missing key fails the compiler. Decisions are "sign off", "book" and
 * "decline", never "approved". No sentence claims compliance.
 */
export const EN = { ...EN_CORE, ...EN_TICKETS, ...EN_KB, ...EN_REP } as
  const;
export const AR: Record<keyof typeof EN, string> = { ...AR_CORE,
  ...AR_TICKETS, ...AR_KB, ...AR_REP };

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
