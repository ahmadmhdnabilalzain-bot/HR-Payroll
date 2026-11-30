import { useLocale } from "../i18n/LocaleProvider";
import { AR_AUD, EN_AUD } from "./words-audiences";
import { AR_CAL, EN_CAL } from "./words-calendar";
import { AR_CAMP, EN_CAMP } from "./words-campaigns";
import { AR_CORE, EN_CORE } from "./words-core";
import { AR_EVT, EN_EVT } from "./words-events";
import { AR_FORM, EN_FORM } from "./words-forms";
import { AR_LEAD, EN_LEAD } from "./words-leads";
import { AR_LINK, EN_LINK } from "./words-links";
import { AR_OV, EN_OV } from "./words-overview";
import { AR_PERF, EN_PERF } from "./words-performance";
import { AR_TPL, EN_TPL } from "./words-templates";

/**
 * Every word on the Marketing screens, English and Arabic, in one file
 * per area (the module owns its own text, not the shared catalogue).
 * Keys are prefixed by area so files never clash; each Arabic record is
 * typed `Record<keyof English, string>`, so a missing key fails the
 * compiler. Decisions are "sign off" and "decline", never "approved".
 * No sentence claims compliance, certification or a live connection.
 */
export const EN = { ...EN_CORE, ...EN_CAMP, ...EN_TPL, ...EN_AUD,
  ...EN_FORM, ...EN_LINK, ...EN_LEAD, ...EN_EVT, ...EN_CAL, ...EN_PERF,
  ...EN_OV } as const;
export const AR: Record<keyof typeof EN, string> = { ...AR_CORE,
  ...AR_CAMP, ...AR_TPL, ...AR_AUD, ...AR_FORM, ...AR_LINK, ...AR_LEAD,
  ...AR_EVT, ...AR_CAL, ...AR_PERF, ...AR_OV };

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
