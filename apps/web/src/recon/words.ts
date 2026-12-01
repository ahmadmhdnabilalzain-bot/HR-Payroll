import { useLocale } from "../i18n/LocaleProvider";
import {
  payrollBank,
  PayrollBank,
  salaryFile,
  SalaryFile,
} from "../tenant/say";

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
  "tie.title": "What the figures are made of",
  "tie.lede": "Payroll expected is taken from the {month} run, part by " +
    "part. Nothing here changes a pay figure.",
  "tie.net": "Net pay on the run (payslips: {n})",
  "tie.held": "Less pay held out of the {file}, no bank account yet " +
    "(people: {n})",
  "tie.file": "{File} (people: {n})",
  "tie.claims": "Add expense claims signed off ({n})",
  "tie.settle": "Add the leaver's final settlement ({n})",
  "tie.expected": "Payroll expected",
  "tie.why": "How Payroll expected is worked out",
  "tie.whySummary": "Every part is read from the {month} run. Held pay " +
    "is paid once the bank account is entered, so it is not expected " +
    "on this statement.",
  "tie.bankTitle": "From Payroll expected to what {bank} shows",
  "tie.bank": "Less what {bank} shows",
  "tie.diff": "Difference",
  "tie.settled": "Settled exceptions ({n})",
  "tie.open": "Open exceptions ({n})",
  "tie.rounding": "Rounding on matched lines",
  "tie.unexplained": "Unexplained difference: the open exceptions",
  "tie.lines": "{lines} statement lines: {matched} matched, the {file} " +
    "debit among them, and {exc} in exceptions.",
  "tie.waiting": "The statement is not loaded yet. Once it is, the " +
    "difference to what {bank} shows is set out here, line by line.",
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
  "tie.title": "مما تتكون الأرقام",
  "tie.lede": "المتوقع من الرواتب مأخوذ من مسير {month} جزءاً جزءاً. لا " +
    "يغيّر شيء هنا أي رقم من الرواتب.",
  "tie.net": "صافي الأجر في المسير (عدد القسائم: {n})",
  "tie.held": "ناقص الأجر المحجوز خارج {file}، لا حساب بنكي بعد " +
    "(عدد الأشخاص: {n})",
  "tie.file": "{File} (عدد الأشخاص: {n})",
  "tie.claims": "زائد مطالبات المصروفات الموقّعة ({n})",
  "tie.settle": "زائد التسوية النهائية للموظف المغادر ({n})",
  "tie.expected": "المتوقع من الرواتب",
  "tie.why": "كيف يُحسب المتوقع من الرواتب",
  "tie.whySummary": "كل جزء مقروء من مسير {month}. الأجر المحجوز يُدفع " +
    "بعد إدخال الحساب البنكي، فلا يُتوقع في هذا الكشف.",
  "tie.bankTitle": "من المتوقع من الرواتب إلى ما يظهر في البنك",
  "tie.bank": "ناقص ما يظهر في البنك",
  "tie.diff": "الفرق",
  "tie.settled": "استثناءات تمت معالجتها ({n})",
  "tie.open": "استثناءات مفتوحة ({n})",
  "tie.rounding": "تقريب على السطور المطابقة",
  "tie.unexplained": "الفرق غير المفسَّر: الاستثناءات المفتوحة",
  "tie.lines": "{lines} سطراً في الكشف: {matched} مطابقة، ومنها خصم " +
    "{file}، و{exc} في الاستثناءات.",
  "tie.waiting": "لم يُحمَّل الكشف بعد. عند تحميله يُعرض هنا الفرق مع " +
    "ما يظهر في البنك سطراً سطراً.",
};

export type Say = (k: WordKey, v?: Record<string, string | number>)
  => string;

const fill = (text: string, v: Record<string, string | number>): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

/** The salary file, in the reader's language (the tenant's own word in
 * English). */
const fileWord = (lang: "en" | "ar") => lang === "ar"
  ? { file: "ملف الرواتب", File: "ملف الرواتب" }
  : { file: salaryFile(), File: SalaryFile() };

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k],
    { bank: payrollBank(), Bank: PayrollBank(), ...fileWord(lang), ...v });

export function useReconWords(): Say {
  return sayIn(useLocale().lang);
}
