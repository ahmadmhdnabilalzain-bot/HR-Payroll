// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker.
import { useCallback } from "react";
import { useLocale } from "../../i18n/LocaleProvider";

type Pair = readonly [en: string, ar: string];

/** The integrity check's words, English and Arabic together; a test
 * holds that every key has both and that the placeholders agree. */
export const WORDS = {
  "title": ["Books integrity", "سلامة الدفاتر"],
  "lede": ["Checks the books against themselves: every journal balances, " +
    "numbers run without a gap, accounts exist, reversals pair up and " +
    "closed months stayed closed. It does not prove anything to an " +
    "authority.",
  "يفحص الدفاتر مقابل نفسها: كل قيد متوازن، والأرقام متسلسلة بلا فجوة، " +
    "والحسابات موجودة، والعكوس متقابلة، والأشهر المقفلة بقيت مقفلة. لا " +
    "يثبت شيئًا أمام أي جهة."],
  "asof": ["As of {date}", "حتى {date}"],
  "figure": ["Checks passed", "الفحوص الناجحة"],
  "figure.value": ["{n} of {total}", "{n} من {total}"],
  "col.check": ["Check", "الفحص"],
  "col.result": ["Result", "النتيجة"],
  "col.findings": ["Findings", "الملاحظات"],
  "col.difference": ["Difference", "الفرق"],
  "pass": ["Passed", "ناجح"],
  "fail": ["Failed", "فاشل"],
  "warn": ["Warning", "تنبيه"],
  "run": ["Run the check now", "شغّل الفحص الآن"],
  "run.done": ["Check recorded", "سُجّل الفحص"],
  "ran.none": ["Not run yet in this session.", "لم يُشغَّل بعد."],
  "ran.last": ["Last run {date}: {result}", "آخر تشغيل {date}: {result}"],
  "result.ok": ["no problem found", "لا مشكلة"],
  "result.bad": ["{n} findings", "{n} ملاحظات"],
  "checked": ["{n} journals checked", "فُحص {n} قيدًا"],
  "findings.title": ["Findings", "الملاحظات"],
  "findings.none": ["Nothing to report: the books agree with themselves.",
    "لا شيء للإبلاغ: الدفاتر متفقة مع نفسها."],
  "finding.row": ["Finding: {check}, {ref}",
    "ملاحظة: {check}، {ref}"],
  "finding.open": ["Open {n}", "افتح {n}"],
  "finding.trial": ["Whole ledger", "الدفتر كله"],
  "schedule.title": ["Schedule", "الجدولة"],
  "schedule.label": ["Check the books", "افحص الدفاتر"],
  "schedule.off": ["Off", "متوقف"],
  "schedule.daily": ["Daily", "يوميًا"],
  "schedule.weekly": ["Weekly", "أسبوعيًا"],
  "schedule.monthly": ["Monthly", "شهريًا"],
  "schedule.due": ["Scheduled check due", "الفحص المجدول مستحق"],
  "schedule.next": ["Next check due {date}", "الفحص التالي في {date}"],
  "schedule.demo": ["This is a demo in the browser: there is no " +
    "background worker. The schedule shows a notice when a check is due " +
    "and you run it with one click.",
  "هذا عرض تجريبي في المتصفح: لا توجد عملية خلفية. تُظهر الجدولة تنبيهًا " +
    "عند استحقاق الفحص وتشغّله بنقرة واحدة."],
  "history.title": ["Past runs", "التشغيلات السابقة"],
  "history.none": ["No run recorded yet.", "لا تشغيل مسجل بعد."],
  "history.row": ["{date}, {period}: {result}, {n} journals",
    "{date}، {period}: {result}، {n} قيدًا"],
  "explain.scope": ["Checks the books against themselves",
    "يفحص الدفاتر مقابل نفسها"],
  "explain.rule.src": ["The books' own rules, FIN-008",
    "قواعد الدفاتر نفسها، FIN-008"],
  "explain.subject": ["Whole ledger, {period}", "الدفتر كله، {period}"],
  "explain.summary": ["{check}: {n} findings across {total} journals.",
    "{check}: {n} ملاحظات في {total} قيدًا."],
  "explain.input": ["Journals checked", "القيود المفحوصة"],
  "explain.from": ["The live ledger", "الدفتر الحالي"],
  "explain.step": ["Compared: {what}", "المقارنة: {what}"],
  "explain.figure": ["{n} of {total} checks passed over {journals} " +
    "journals.", "نجح {n} من {total} فحوص على {journals} قيدًا."],
  "explain.notcomputed": ["Closed-month checks need a recorded close " +
    "date; months closed before the demo began have none and are not " +
    "tested.", "تحتاج فحوص الأشهر المقفلة إلى تاريخ إقفال مسجل؛ الأشهر " +
    "المقفلة قبل بدء العرض لا تاريخ لها ولا تُفحص."],
  "check.JOURNAL_UNBALANCED": ["Journals balance", "القيود متوازنة"],
  "check.SERIES_GAP": ["Numbers run without a gap", "الأرقام بلا فجوة"],
  "check.SERIES_DUPLICATE": ["No number used twice",
    "لا رقم مكرر"],
  "check.ORPHAN_LINE": ["Every line has an account on the chart",
    "لكل سطر حساب في الدليل"],
  "check.ORPHAN_REVERSAL": ["Reversals pair up", "العكوس متقابلة"],
  "check.PERIOD_LOCK_BREACH": ["Closed months stayed closed",
    "الأشهر المقفلة بقيت مقفلة"],
  "check.TRIAL_OUT": ["Trial balance balances", "ميزان المراجعة متوازن"],
  "check.EMPTY_JOURNAL": ["No journal without lines", "لا قيد بلا أسطر"],
  "what.JOURNAL_UNBALANCED": ["total debits against total credits in " +
    "each journal", "مجموع المدين مقابل مجموع الدائن في كل قيد"],
  "what.SERIES_GAP": ["each series' numbers against 1 to the highest",
    "أرقام كل سلسلة مقابل 1 إلى أعلى رقم"],
  "what.SERIES_DUPLICATE": ["each number in a series, counted once",
    "كل رقم في السلسلة، يُعدّ مرة واحدة"],
  "what.ORPHAN_LINE": ["each line's account against the chart of " +
    "accounts", "حساب كل سطر مقابل دليل الحسابات"],
  "what.ORPHAN_REVERSAL": ["each reversal and the journal it names, both " +
    "ways", "كل عكس والقيد الذي يسميه، في الاتجاهين"],
  "what.PERIOD_LOCK_BREACH": ["each journal's entry date against the " +
    "date its month was closed", "تاريخ إدخال كل قيد مقابل تاريخ إقفال " +
    "شهره"],
  "what.TRIAL_OUT": ["all debits against all credits in the ledger",
    "كل المدين مقابل كل الدائن في الدفتر"],
  "what.EMPTY_JOURNAL": ["journals with no lines at all",
    "قيود بلا أي أسطر"],
  "why.bad-frequency": ["That schedule is not one of off, daily, weekly " +
    "or monthly.", "هذه الجدولة ليست من متوقف أو يومي أو أسبوعي أو شهري."],
  "why.no-change": ["The schedule is already set to that.",
    "الجدولة مضبوطة على ذلك بالفعل."],
  "why.bad-period": ["The month is not valid.", "الشهر غير صالح."],
  "why.bad-counts": ["The counts do not add up.", "الأعداد لا تتطابق."],
  "why.bad-flag": ["The result does not match the counts.",
    "النتيجة لا تطابق الأعداد."],
  "outside.title": ["Not for your seat", "ليست لمقعدك"],
  "loading": ["Loading the books", "جارٍ تحميل الدفاتر"],
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
export type Vars = Record<string, string | number>;
export type Say = (key: WordKey, vars?: Vars) => string;

const fill = (text: string, vars: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = vars[k];
    return v === undefined ? all : String(v);
  });

export function say(lang: "en" | "ar", key: WordKey, vars: Vars = {})
  : string {
  const pair: Pair = WORDS[key];
  return fill(pair[lang === "ar" ? 1 : 0], vars);
}

/** The words in the language the person reads. */
export function useSay(): Say {
  const { lang } = useLocale();
  return useCallback((key, vars) => say(lang, key, vars), [lang]);
}

export const checkWord = (c: string): WordKey => `check.${c}` as WordKey;
export const whatWord = (c: string): WordKey => `what.${c}` as WordKey;
export const whyWord = (w: string): WordKey => `why.${w}` as WordKey;
