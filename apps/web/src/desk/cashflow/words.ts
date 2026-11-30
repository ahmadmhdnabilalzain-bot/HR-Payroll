import { useLocale } from "../../i18n/LocaleProvider";

/**
 * Every word of the cash-flow forecast, English and Arabic, with the
 * same {placeholders}. A date is passed as a ready-formatted word.
 * Decisions are "book", never "approved". The page forecasts and
 * alerts only; it offers no financing, lending or credit.
 */
// NEEDS NATIVE REVIEW: the Arabic is authored by Claude.
export const EN: Record<string, string> = {
  "title": "Payroll cash-flow forecast",
  "lede": "Whether the account balance and the receipts you expect cover " +
    "the next pay dates.",
  "stateOk": "Cover looks sufficient",
  "stateShort": "{n} to look at",
  "scope": "This page forecasts and alerts only. It makes no offer of " +
    "financing, lending or credit, and it moves no money.",
  "runs": "Pay dates to show",
  "balanceLine": "Bank balance, read on {date}",
  "marginLine": "Alert margin, set by your company",
  "marginNone": "Not set yet: the alert uses a margin of zero.",
  "marginLabel": "Alert margin in AED",
  "marginSave": "Save margin",
  "marginBad": "Type an amount in AED, such as 250000 or 250000.50.",
  "marginSaved": "Margin saved.",
  "date": "Pay date: {date}",
  "need": "Payroll file",
  "before": "Cash before the file",
  "receipts": "Expected receipts",
  "cover": "Cover after the file",
  "shortBy": "Short against the margin by",
  "pillOk": "Covered",
  "pillShort": "May fall short",
  "alert": "Balance may fall short on {date}.",
  "alertMore": "Book a task for Finance to check the cover before then.",
  "book": "Book a Finance task",
  "booked": "Task booked for Finance",
  "toastBooked": "Task booked for Finance.",
  "taskTitle": "Check cash cover for the pay run on {date}",
  "taskNote": "The cash-flow forecast says the balance may fall short " +
    "on {date}. Please check the balance and the expected receipts. " +
    "This is a forecast, not a finding.",
  "why": "Why this figure",
  "whyFor": "Why this figure: {what}",
  "whyTitle": "Why this figure",
  "basis": "Read from: the company's pay calendar and the payroll file " +
    "amount of the current run, the account balance, and the sales " +
    "invoices not yet paid. Later pay dates assume the same file " +
    "amount as the current run: nothing is forecast about pay that has " +
    "not been prepared. A receipt is assumed on its due day. Rent, " +
    "suppliers, tax and other payments are not read, so cover is " +
    "shown before them. A forecast is a prompt to look, not a finding.",
  "doc.title": "Payroll cash-flow forecast",
  "doc.sub": "As at {date}",
  "doc.col.date": "Pay date",
  "doc.col.need": "Payroll file",
  "doc.col.before": "Cash before the file",
  "doc.col.receipts": "Expected receipts",
  "doc.col.cover": "Cover after the file",
  "doc.col.state": "State",
  "doc.about": "About this forecast",
  "ex.balance": "The account balance",
  "ex.margin": "The alert margin",
  "ex.balRead": "Balance on the account statement, read on {date}",
  "ex.balRule": "The balance is read through the balance port. This is a " +
    "demo adapter: it reads the last line of the sample bank statement " +
    "on or before today.",
  "ex.marginSet": "The margin your company typed in",
  "ex.marginNone": "Your company has not typed a margin in, so zero is " +
    "used.",
  "ex.marginRule": "The margin is a setting by your company, not a " +
    "rule of law. The page says cover is short when cover after the " +
    "file is below it.",
  "ex.needFile": "The payroll file amount of the current run",
  "ex.needAssumed": "The same file amount as the current run, assumed " +
    "for this later date",
  "ex.needRule": "The file amount is what the pay run pays to bank " +
    "accounts; pay held back is not in it. Nothing is forecast about " +
    "future pay.",
  "ex.rec": "{doc}, due {date}",
  "ex.recTotal": "Expected receipts, added up",
  "ex.recNone": "Unpaid invoices due in this window: none",
  "ex.recRule": "Each unpaid sales invoice is assumed paid in full on " +
    "its due day. Overdue ones count in the first window. The company's " +
    "own payment history is not read.",
  "ex.balStart": "Bank balance",
  "ex.recThrough": "Plus expected receipts up to this date",
  "ex.filesBefore": "Less the payroll files of earlier pay dates",
  "ex.beforeTotal": "Cash before this file",
  "ex.beforeRule": "Before the file = balance + receipts up to the date " +
    "- earlier files.",
  "ex.coverBefore": "Cash before the file",
  "ex.coverLess": "Less this payroll file",
  "ex.coverTotal": "Cover after the file",
  "ex.coverMargin": "Alert margin",
  "ex.coverShort": "Short against the margin",
  "ex.coverRule": "Cover = cash before the file - the file. It is short " +
    "when cover is below the margin. Other payments are not read.",
  "ex.verdictOk": "Cover is at or above the margin on this date.",
  "ex.verdictShort": "Cover is below the margin on this date, so the " +
    "page shows 'balance may fall short'.",
  "ex.asRead": "As we read it: a forecast from the figures above, not " +
    "advice and not a finding.",
};

