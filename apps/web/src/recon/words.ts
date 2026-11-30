import { useLocale } from "../i18n/LocaleProvider";
import { payrollBank, PayrollBank } from "../tenant/say";

/**
 * Words the returned-lines list and the re-issue note add to the
 * reconciliation, in English and Arabic, here and not in the shared
 * catalogue. Same {placeholders} in both. Nothing here says a bank or
 * an authority accepted anything: the list is a demo list.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
export const EN = {
  "ret.title": "Lines {bank} returned",
  "ret.sub": "Credits {bank} gave back, so the person has not been " +
    "paid. This is a sample list for the demo: there is no live bank feed.",
  "ret.none": "{Bank} returned no lines for {month}.",
  "ret.row": "{name}: {why}, returned on {date}",
  "ret.credit": "Credit {ref}",
  "ret.open": "Open the exception",
  "ret.note": "A returned line is re-issued in the next file unless it " +
    "is handled elsewhere, for example by a rectification.",
  "reissue.keep": "This step stays unless the returned line is handled " +
    "elsewhere, for example by a rectification.",
} as const;

export type WordKey = keyof typeof EN;

export const AR: Record<WordKey, string> = {
  "ret.title": "سطور أعادها البنك",
  "ret.sub": "ائتمانات ردّها البنك، فلم يُدفع للشخص. هذه قائمة نموذجية " +
    "للعرض: لا يوجد ربط مباشر بالبنك.",
  "ret.none": "لم يُعِد البنك أي سطر لشهر {month}.",
  "ret.row": "{name}: {why}، أُعيد في {date}",
  "ret.credit": "الائتمان {ref}",
  "ret.open": "افتح الاستثناء",
  "ret.note": "السطر المُعاد يُصدَر من جديد في الملف التالي ما لم يُعالَج " +
    "في مكان آخر، مثل التصحيح.",
  "reissue.keep": "تبقى هذه الخطوة ما لم يُعالَج السطر المُعاد في مكان " +
    "آخر، مثل التصحيح.",
};

export type Say = (k: WordKey, v?: Record<string, string | number>)
  => string;

const fill = (text: string, v: Record<string, string | number>): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k],
    { bank: payrollBank(), Bank: PayrollBank(), ...v });

export function useReconWords(): Say {
  return sayIn(useLocale().lang);
}
