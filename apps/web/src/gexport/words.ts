// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import type { Why } from "./model";

/**
 * The journal export's words, English and Arabic together. A test holds
 * that every key has both, that the placeholders agree, and that no
 * English text names the client's institution, a vendor of ours or a
 * compliance claim.
 */
type Pair = readonly [en: string, ar: string];

export const WORDS = {
  // The export page.
  "x.title": ["Journal export", "تصدير القيود"],
  "x.lede": ["Take a period's posted journals as a file for the " +
    "client's own accounting system. Exporting reads the books and " +
    "changes nothing.",
  "خذ قيود الفترة المرحَّلة في ملف لنظام المحاسبة الخاص بالعميل. " +
    "التصدير يقرأ الدفاتر ولا يغيّر فيها شيئًا."],
  "x.layout": ["Layout", "الصيغة"],
  "x.layout.generic": ["Generic journal lines", "بنود القيود العامة"],
  "x.layout.summary": ["Journal summary", "ملخص القيود"],
  "x.layout.xero": ["Xero manual journals, import-ready",
    "قيود Xero اليدوية، جاهزة للاستيراد"],
  "x.layout.qbo": ["QuickBooks Online journal entries, import-ready",
    "قيود QuickBooks Online، جاهزة للاستيراد"],
  "x.help.generic": ["One row for each journal line: date, journal id, " +
    "source, memo, account code and name, debit, credit, currency, " +
    "reference. It always works.",
  "صف لكل بند: التاريخ ورقم القيد والمصدر والبيان ورمز الحساب واسمه " +
    "والمدين والدائن والعملة والمرجع. يعمل دائمًا."],
  "x.help.summary": ["One row for each journal, with its totals. It " +
    "always works.", "صف لكل قيد مع إجمالياته. يعمل دائمًا."],
  "x.help.xero": ["The columns Xero's own import guide names (Narration, " +
    "Date, Description, AccountCode, TaxRate, Amount), with the client's " +
    "account codes. Up to {limit} lines in one file. Compare the header " +
    "with the template your Xero gives, and verify with the client's " +
    "accountant.",
  "الأعمدة التي يسمّيها دليل الاستيراد الرسمي في Xero، مع رموز حسابات " +
    "العميل. حتى {limit} سطرًا في الملف. قارن الترويسة بالقالب الذي " +
    "يقدّمه Xero وتحقق مع محاسب العميل."],
  "x.help.qbo": ["The columns QuickBooks Online's own import guide names " +
    "(Journal No., Journal Date, Account Name, Journal/Description, " +
    "Debits, Credits), with the client's account names exactly as in " +
    "their chart. The guide gives no date format: choose it when you map " +
    "the file. Verify with the client's accountant.",
  "الأعمدة التي يسمّيها دليل الاستيراد الرسمي في QuickBooks Online، مع " +
    "أسماء حسابات العميل كما في دليله تمامًا. لا يذكر الدليل صيغة " +
    "التاريخ: اخترها عند ربط الأعمدة. تحقق مع محاسب العميل."],
  "x.from": ["From", "من"],
  "x.to": ["To", "إلى"],
  "x.format": ["File", "الملف"],
  "x.bom": ["Byte order mark, so Excel reads the file as UTF-8",
    "علامة ترتيب البايت ليقرأ Excel الملف بترميز UTF-8"],
  "x.checksum": ["Checksum row above the header: record count and the " +
    "total debits and credits",
  "صف تحقق فوق الترويسة: عدد السجلات وإجمالي المدين والدائن"],
  "x.checksumOff": ["Not in an import-ready file: the other system would " +
    "read it as a data row.",
  "ليس في ملف جاهز للاستيراد: سيقرؤه النظام الآخر صف بيانات."],
  "x.csvOnly": ["An import-ready file is CSV only.",
    "الملف الجاهز للاستيراد بصيغة CSV فقط."],
  "x.result": ["What the file holds", "ما يحمله الملف"],
  "x.journals": ["Journals", "القيود"],
  "x.records": ["Records", "السجلات"],
  "x.debits": ["Debits", "المدين"],
  "x.credits": ["Credits", "الدائن"],
  "x.ties": ["Equal to the trial balance for these dates.",
    "مطابق لميزان المراجعة لهذه التواريخ."],
  "x.tiesNot": ["Not equal to the trial balance for these dates. Nothing " +
    "is written.", "غير مطابق لميزان المراجعة لهذه التواريخ. لا يُكتب شيء."],
  "x.download": ["Download", "تنزيل"],
  "x.downloadCsv": ["Download CSV", "تنزيل CSV"],
  "x.downloadXlsx": ["Download Excel", "تنزيل Excel"],
  "x.done": ["Exported {file}. The books were not changed.",
    "تم تصدير {file}. لم تتغير الدفاتر."],
  "x.hidden": ["Amounts are hidden, so a file with amounts cannot be " +
    "made. Show amounts to export.",
  "المبالغ مخفية، فلا يمكن إنشاء ملف يحمل مبالغ. أظهر المبالغ للتصدير."],
  "x.empty": ["No journal is posted in these dates.",
    "لا قيد مرحَّل في هذه التواريخ."],
  "x.badDates": ["The first date is after the last.",
    "التاريخ الأول بعد الأخير."],
  "x.unmapped": ["These accounts have no client account yet: {codes}. " +
    "Map them in Setup, Accounting. The generic layouts work without a " +
    "mapping.",
  "لا حساب للعميل مقابل هذه الحسابات بعد: {codes}. اربطها في الإعدادات، " +
    "المحاسبة. الصيغتان العامتان تعملان دون ربط."],
  "x.unmappedLink": ["Open Setup, Accounting", "افتح الإعدادات، المحاسبة"],
  "x.tooMany": ["This file would hold {lines} lines. Xero takes up to " +
    "{limit} in one file: choose fewer dates.",
  "سيحمل الملف {lines} سطرًا. يقبل Xero حتى {limit} في الملف: اختر " +
    "تواريخ أقل."],
  "x.unbalanced": ["Journal {id} does not balance, so nothing was " +
    "written.", "القيد {id} غير متوازن، فلم يُكتب شيء."],
  "x.bad": ["The file could not be made.", "تعذّر إنشاء الملف."],
  "x.outside": ["Not for your seat", "ليست لمقعدك"],
  "x.loading": ["Loading the ledger", "جارٍ تحميل الدفتر"],
  "x.log": ["Export log", "سجل التصدير"],
  "x.logNone": ["Nothing has been exported yet.",
    "لم يُصدَّر شيء بعد."],
  "x.logLede": ["Who exported what, when, with the file's hash, record " +
    "count and totals. It is only added to.",
  "من صدّر ماذا ومتى، مع بصمة الملف وعدد السجلات والإجماليات. يُضاف إليه " +
    "فقط."],
  "x.col.when": ["Date", "التاريخ"],
  "x.col.by": ["By", "بواسطة"],
  "x.col.layout": ["Layout", "الصيغة"],
  "x.col.dates": ["Dates", "الفترة"],
  "x.col.file": ["File", "الملف"],
  "x.col.records": ["Records", "السجلات"],
  "x.col.debits": ["Debits", "المدين"],
  "x.col.credits": ["Credits", "الدائن"],
  "x.col.hash": ["Hash", "البصمة"],
  // Periods page.
  "x.exportedOn": ["Exported on {date}", "صُدِّر في {date}"],
  // Setup, Accounting.
  "a.title": ["Accounting", "المحاسبة"],
  "a.lede": ["Our accounts set against the client's own chart. The " +
    "client keeps its books elsewhere: this is what lets a journal " +
    "file be read there. Each change needs a reason and a second " +
    "person to sign it off.",
  "حساباتنا مقابل دليل حسابات العميل نفسه. يمسك العميل دفاتره في مكان " +
    "آخر: هذا ما يتيح قراءة ملف القيود هناك. كل تغيير يحتاج سببًا وشخصًا " +
    "ثانيًا يوقّعه."],
  "a.status": ["Journals touch {total} accounts; {n} have no client " +
    "account. An import-ready export stops until all do. The generic " +
    "layouts always work.",
  "تمس القيود {total} حسابًا؛ {n} منها بلا حساب للعميل. يتوقف التصدير " +
    "الجاهز للاستيراد حتى تُربط كلها. الصيغتان العامتان تعملان دائمًا."],
  "a.statusAll": ["Every account that journals touch has a client " +
    "account.", "لكل حساب تمسه القيود حساب مقابل للعميل."],
  "a.map": ["Account mapping", "ربط الحسابات"],
  "a.col.ours": ["Our account", "حسابنا"],
  "a.col.code": ["Client code", "رمز العميل"],
  "a.col.name": ["Client name", "اسم العميل"],
  "a.col.state": ["State", "الحالة"],
  "a.notMapped": ["Not mapped", "غير مربوط"],
  "a.mapped": ["Mapped", "مربوط"],
  "a.waiting": ["Waiting for sign-off", "بانتظار التوقيع"],
  "a.change": ["Change", "تغيير"],
  "a.remove": ["Remove", "إزالة"],
  "a.fieldCode": ["Client code", "رمز العميل"],
  "a.fieldName": ["Client name", "اسم العميل"],
  "a.fieldReason": ["Why this change", "سبب التغيير"],
  "a.pickChart": ["Pick from the client's chart", "اختر من دليل العميل"],
  "a.send": ["Ask for sign-off", "اطلب التوقيع"],
  "a.cancel": ["Cancel", "إلغاء"],
  "a.sent": ["Sent for sign-off. Nothing changes until a second person " +
    "signs it off.",
  "أُرسل للتوقيع. لا يتغير شيء حتى يوقّعه شخص ثانٍ."],
  "a.signOff": ["Sign off", "وقّع"],
  "a.decline": ["Decline", "ارفض"],
  "a.declineWhy": ["Why it is declined", "سبب الرفض"],
  "a.declineSend": ["Send", "أرسل"],
  "a.signed": ["Signed off. The mapping is in force.",
    "تم التوقيع. الربط ساري."],
  "a.declined": ["Declined. Nothing changed.", "تم الرفض. لم يتغير شيء."],
  "a.asked": ["{name} asked: {reason}", "{name} طلب: {reason}"],
  "a.chartAsk": ["Replace the client's chart ({n} accounts)",
    "استبدال دليل العميل ({n} حسابًا)"],
  "a.mapAsk": ["Map {ours} to {code} {name}", "ربط {ours} بـ {code} {name}"],
  "a.unmapAsk": ["Stop mapping {ours}", "إيقاف ربط {ours}"],
  "a.waitingList": ["Waiting for a second person", "بانتظار شخص ثانٍ"],
  "a.history": ["Changes made", "التغييرات"],
  "a.noHistory": ["No change has been signed off yet.",
    "لم يُوقَّع أي تغيير بعد."],
  "a.signedBy": ["Signed off by {name}", "وقّعه {name}"],
  "a.declinedBy": ["Declined by {name}: {note}", "رفضه {name}: {note}"],
  "a.chart": ["The client's chart", "دليل العميل"],
  "a.chartLede": ["Two columns, code then name. A dry run shows what " +
    "would be read before anything is asked. A code or name that starts " +
    "with = + - or @ is refused.",
  "عمودان: الرمز ثم الاسم. تُظهر التجربة ما سيُقرأ قبل أي طلب. يُرفض " +
    "رمز أو اسم يبدأ بـ = أو + أو - أو @."],
  "a.chartNone": ["No chart has been imported yet.",
    "لم يُستورد دليل بعد."],
  "a.chartHave": ["The chart in force has {n} accounts.",
    "الدليل الساري فيه {n} حسابًا."],
  "a.paste": ["Rows (code, name)", "الصفوف (الرمز، الاسم)"],
  "a.file": ["Or choose a CSV file", "أو اختر ملف CSV"],
  "a.dry": ["Dry run", "تجربة"],
  "a.dryOk": ["{n} accounts read. Nothing has been changed.",
    "قُرئ {n} حسابًا. لم يتغير شيء."],
  "a.dryBad": ["{n} problems. Nothing would be changed.",
    "{n} مشكلة. لن يتغير شيء."],
  "a.row": ["Row {row}", "الصف {row}"],
  "a.problem.empty-code": ["The code is empty", "الرمز فارغ"],
  "a.problem.empty-name": ["The name is empty", "الاسم فارغ"],
  "a.problem.duplicate-code": ["The code appears twice",
    "الرمز مكرر"],
  "a.problem.code-too-long": ["The code is longer than 40 characters",
    "الرمز أطول من 40 حرفًا"],
  "a.problem.name-too-long": ["The name is longer than 120 characters",
    "الاسم أطول من 120 حرفًا"],
  "a.problem.unsafe-text": ["Starts with = + - or @, or holds a " +
    "control character", "يبدأ بـ = أو + أو - أو @ أو يحوي رمز تحكم"],
  "a.problem.wrong-columns": ["It needs exactly two columns",
    "يلزم عمودان بالضبط"],
  "a.readOnly": ["You can read this. HR asks for a change and the " +
    "General manager signs it off.",
  "يمكنك القراءة فقط. تطلب الموارد البشرية التغيير ويوقّعه المدير العام."],
  "a.preview": ["Payroll posting preview", "معاينة ترحيل الرواتب"],
  "a.exportLink": ["Open Journal export", "افتح تصدير القيود"],
  // Why a step was refused.
  "why.need-reason": ["Give a reason of a few words.",
    "اكتب سببًا بكلمات قليلة."],
  "why.bad-chart": ["The chart has problems: run the dry run.",
    "في الدليل مشكلات: شغّل التجربة."],
  "why.empty-chart": ["The chart has no accounts.",
    "الدليل بلا حسابات."],
  "why.unknown-account": ["That is not one of our accounts.",
    "ليس هذا أحد حساباتنا."],
  "why.not-in-chart": ["That code and name are not in the client's " +
    "chart.", "هذا الرمز والاسم ليسا في دليل العميل."],
  "why.unsafe-text": ["A code or name may not start with = + - or @.",
    "لا يبدأ الرمز أو الاسم بـ = أو + أو - أو @."],
  "why.empty-client": ["Give the client's code and name.",
    "اكتب رمز العميل واسمه."],
  "why.already-waiting": ["A change to this is already waiting.",
    "تغيير على هذا ينتظر بالفعل."],
  "why.same-person": ["A second person signs off, not the one who " +
    "asked.", "يوقّع شخص ثانٍ، لا من طلب."],
  "why.no-change": ["That is already the mapping.",
    "هذا هو الربط الحالي."],
  "why.already-decided": ["That change was already decided.",
    "تم البت في هذا التغيير."],
  "why.need-decline-reason": ["Say why it is declined.",
    "اذكر سبب الرفض."],
  "why.no-request": ["That change is not there.", "هذا التغيير غير موجود."],
  "why.bad-export": ["That export record is not valid.",
    "سجل التصدير غير صالح."],
  // Tasks and the bell.
  "w.task": ["Sign off: account mapping change",
    "وقّع: تغيير ربط الحسابات"],
  "w.taskText": ["{name} asked for it with a reason.",
    "{name} طلبه مع السبب."],
  "w.noteWaiting": ["An account mapping change waits for you",
    "تغيير ربط حسابات بانتظارك"],
  "w.noteSigned": ["Your account mapping change was signed off",
    "تم توقيع تغيير ربط حساباتك"],
  "w.noteDeclined": ["Your account mapping change was declined",
    "تم رفض تغيير ربط حساباتك"],
  // The page that says no connector is on.
  "e.title": ["ERP connection", "الربط مع نظام المحاسبة"],
  "e.notice": ["No live connector is switched on. Journal export is " +
    "available. Connectors are added per client when they name their " +
    "system.",
  "لا موصّل مباشر مفعَّل. تصدير القيود متاح. تُضاف الموصّلات لكل عميل " +
    "عندما يسمّي نظامه."],
  "e.openExport": ["Open Journal export", "افتح تصدير القيود"],
  "e.openAccounting": ["Open Accounting", "افتح المحاسبة"],
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
export type Vars = Record<string, string | number>;

const fill = (text: string, vars: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = vars[k];
    return v === undefined ? all : String(v);
  });

/** One word in one language. */
export function say(lang: "en" | "ar", key: WordKey, vars: Vars = {})
  : string {
  const pair: Pair = WORDS[key];
  return fill(pair[lang === "ar" ? 1 : 0], vars);
}

export type Say = (key: WordKey, vars?: Vars) => string;

/** The words in the language the person reads. */
export function useSay(): Say {
  const { lang } = useLocale();
  return useCallback((key, vars) => say(lang, key, vars), [lang]);
}

export const whyWord = (w: Why): WordKey => `why.${w}` as WordKey;
