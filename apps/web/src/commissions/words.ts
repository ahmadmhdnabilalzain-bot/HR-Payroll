import { useLocale } from "../i18n/LocaleProvider";

/**
 * The label every commission screen carries, in English and Arabic.
 * Commission statements are recorded as owed and paid outside this
 * product, on their own: they are not a payroll, and they never move
 * the month's payroll figures. Same wording as Other payments.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
export const EN = {
  "not.payroll": "Not a payroll",
  "not.line": "Not a payroll: this is recorded outside the month's " +
    "payroll and changes none of its figures.",
  "item.tag": "Not a payroll",
} as const;

export type WordKey = keyof typeof EN;

export const AR: Record<WordKey, string> = {
  "not.payroll": "ليست كشف رواتب",
  "not.line": "ليست كشف رواتب: تُسجَّل خارج كشف الشهر ولا تغيّر أيّاً " +
    "من أرقامه.",
  "item.tag": "ليست كشف رواتب",
};

export const sayIn = (lang: "en" | "ar") => (k: WordKey): string =>
  (lang === "ar" ? AR : EN)[k];

export const useSay = () => sayIn(useLocale().lang);