export const AR: Record<string, string> = {
  "title": "توقعات السيولة لصرف الرواتب",
  "lede": "هل يغطي رصيد البنك والمقبوضات المتوقعة تواريخ الصرف " +
    "القادمة.",
  "stateOk": "التغطية تبدو كافية",
  "stateShort": "{n} للمراجعة",
  "scope": "هذه الصفحة تتوقع وتنبّه فقط. لا تقدّم تمويلاً ولا إقراضاً " +
    "ولا ائتماناً، ولا تنقل أي مبلغ.",
  "runs": "عدد تواريخ الصرف المعروضة",
  "balanceLine": "رصيد البنك، حسب قراءة {date}",
  "marginLine": "هامش التنبيه، تحدده شركتكم",
  "marginNone": "لم يُحدَّد بعد: يستخدم التنبيه هامشاً قدره صفر.",
  "marginLabel": "هامش التنبيه بالدرهم",
  "marginSave": "حفظ الهامش",
  "marginBad": "اكتبوا مبلغاً بالدرهم، مثل 250000 أو 250000.50.",
  "marginSaved": "حُفظ الهامش.",
  "date": "تاريخ الصرف: {date}",
  "need": "ملف الرواتب",
  "before": "السيولة قبل الملف",
  "receipts": "المقبوضات المتوقعة",
  "cover": "التغطية بعد الملف",
  "shortBy": "النقص مقابل الهامش",
  "pillOk": "مغطّى",
  "pillShort": "قد يقع نقص",
  "alert": "قد يقل الرصيد عن المطلوب في {date}.",
  "alertMore": "احجزوا مهمة للمالية لمراجعة التغطية قبل ذلك.",
  "book": "حجز مهمة للمالية",
  "booked": "حُجزت مهمة للمالية",
  "toastBooked": "حُجزت المهمة للمالية.",
  "taskTitle": "مراجعة تغطية السيولة لصرف الرواتب في {date}",
  "taskNote": "تشير توقعات السيولة إلى أن الرصيد قد يقل عن المطلوب في " +
    "{date}. يرجى مراجعة الرصيد والمقبوضات المتوقعة. هذا توقع وليس " +
    "استنتاجاً.",
  "why": "لماذا هذا الرقم",
  "whyFor": "لماذا هذا الرقم: {what}",
  "whyTitle": "لماذا هذا الرقم",
  "basis": "المصدر: تقويم الرواتب في الشركة ومبلغ ملف الرواتب للدورة " +
    "الحالية، ورصيد البنك، وفواتير المبيعات غير المسددة. تفترض " +
    "التواريخ اللاحقة مبلغ الملف نفسه للدورة الحالية: لا يُتوقع شيء " +
    "عن رواتب لم تُعدّ بعد. يُفترض أن المقبوض يصل في تاريخ استحقاقه. " +
    "لا تُقرأ الإيجارات والموردون والضرائب وسائر المدفوعات، فتُعرض " +
    "التغطية قبلها. التوقع دعوة للنظر وليس استنتاجاً.",
  "doc.title": "توقعات السيولة لصرف الرواتب",
  "doc.sub": "حتى {date}",
  "doc.col.date": "تاريخ الصرف",
  "doc.col.need": "ملف الرواتب",
  "doc.col.before": "السيولة قبل الملف",
  "doc.col.receipts": "المقبوضات المتوقعة",
  "doc.col.cover": "التغطية بعد الملف",
  "doc.col.state": "الحالة",
  "doc.about": "عن هذا التوقع",
  "ex.balance": "رصيد البنك",
  "ex.margin": "هامش التنبيه",
  "ex.balRead": "الرصيد في كشف البنك، حسب قراءة {date}",
  "ex.balRule": "يُقرأ الرصيد عبر منفذ الرصيد. هذا محوّل تجريبي: يقرأ " +
    "آخر سطر في كشف البنك النموذجي حتى اليوم.",
  "ex.marginSet": "الهامش الذي أدخلته شركتكم",
  "ex.marginNone": "لم تُدخل شركتكم هامشاً، فيُستخدم صفر.",
  "ex.marginRule": "الهامش إعداد تحدده شركتكم وليس قاعدة قانونية. " +
    "تقول الصفحة إن التغطية ناقصة حين تقل التغطية بعد الملف عنه.",
  "ex.needFile": "مبلغ ملف الرواتب للدورة الحالية",
  "ex.needAssumed": "مبلغ الملف نفسه للدورة الحالية، مفترضاً لهذا " +
    "التاريخ اللاحق",
  "ex.needRule": "مبلغ الملف هو ما تدفعه الدورة إلى الحسابات البنكية، " +
    "ولا يشمل الرواتب الموقوفة. لا يُتوقع شيء عن رواتب مستقبلية.",
  "ex.rec": "{doc}، تستحق في {date}",
  "ex.recTotal": "المقبوضات المتوقعة، مجموعها",
  "ex.recNone": "لا توجد فاتورة غير مسددة تستحق في هذه الفترة",
  "ex.recRule": "تُفترض كل فاتورة مبيعات غير مسددة مدفوعة كاملة في " +
    "تاريخ استحقاقها. وتُحتسب المتأخرة في الفترة الأولى. لا يُقرأ " +
    "سجل الدفع الخاص بالشركة.",
  "ex.balStart": "رصيد البنك",
  "ex.recThrough": "زائد المقبوضات المتوقعة حتى هذا التاريخ",
  "ex.filesBefore": "ناقص ملفات الرواتب لتواريخ الصرف السابقة",
  "ex.beforeTotal": "السيولة قبل هذا الملف",
  "ex.beforeRule": "قبل الملف = الرصيد + المقبوضات حتى التاريخ - الملفات " +
    "السابقة.",
  "ex.coverBefore": "السيولة قبل الملف",
  "ex.coverLess": "ناقص ملف الرواتب هذا",
  "ex.coverTotal": "التغطية بعد الملف",
  "ex.coverMargin": "هامش التنبيه",
  "ex.coverShort": "النقص مقابل الهامش",
  "ex.coverRule": "التغطية = السيولة قبل الملف - الملف. تكون ناقصة حين " +
    "تقل عن الهامش. لا تُقرأ المدفوعات الأخرى.",
  "ex.verdictOk": "التغطية عند الهامش أو فوقه في هذا التاريخ.",
  "ex.verdictShort": "التغطية دون الهامش في هذا التاريخ، لذلك تعرض " +
    "الصفحة «قد يقل الرصيد».",
  "ex.asRead": "كما نقرؤه: توقع من الأرقام أعلاه، وليس نصيحة ولا " +
    "استنتاجاً.",
};

type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

/** The module's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}
