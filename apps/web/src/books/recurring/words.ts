// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../../i18n/LocaleProvider";

type Pair = readonly [en: string, ar: string];

/** The recurring journals' words, English and Arabic together. */
export const WORDS = {
  "title": ["Recurring journals", "القيود المتكررة"],
  "lede": ["Journals that repeat each month, quarter or year. Each run " +
    "prepares a manual journal that waits for a second person to sign it " +
    "off, so nothing posts on its own.",
  "قيود تتكرر كل شهر أو ربع أو سنة. كل تشغيل يُعدّ قيدًا يدويًا ينتظر " +
    "توقيع شخص ثانٍ، فلا يُرحَّل شيء من تلقاء نفسه."],
  "crumb": ["Recurring journals", "القيود المتكررة"],
  "loading": ["Loading recurring journals", "جارٍ تحميل القيود المتكررة"],
  "none": ["No recurring journal yet.", "لا قيد متكرر بعد."],
  "new": ["New recurring journal", "قيد متكرر جديد"],
  "runDue": ["Run due journals", "شغّل القيود المستحقة"],
  "dueCount": ["{n} due now", "{n} مستحق الآن"],
  "nothingDue": ["Nothing is due.", "لا شيء مستحق."],
  "ran": ["Prepared {n} journal(s) for sign-off.",
    "تم إعداد {n} قيد للتوقيع."],
  "refused": ["Not made, {period}: {why}", "لم يُعدّ، {period}: {why}"],
  "onlySeat": ["HR, the General manager and the finance seat run and " +
    "change recurring journals.", "يشغّل القيود المتكررة ويغيّرها الموارد " +
    "البشرية والمدير العام ومقعد المالية."],
  "readOnly": ["You can look but not change.",
    "يمكنك الاطلاع دون التغيير."],
  // A template card.
  "freq.monthly": ["Monthly", "شهريًا"],
  "freq.quarterly": ["Quarterly", "ربع سنوي"],
  "freq.yearly": ["Yearly", "سنويًا"],
  "day.last": ["Last day of the period", "آخر يوم في الفترة"],
  "day.n": ["Day {n} of the first month", "اليوم {n} من الشهر الأول"],
  "status.active": ["Active", "فعّال"],
  "status.paused": ["Paused", "موقوف مؤقتًا"],
  "status.ended": ["Ended", "منتهٍ"],
  "next": ["Next due", "الاستحقاق التالي"],
  "nextRow": ["{period}, dated {date}", "{period}، بتاريخ {date}"],
  "nextNone": ["No more runs", "لا تشغيل آخر"],
  "amount": ["Each run", "كل تشغيل"],
  "runs": ["Runs so far", "التشغيلات حتى الآن"],
  "runList": ["Runs and reversals", "التشغيلات والعكوس"],
  "noRuns": ["No run yet.", "لا تشغيل بعد."],
  "run.waiting": ["{period}: waiting for sign-off",
    "{period}: ينتظر التوقيع"],
  "run.signed": ["{period}: signed off", "{period}: تم التوقيع"],
  "run.declined": ["{period}: declined", "{period}: مرفوض"],
  "run.reversed": ["{period}: reversed", "{period}: تم عكسه"],
  "reverse": ["Reverse", "اعكس"],
  "reversed": ["Reversal prepared. It waits for a second person to sign " +
    "it off.", "أُعدّ قيد العكس. ينتظر توقيع شخص ثانٍ."],
  "from": ["From {start}", "من {start}"],
  "fromTo": ["From {start} to {end}", "من {start} إلى {end}"],
  "pause": ["Pause", "أوقف مؤقتًا"],
  "resume": ["Resume", "استأنف"],
  "end": ["End", "أنهِ"],
  "paused": ["Paused. No journal is made until it is resumed.",
    "موقوف مؤقتًا. لا يُعدّ قيد حتى الاستئناف."],
  "resumed": ["Resumed.", "تم الاستئناف."],
  "ended": ["Ended. It makes no more journals.",
    "تم الإنهاء. لا يُعدّ قيد بعد الآن."],
  "saved": ["Saved.", "تم الحفظ."],
  "confirmEnd": ["End for good? This cannot be undone.",
    "الإنهاء نهائي. لا يمكن التراجع."],
  // The form.
  "f.title": ["New recurring journal", "قيد متكرر جديد"],
  "f.lede": ["Say the lines once and when they repeat. The lines must " +
    "balance.", "حدّد الأسطر مرة واحدة ومتى تتكرر. يجب أن تتوازن الأسطر."],
  "f.name": ["Name", "الاسم"],
  "f.memo": ["What each journal says", "ما يقوله كل قيد"],
  "f.reason": ["Why it is booked by hand", "لماذا يُقيَّد يدويًا"],
  "f.frequency": ["How often", "كل كم"],
  "f.start": ["First month", "الشهر الأول"],
  "f.end": ["Last month (leave empty for no end)",
    "الشهر الأخير (اتركه فارغًا دون نهاية)"],
  "f.dayRule": ["Dated on", "التاريخ في"],
  "f.dayLast": ["The last day of the period", "آخر يوم في الفترة"],
  "f.dayN": ["A day of the month", "يوم من الشهر"],
  "f.dayNum": ["Day (1 to 31; a short month uses its last day)",
    "اليوم (من 1 إلى 31؛ الشهر الأقصر يستخدم آخر أيامه)"],
  "f.lines": ["Lines", "الأسطر"],
  "f.account": ["Account", "الحساب"],
  "f.pick": ["Pick an account", "اختر حسابًا"],
  "f.debit": ["Debit (AED)", "مدين (درهم)"],
  "f.credit": ["Credit (AED)", "دائن (درهم)"],
  "f.note": ["Line note", "ملاحظة السطر"],
  "f.add": ["Add a line", "أضف سطرًا"],
  "f.remove": ["Remove line {n}", "احذف السطر {n}"],
  "f.totalDr": ["Debits", "المدين"],
  "f.totalCr": ["Credits", "الدائن"],
  "f.diff": ["Difference", "الفرق"],
  "f.balanced": ["Debits equal credits", "المدين يساوي الدائن"],
  "f.unbalanced": ["Debits and credits differ", "المدين والدائن مختلفان"],
  "f.save": ["Save the template", "احفظ القالب"],
  "f.cancel": ["Back", "رجوع"],
  // The explain drawer.
  "x.title": ["Next recurring journal", "القيد المتكرر التالي"],
  "x.summary": ["{name} makes a journal for {period}, dated {date}, for " +
    "its lines as saved.", "{name} يُعدّ قيدًا للفترة {period} بتاريخ " +
    "{date} وفق أسطره المحفوظة."],
  "x.result": ["Journal total", "إجمالي القيد"],
  "x.freq": ["How often", "كل كم"],
  "x.period": ["Period", "الفترة"],
  "x.rule": ["Date rule", "قاعدة التاريخ"],
  "x.date": ["Posting date", "تاريخ الترحيل"],
  "x.fromTemplate": ["The saved template", "القالب المحفوظ"],
  "x.line": ["{account}, {side} line", "{account}، سطر {side}"],
  "x.dr": ["debit", "مدين"],
  "x.cr": ["credit", "دائن"],
  "x.total": ["Total of the debits (equal to the credits)",
    "إجمالي المدين (يساوي الدائن)"],
  "x.ruleLast": ["The last day of the period's final month.",
    "آخر يوم من الشهر الأخير في الفترة."],
  "x.ruleDay": ["Day {n} of the period's first month.",
    "اليوم {n} من الشهر الأول في الفترة."],
  "x.ruleClamp": ["Day {n} does not exist in that month, so its last " +
    "day, {day}, is used.", "اليوم {n} غير موجود في ذلك الشهر، فيُستخدم " +
    "آخر يوم فيه، {day}."],
  "x.rulePeriod": ["Each period is booked once; a missed one is caught " +
    "up. The journal waits for a second person to sign it off.",
  "تُقيَّد كل فترة مرة واحدة؛ وتُستدرك الفترة الفائتة. ينتظر القيد توقيع " +
    "شخص ثانٍ."],
  "x.scope": ["Recurring journal", "قيد متكرر"],
  "x.open": ["Why this date and amount", "لماذا هذا التاريخ والمبلغ"],
  // Why a step was refused (the recurring rules' codes).
  "why.rec-ended": ["That recurring journal has ended.",
    "هذا القيد المتكرر منتهٍ."],
  "why.rec-unknown": ["That recurring journal is not there.",
    "القيد المتكرر غير موجود."],
  "why.rec-not-active": ["It is not active.", "غير فعّال."],
  "why.rec-not-paused": ["It is not paused.", "غير موقوف مؤقتًا."],
  "why.rec-already-run": ["That period has already been run.",
    "تم تشغيل هذه الفترة من قبل."],
  "why.rec-not-run": ["That period has not been run, so there is nothing " +
    "to reverse.", "لم تُشغَّل هذه الفترة، فلا شيء لعكسه."],
  "why.rec-already-reversed": ["That run has already been reversed.",
    "تم عكس هذا التشغيل من قبل."],
  "why.rec-run-waiting": ["The run still waits for sign-off. Withdraw or " +
    "decline it instead.", "ما زال التشغيل ينتظر التوقيع. اسحبه أو ارفضه " +
    "بدلًا من ذلك."],
  "why.rec-run-declined": ["That run was declined, so there is nothing to " +
    "reverse.", "رُفض ذلك التشغيل، فلا شيء لعكسه."],
  "why.rec-not-due": ["That period is not due.", "هذه الفترة غير مستحقة."],
  "why.rec-bad-key": ["The run key does not match.",
    "مفتاح التشغيل غير مطابق."],
  "why.rec-no-account": ["Pick an account on every line.",
    "اختر حسابًا في كل سطر."],
  "why.rec-no-name": ["Give it a name.", "أعطِه اسمًا."],
  "why.rec-no-memo": ["Say what each journal says.",
    "اذكر ما يقوله كل قيد."],
  "why.rec-no-reason": ["Give a reason.", "اذكر السبب."],
  "why.rec-bad-frequency": ["Pick how often.", "اختر التكرار."],
  "why.rec-bad-start": ["Give the first month.", "أدخل الشهر الأول."],
  "why.rec-bad-end": ["Give the last month as a real month.",
    "أدخل الشهر الأخير كشهر صحيح."],
  "why.rec-end-before-start": ["The last month is before the first.",
    "الشهر الأخير قبل الأول."],
  "why.rec-bad-day": ["Give a day from 1 to 31.", "أدخل يومًا من 1 إلى 31."],
  "why.rec-unbalanced": ["Debits and credits differ, or there are fewer " +
    "than two lines.", "المدين والدائن مختلفان، أو الأسطر أقل من سطرين."],
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
export type Vars = Record<string, string | number>;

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

export type Say = (key: WordKey, vars?: Vars) => string;

export function useSay(): Say {
  const { lang } = useLocale();
  return useCallback((key, vars) => say(lang, key, vars), [lang]);
}

/** The words for a recurring rule's code; the key if there are none. */
export const whyKey = (code: string): WordKey | null =>
  `why.${code}` in WORDS ? `why.${code}` as WordKey : null;
