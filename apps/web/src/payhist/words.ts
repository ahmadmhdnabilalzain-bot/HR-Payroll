import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word of the salary history import and the bank records pages,
 * in English and Arabic, here and not in the shared catalogue. Saving
 * is "store" and "save", never "approved". A SWIFT code is checked for
 * its form only: the screens never say a code exists or that a bank
 * accepted it.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude and not
// native reviewed.
export const EN: Record<string, string> = {
  "na.title": "Not available",
  "na.body": "Salary history and bank records are for HR and the " +
    "General Manager. Your seat does not open them.",
  "imp.title": "Salary history import",
  "imp.honest": "Bring in past salary revisions from a file: from a " +
    "date, a person's monthly basic was an amount. This is history " +
    "only. It never changes today's pay or the pay run. A revision " +
    "that has not happened yet goes through Pay > Revisions and its " +
    "sign-off. Pay from before a person joined belongs under Pay " +
    "before joining.",
  "imp.cols": "Columns, in a header row: employee_id, effective_date " +
    "(year-month-day), basic_monthly (dirhams, a point for fils) and, " +
    "if you have it, reason.",
  "imp.text": "The file, pasted", "imp.choose": "Or choose a CSV file",
  "imp.hidden": "Amounts are hidden. Show amounts to paste or read a " +
    "file with pay in it.",
  "imp.sample": "Fill a sample file", "imp.check": "Check the file",
  "imp.clear": "Clear",
  "imp.read": "{n} rows read: {ok} ready, {bad} with problems.",
  "imp.problems": "Problems to fix", "imp.warnings": "To look at",
  "imp.row": "Row {line}, {column}: {what}",
  "imp.file": "The file: {what}",
  "imp.preview": "Preview",
  "imp.store": "Store {n} revisions",
  "imp.storeFix": "Fix every problem first: a file is stored whole.",
  "imp.hrOnly": "Only HR stores a file. You can read the preview.",
  "imp.imports": "Files stored",
  "imp.noImports": "No salary history has been imported yet.",
  "imp.importLine": "{n} revisions, stored by {who} on {date}",
  "imp.undo": "Take back", "imp.people": "People with history",
  "imp.prior": "Pay before joining",
  "w.last-differs": "{name}: the last row is not today's basic on " +
    "record. The record is not changed.",
  "col.person": "Person", "col.effective": "From",
  "col.before": "Basic before", "col.basic": "Monthly basic",
  "col.change": "Change", "col.reason": "Reason",
  "col.first": "First on record",
  "col.iban": "Account", "col.swift": "SWIFT code",
  "col.check": "Check",
  "p.missing-column": "the column {value} is missing",
  "p.no-rows": "there are no rows under the header",
  "p.too-many-rows": "more than {value} rows; split the file",
  "p.bad-file": "a quoted cell is not closed",
  "p.need-employee": "no employee id",
  "p.unknown-employee": "no employee {value} on record",
  "p.bad-date": "{value} is not a real date (year-month-day)",
  "p.before-joining": "{value} is before the person joined; record it " +
    "under Pay before joining",
  "p.in-future": "{value} has not happened yet; use Pay > Revisions",
  "p.bad-amount": "not an amount above zero in dirhams",
  "p.duplicate": "{value} is in the file twice for this person",
  "p.already-stored": "{value} is already stored for this person",
  "person.title": "Salary history: {name}",
  "person.sub": "Stored from imported files. Today's basic on record:",
  "person.none": "No history is stored for this person.",
  "person.from": "File {id}, row {line}",
  "person.back": "Salary history import",
  "person.notFound": "There is no such person.",
  "ex.title": "Change in monthly basic",
  "ex.summary": "The basic from this date less the basic before it, " +
    "both from the imported history.",
  "ex.first": "The first row on record for this person: there is no " +
    "basic before it in the history.",
  "ex.before": "Basic before", "ex.after": "Basic from this date",
  "ex.change": "Change",
  "ex.from": "Imported file, row {line}",
  "ex.rule": "History only: a stored revision does not change pay.",
  "ex.cite": "Owner ruling, LEDGER 24da row 37",
  "ex.scope": "Salary history as imported",
  "bank.title": "Bank records and SWIFT codes",
  "bank.honest": "Each person's account, shown by its last four digits, " +
    "and the SWIFT code of their bank. A SWIFT code is checked for its " +
    "form: 8 or 11 letters and digits, the country matching the " +
    "account's. The form being right does not mean the code exists; " +
    "only your bank can say that. The code is not used in any pay file.",
  "bank.sum": "{n} people: {set} with a SWIFT code, {none} without, " +
    "{bad} to look at.",
  "bank.none": "Not set", "bank.noIban": "No account on record",
  "bank.ok": "Form right", "bank.bad": "To look at",
  "bank.record": "Bank record: {name}",
  "bank.iban": "Account (IBAN)", "bank.country": "Account country",
  "bank.routing": "Bank routing code",
  "bank.swift": "SWIFT code",
  "bank.edit": "SWIFT code (8 or 11 letters and digits)",
  "bank.save": "Save the code", "bank.clear": "Clear the code",
  "bank.hrOnly": "Only HR changes a bank record.",
  "bank.history": "Changes",
  "bank.change": "{code}, saved by {who} on {date}",
  "bank.cleared": "Cleared by {who} on {date}",
  "bank.back": "Bank records and SWIFT codes",
  "bank.notFound": "There is no such person.",
  "sw.empty": "Enter the code.",
  "sw.length": "A SWIFT code has 8 or 11 letters and digits.",
  "sw.bank": "The first four must be letters (your bank).",
  "sw.country": "The fifth and sixth must be letters (the country).",
  "sw.location": "The seventh and eighth must be letters or digits.",
  "sw.branch": "The last three must be letters or digits (the branch).",
  "sw.country-differs": "The code's country is not the account's.",
  "toast.stored": "Stored. Today's pay is not changed.",
  "toast.undone": "Taken back.", "toast.swift": "SWIFT code saved.",
  "toast.cleared": "SWIFT code cleared.",
};

