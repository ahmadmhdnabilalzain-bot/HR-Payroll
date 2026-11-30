import { useLocale } from "../i18n/LocaleProvider";
import { AR_CORE, EN_CORE } from "./words-core";
import { AR_LEADS, EN_LEADS } from "./words-leads";
import { AR_PIPE, EN_PIPE } from "./words-pipeline";
import { AR_QUOTES, EN_QUOTES } from "./words-quotes";
import { AR_REN, EN_REN } from "./words-renewals";
import { AR_REP, EN_REP } from "./words-reports";
import { AR_SETUP, EN_SETUP } from "./words-setup";

/**
 * Every word on the CRM screens, English and Arabic, in one file per
 * area (the module owns its own text, not the shared catalogue). Keys
 * are prefixed by area so files never clash; each Arabic record is typed
 * `Record<keyof English, string>`, so a missing key fails the compiler.
 * Decisions are "sign off", "book" and "decline", never "approved". No
 * sentence claims compliance, KYC or insurance regulation.
 */
export const EN = { ...EN_CORE, ...EN_LEADS, ...EN_PIPE, ...EN_QUOTES,
  ...EN_REN, ...EN_REP, ...EN_SETUP } as const;
export const AR: Record<keyof typeof EN, string> = { ...AR_CORE,
  ...AR_LEADS, ...AR_PIPE, ...AR_QUOTES, ...AR_REN, ...AR_REP,
  ...AR_SETUP };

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
