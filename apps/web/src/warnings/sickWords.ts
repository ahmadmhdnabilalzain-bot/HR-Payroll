import { createT } from "../i18n/t";
import { ersick as ar } from "../i18n/ar/ersick";
import { ersick } from "../i18n/en/ersick";
import type { Lang } from "../i18n/types";

/**
 * The words of the sick-leave ER case. They live in their own pair of
 * catalogue files and are read here directly, so the case works
 * whether or not the files are listed in the shared catalogue index.
 */
export type SickKey = keyof typeof ersick;
export type SickT = (key: SickKey, vars?: Record<string, string |
  number>) => string;

const BY: Record<Lang, Record<string, string>> = { en: ersick, ar };

export const sickT = (lang: Lang): SickT => (key, vars = {}) =>
  (BY[lang][key] ?? key).replace(/\{(\w+)\}/g, (all, k: string) =>
    vars[k] === undefined ? all : String(vars[k]));

type Ev = "booked" | "declined" | "statement" | "letter" | "issued" |
  "grievance" | "answered" | "revoked" | "evidence" | "finding";

/** The history line for an event kind of any case. */
export const eventWord = (lang: Lang, kind: Ev): string =>
  kind === "evidence" ? sickT(lang)("ev_evidence")
    : kind === "finding" ? sickT(lang)("ev_finding")
      : createT(lang)(`warnings.ev_${kind}`);