export const AR: Record<string, string> = {
  "na.title": "غير متاح",
  "na.body": "سجل الرواتب والسجلات البنكية للموارد البشرية والمدير " +
    "العام. مقعدك لا يفتحها.",
  "imp.title": "استيراد سجل الرواتب",
  "imp.honest": "استورد تعديلات الرواتب السابقة من ملف: ابتداءً من " +
    "تاريخ كان الراتب الأساسي الشهري للشخص مبلغاً معيناً. هذا سجل فقط. " +
    "لا يغيّر راتب اليوم ولا كشف الرواتب. التعديل الذي لم يحدث بعد يمر " +
    "عبر الرواتب > التعديلات وتوقيعها. الرواتب السابقة لانضمام الشخص " +
    "مكانها رواتب جهات العمل السابقة.",
  "imp.cols": "الأعمدة في صف العناوين: employee_id و effective_date " +
    "(سنة-شهر-يوم) و basic_monthly (بالدرهم، بنقطة للفلس) و reason " +
    "إن وُجد.",
  "imp.text": "الملف ملصوقاً", "imp.choose": "أو اختر ملف CSV",
  "imp.hidden": "المبالغ مخفية. أظهر المبالغ للصق ملف فيه رواتب أو " +
    "قراءته.",
  "imp.sample": "املأ ملفاً نموذجياً", "imp.check": "افحص الملف",
  "imp.clear": "امسح",
  "imp.read": "قُرئ {n} صفاً: {ok} جاهزة و{bad} فيها مشكلات.",
  "imp.problems": "مشكلات يجب إصلاحها", "imp.warnings": "للمراجعة",
  "imp.row": "الصف {line}، {column}: {what}",
  "imp.file": "الملف: {what}",
  "imp.preview": "معاينة",
  "imp.store": "احفظ {n} تعديلات",
  "imp.storeFix": "أصلح كل المشكلات أولاً: يُحفظ الملف كاملاً.",
  "imp.hrOnly": "الموارد البشرية وحدها تحفظ الملف. يمكنك قراءة المعاينة.",
  "imp.imports": "الملفات المحفوظة",
  "imp.noImports": "لم يُستورد أي سجل رواتب بعد.",
  "imp.importLine": "{n} تعديلات، حفظها {who} في {date}",
  "imp.undo": "استرجع", "imp.people": "أشخاص لهم سجل",
  "imp.prior": "رواتب جهات العمل السابقة",
  "w.last-differs": "{name}: الصف الأخير ليس الراتب الأساسي الحالي في " +
    "السجل. لا يتغير السجل.",
  "col.person": "الشخص", "col.effective": "ابتداءً من",
  "col.before": "الأساسي قبله", "col.basic": "الراتب الأساسي الشهري",
  "col.change": "التغيير", "col.reason": "السبب",
  "col.first": "أول ما في السجل",
  "col.iban": "الحساب", "col.swift": "رمز سويفت",
  "col.check": "الفحص",
  "p.missing-column": "العمود {value} غير موجود",
  "p.no-rows": "لا توجد صفوف تحت العناوين",
  "p.too-many-rows": "أكثر من {value} صف؛ قسّم الملف",
  "p.bad-file": "خلية بين علامتي اقتباس لم تُغلق",
  "p.need-employee": "لا يوجد رقم موظف",
  "p.unknown-employee": "لا يوجد موظف {value} في السجلات",
  "p.bad-date": "{value} ليس تاريخاً صحيحاً (سنة-شهر-يوم)",
  "p.before-joining": "{value} قبل انضمام الشخص؛ سجّله في رواتب جهات " +
    "العمل السابقة",
  "p.in-future": "{value} لم يحدث بعد؛ استخدم الرواتب > التعديلات",
  "p.bad-amount": "ليس مبلغاً أكبر من صفر بالدرهم",
  "p.duplicate": "{value} مذكور مرتين لهذا الشخص في الملف",
  "p.already-stored": "{value} محفوظ بالفعل لهذا الشخص",
  "person.title": "سجل الرواتب: {name}",
  "person.sub": "محفوظ من ملفات مستوردة. الراتب الأساسي الحالي في السجل:",
  "person.none": "لا يوجد سجل محفوظ لهذا الشخص.",
  "person.from": "الملف {id}، الصف {line}",
  "person.back": "استيراد سجل الرواتب",
  "person.notFound": "لا يوجد هذا الشخص.",
  "ex.title": "التغيير في الراتب الأساسي الشهري",
  "ex.summary": "الأساسي ابتداءً من هذا التاريخ ناقص الأساسي قبله، " +
    "وكلاهما من السجل المستورد.",
  "ex.first": "أول صف محفوظ لهذا الشخص: لا يوجد أساسي قبله في السجل.",
  "ex.before": "الأساسي قبله", "ex.after": "الأساسي ابتداءً من هذا التاريخ",
  "ex.change": "التغيير",
  "ex.from": "الملف المستورد، الصف {line}",
  "ex.rule": "سجل فقط: التعديل المحفوظ لا يغيّر الراتب.",
  "ex.cite": "قرار المالك، السجل 24da الصف 37",
  "ex.scope": "سجل الرواتب كما استُورد",
  "bank.title": "السجلات البنكية ورموز سويفت",
  "bank.honest": "حساب كل شخص بآخر أربعة أرقام، ورمز سويفت لبنكه. يُفحص " +
    "شكل رمز سويفت: 8 أو 11 حرفاً ورقماً، وبلده مطابق لبلد الحساب. صحة " +
    "الشكل لا تعني أن الرمز موجود؛ البنك وحده يقول ذلك. ملف الرواتب لا " +
    "يستخدم الرمز.",
  "bank.sum": "{n} أشخاص: {set} لهم رمز سويفت، {none} بدونه، {bad} " +
    "للمراجعة.",
  "bank.none": "غير محدد", "bank.noIban": "لا يوجد حساب في السجل",
  "bank.ok": "الشكل صحيح", "bank.bad": "للمراجعة",
  "bank.record": "السجل البنكي: {name}",
  "bank.iban": "الحساب (IBAN)", "bank.country": "بلد الحساب",
  "bank.routing": "رمز التوجيه البنكي",
  "bank.swift": "رمز سويفت",
  "bank.edit": "رمز سويفت (8 أو 11 حرفاً ورقماً)",
  "bank.save": "احفظ الرمز", "bank.clear": "امسح الرمز",
  "bank.hrOnly": "الموارد البشرية وحدها تغيّر السجل البنكي.",
  "bank.history": "التغييرات",
  "bank.change": "{code}، حفظه {who} في {date}",
  "bank.cleared": "مسحه {who} في {date}",
  "bank.back": "السجلات البنكية ورموز سويفت",
  "bank.notFound": "لا يوجد هذا الشخص.",
  "sw.empty": "اكتب الرمز.",
  "sw.length": "رمز سويفت 8 أو 11 حرفاً ورقماً.",
  "sw.bank": "الأربعة الأولى يجب أن تكون حروفاً (البنك).",
  "sw.country": "الخامس والسادس يجب أن يكونا حرفين (البلد).",
  "sw.location": "السابع والثامن حروف أو أرقام.",
  "sw.branch": "الثلاثة الأخيرة حروف أو أرقام (الفرع).",
  "sw.country-differs": "بلد الرمز ليس بلد الحساب.",
  "toast.stored": "حُفظ. لم يتغير راتب اليوم.",
  "toast.undone": "استُرجع.", "toast.swift": "حُفظ رمز سويفت.",
  "toast.cleared": "مُسح رمز سويفت.",
};

export type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

function fill(text: string, v: Vars): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));
}

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

export function useWords(): Say {
  return sayIn(useLocale().lang);
}
