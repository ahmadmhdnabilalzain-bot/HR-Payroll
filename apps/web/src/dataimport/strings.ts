// NEEDS NATIVE REVIEW: the Arabic text is authored by Claude.
import type { Lang } from "../i18n/types";

/**
 * Every word the data import shows, English and Arabic, with the same
 * placeholders in both. Kept in this folder so the module can be taken
 * out cleanly. Never the word "approved": sign off, book, decline.
 */
type Pair = { en: string; ar: string };

export const WORDS = {
  title: { en: "Data import", ar: "استيراد البيانات" },
  lede: { en: "Bring people and opening balances in from a file. Read " +
    "here in your browser: nothing is uploaded. Try it as a dry run " +
    "first; nothing is written until you commit a batch.",
  ar: "أدخل بيانات الأشخاص والأرصدة الافتتاحية من ملف. يُقرأ الملف هنا " +
    "في متصفحك دون رفع. جرّبه أولاً كتشغيل تجريبي؛ لا يُكتب شيء حتى " +
    "تثبّت دفعة." },
  outside: { en: "This page is not open to your role.",
    ar: "هذه الصفحة غير متاحة لدورك." },
  peopleFile: { en: "People file", ar: "ملف الأشخاص" },
  balancesFile: { en: "Opening balances file",
    ar: "ملف الأرصدة الافتتاحية" },
  peopleLede: { en: "Names, ids, dates, department, job title, " +
    "category and bank details.",
  ar: "الأسماء والأرقام والتواريخ والقسم والمسمى الوظيفي والفئة " +
    "والبيانات المصرفية." },
  balancesLede: { en: "From a previous payroll: year-to-date gross, " +
    "year-to-date deductions, leave balance days and gratuity accrued.",
  ar: "من كشف رواتب سابق: إجمالي السنة حتى الآن والاستقطاعات حتى الآن " +
    "ورصيد أيام الإجازة والمكافأة المستحقة." },
  settingsLink: { en: "Import settings", ar: "إعدادات الاستيراد" },
  batches: { en: "Batches", ar: "الدفعات" },
  none: { en: "No batch has been committed yet.",
    ar: "لم تُثبَّت أي دفعة بعد." },
  liveBatches: { en: "Batches standing", ar: "الدفعات القائمة" },
  rolledBack: { en: "Batches rolled back", ar: "الدفعات الملغاة" },
  importedPeople: { en: "People held by imports",
    ar: "الأشخاص المحفوظون بالاستيراد" },
  balanceRows: { en: "People with opening balances",
    ar: "أشخاص لديهم أرصدة افتتاحية" },
  batchLine: { en: "Batch {no}: {kind}, {when}",
    ar: "الدفعة {no}: {kind}، {when}" },
  overlayHead: { en: "People added or changed by imports",
    ar: "أشخاص أُضيفوا أو عُدّلوا بالاستيراد" },
  overlayNote: { en: "Held beside the company file. The company " +
    "file, headcounts and pay run are not changed.",
  ar: "محفوظون بجانب ملف الشركة. ملف الشركة وأعداد الموظفين وكشف " +
    "الرواتب لا تتغير." },
  balancesHead: { en: "Opening balances held",
    ar: "الأرصدة الافتتاحية المحفوظة" },
  step1: { en: "1. Pick or paste the file", ar: "١. اختر الملف أو الصقه" },
  pick: { en: "Pick a CSV file", ar: "اختر ملف CSV" },
  paste: { en: "Or paste the CSV text", ar: "أو الصق نص CSV" },
  read: { en: "Read the file", ar: "اقرأ الملف" },
  fileRead: { en: "{rows} rows read from {name}.",
    ar: "قُرئ {rows} صفاً من {name}." },
  fileName: { en: "File name", ar: "اسم الملف" },
  pastedName: { en: "pasted.csv", ar: "pasted.csv" },
  step2: { en: "2. Match the columns", ar: "٢. طابق الأعمدة" },
  notMapped: { en: "Not in the file", ar: "غير موجود في الملف" },
  required: { en: "(needed)", ar: "(مطلوب)" },
  asAt: { en: "Balances stand at", ar: "الأرصدة كما في" },
  asAtBad: { en: "Give a real date that is not after today.",
    ar: "أدخل تاريخاً حقيقياً لا يتجاوز اليوم." },
  step3: { en: "3. Dry run", ar: "٣. تشغيل تجريبي" },
  dryRun: { en: "Run the dry run", ar: "شغّل التجربة" },
  dryLede: { en: "Row by row. Nothing is written by a dry run.",
    ar: "صفاً صفاً. التشغيل التجريبي لا يكتب شيئاً." },
  step4: { en: "4. Commit as a batch", ar: "٤. ثبّت كدفعة" },
  commit: { en: "Commit batch", ar: "ثبّت الدفعة" },
  committed: { en: "Batch {no} committed.", ar: "تم تثبيت الدفعة {no}." },
  nothingToCommit: { en: "Nothing to commit: no new or changed rows.",
    ar: "لا شيء للتثبيت: لا صفوف جديدة أو معدّلة." },
  fixFile: { en: "Fix the file first.", ar: "أصلح الملف أولاً." },
  onlyHr: { en: "Only HR commits a batch.",
    ar: "الموارد البشرية وحدها تثبّت الدفعة." },
  new: { en: "New", ar: "جديد" },
  changed: { en: "Changed", ar: "معدّل" },
  unchanged: { en: "Unchanged", ar: "دون تغيير" },
  rejected: { en: "Rejected", ar: "مرفوض" },
  all: { en: "All", ar: "الكل" },
  rowsRead: { en: "Rows read", ar: "الصفوف المقروءة" },
  why: { en: "Why this number", ar: "لماذا هذا الرقم" },
  colRow: { en: "Row", ar: "الصف" },
  colId: { en: "Id", ar: "الرقم" },
  colResult: { en: "Result", ar: "النتيجة" },
  colDetail: { en: "Detail", ar: "التفاصيل" },
  colGross: { en: "Gross to date", ar: "الإجمالي حتى الآن" },
  colDeductions: { en: "Deductions to date",
    ar: "الاستقطاعات حتى الآن" },
  colLeave: { en: "Leave days", ar: "أيام الإجازة" },
  colGratuity: { en: "Gratuity accrued", ar: "المكافأة المستحقة" },
  colName: { en: "Name", ar: "الاسم" },
  totals: { en: "Totals of the rows that would be written",
    ar: "مجاميع الصفوف التي ستُكتب" },
  totalGross: { en: "Gross to date", ar: "الإجمالي حتى الآن" },
  totalDeductions: { en: "Deductions to date",
    ar: "الاستقطاعات حتى الآن" },
  totalLeave: { en: "Leave days", ar: "أيام الإجازة" },
  totalGratuity: { en: "Gratuity accrued", ar: "المكافأة المستحقة" },
  days: { en: "{n} days", ar: "{n} يوماً" },
  rowsWord: { en: "{n} rows", ar: "{n} صفاً" },
  kindPeople: { en: "people", ar: "أشخاص" },
  kindBalances: { en: "opening balances", ar: "أرصدة افتتاحية" },
  back: { en: "Back to Data import", ar: "العودة إلى استيراد البيانات" },
  batchTitle: { en: "Import batch {no}", ar: "دفعة الاستيراد {no}" },
  notFound: { en: "This batch is not here.",
    ar: "هذه الدفعة غير موجودة." },
  status: { en: "Status", ar: "الحالة" },
  stLive: { en: "Standing", ar: "قائمة" },
  stPending: { en: "Waiting for the General manager",
    ar: "بانتظار المدير العام" },
  stRolled: { en: "Rolled back", ar: "ملغاة" },
  by: { en: "Committed by", ar: "ثبّتها" },
  on: { en: "Date", ar: "التاريخ" },
  hashName: { en: "File name hash", ar: "بصمة اسم الملف" },
  hashContent: { en: "File hash", ar: "بصمة الملف" },
  history: { en: "History", ar: "السجل" },
  hCommitted: { en: "Committed", ar: "ثُبّتت" },
  hRequested: { en: "Roll back asked for", ar: "طُلب الإلغاء" },
  hSigned: { en: "Roll back signed off", ar: "وُقّع على الإلغاء" },
  hCancelled: { en: "Roll back withdrawn", ar: "سُحب طلب الإلغاء" },
  hRolled: { en: "Rolled back", ar: "أُلغيت" },
  rollbackHead: { en: "Roll back this batch", ar: "إلغاء هذه الدفعة" },
  rollbackLede: { en: "The rows leave the overlay and the batch shows " +
    "rolled back. The batch and its history stay.",
  ar: "تخرج الصفوف من الطبقة وتظهر الدفعة ملغاة. تبقى الدفعة وسجلها." },
  rollbackGm: { en: "The General manager signs this off after HR.",
    ar: "يوقّع المدير العام على ذلك بعد الموارد البشرية." },
  rollbackHr: { en: "HR alone rolls a batch back (the General manager " +
    "is not asked).",
  ar: "الموارد البشرية وحدها تلغي الدفعة (لا يُطلب المدير العام)." },
  reason: { en: "Reason for rolling back", ar: "سبب الإلغاء" },
  reasonShort: { en: "Write a reason of at least 3 characters.",
    ar: "اكتب سبباً لا يقل عن ٣ أحرف." },
  rollbackDo: { en: "Roll back batch", ar: "ألغِ الدفعة" },
  rollbackAsk: { en: "Ask for the roll back", ar: "اطلب الإلغاء" },
  sign: { en: "Sign off the roll back", ar: "وقّع على الإلغاء" },
  withdraw: { en: "Withdraw the request", ar: "اسحب الطلب" },
  rolledDone: { en: "Batch {no} rolled back.",
    ar: "أُلغيت الدفعة {no}." },
  rolledAsked: { en: "Roll back of batch {no} sent to the General " +
    "manager.", ar: "أُرسل إلغاء الدفعة {no} إلى المدير العام." },
  reasonGiven: { en: "Reason given", ar: "السبب المذكور" },
  rowsHead: { en: "Rows in this batch", ar: "صفوف هذه الدفعة" },
  settingsTitle: { en: "Import settings", ar: "إعدادات الاستيراد" },
  settingId: { en: "dataimport.rollbackNeedsGm",
    ar: "dataimport.rollbackNeedsGm" },
  settingLabel: { en: "A roll back needs the General manager's sign off",
    ar: "يحتاج الإلغاء إلى توقيع المدير العام" },
  settingNote: { en: "Off: HR alone rolls a batch back. On: HR asks, " +
    "then the General manager signs off. A company policy, not a rule " +
    "of the product.",
  ar: "متوقف: تلغي الموارد البشرية الدفعة وحدها. مفعّل: تطلب " +
    "الموارد البشرية ثم يوقّع المدير العام. سياسة الشركة وليست قاعدة " +
    "في المنتج." },
  extraId: { en: "dataimport.extraChecks",
    ar: "dataimport.extraChecks" },
  extraLabel: { en: "Run the extra import checks",
    ar: "تشغيل فحوص الاستيراد الإضافية" },
  extraNote: { en: "Off: a dry run shows only today's findings. On: it " +
    "also checks that an IBAN has the length its country uses and that " +
    "no account appears twice in a people file. The extra findings are " +
    "notes; they do not reject a row. A company policy.",
  ar: "متوقف: يعرض التشغيل التجريبي النتائج المعتادة فقط. مفعّل: يفحص " +
    "أيضاً أن طول رقم الآيبان يوافق بلده وأن حساباً لا يتكرر في ملف " +
    "الأشخاص. النتائج الإضافية ملاحظات ولا ترفض أي صف. سياسة الشركة." },
  extraRow: { en: "Row {row}: {text}", ar: "الصف {row}: {text}" },
  save: { en: "Save setting", ar: "احفظ الإعداد" },
  saved: { en: "Setting saved as version {n}.",
    ar: "حُفظ الإعداد في النسخة {n}." },
  version: { en: "Version in force: {n}", ar: "النسخة السارية: {n}" },
  // Reasons a row is rejected.
  "r.missing-id": { en: "No id on the row", ar: "لا رقم في الصف" },
  "r.bad-id": { en: "The id is not valid", ar: "الرقم غير صالح" },
  "r.duplicate-in-file": { en: "The same person is on an earlier row",
    ar: "الشخص نفسه في صف سابق" },
  "r.missing-name": { en: "A new person needs a name",
    ar: "الشخص الجديد يحتاج إلى اسم" },
  "r.bad-name": { en: "Not a valid name", ar: "اسم غير صالح" },
  "r.bad-date": { en: "Not a real date", ar: "تاريخ غير حقيقي" },
  "r.date-range": { en: "The date is out of range",
    ar: "التاريخ خارج النطاق" },
  "r.bad-bank": { en: "The account number is not valid",
    ar: "رقم الحساب غير صالح" },
  "r.formula": { en: "Text that starts like a formula",
    ar: "نص يبدأ كصيغة" },
  "r.too-many-cells": { en: "More cells than columns",
    ar: "خلايا أكثر من الأعمدة" },
  "r.unknown-person": { en: "No such person is known",
    ar: "لا يوجد شخص بهذا الرقم" },
  "r.missing-value": { en: "A figure is missing",
    ar: "رقم ناقص" },
  "r.bad-amount": { en: "Not a valid amount", ar: "مبلغ غير صالح" },
  "r.bad-days": { en: "Not a valid number of days",
    ar: "عدد أيام غير صالح" },
  "r.deductions-over-gross": { en: "Deductions are more than gross",
    ar: "الاستقطاعات أكثر من الإجمالي" },
  // File problems.
  "p.empty": { en: "The file is empty.", ar: "الملف فارغ." },
  "p.no-rows": { en: "The file has a header and no rows.",
    ar: "في الملف عنوان بلا صفوف." },
  "p.too-big": { en: "The file is too large.", ar: "الملف كبير جداً." },
  "p.too-many-rows": { en: "More than 5,000 rows: split the file.",
    ar: "أكثر من ٥٠٠٠ صف: قسّم الملف." },
  "p.missing-column": { en: "No column is matched to {field}.",
    ar: "لا عمود مطابق لـ {field}." },
  // Field names.
  "f.personId": { en: "Staff id", ar: "الرقم الوظيفي" },
  "f.nameEn": { en: "Name (English)", ar: "الاسم (إنجليزي)" },
  "f.nameAr": { en: "Name (Arabic)", ar: "الاسم (عربي)" },
  "f.joinedOn": { en: "Joined on", ar: "تاريخ التعيين" },
  "f.dateOfBirth": { en: "Date of birth", ar: "تاريخ الميلاد" },
  "f.department": { en: "Department", ar: "القسم" },
  "f.jobTitle": { en: "Job title", ar: "المسمى الوظيفي" },
  "f.category": { en: "Category", ar: "الفئة" },
  "f.bankName": { en: "Bank", ar: "البنك" },
  "f.iban": { en: "Account number", ar: "رقم الحساب" },
  "f.ytdGross": { en: "Year-to-date gross",
    ar: "إجمالي السنة حتى الآن" },
  "f.ytdDeductions": { en: "Year-to-date deductions",
    ar: "استقطاعات السنة حتى الآن" },
  "f.leaveDays": { en: "Leave balance days", ar: "أيام رصيد الإجازة" },
  "f.gratuity": { en: "Gratuity accrued", ar: "المكافأة المستحقة" },
  // Explain drawers.
  "x.scope": { en: "Data import", ar: "استيراد البيانات" },
  "x.file": { en: "File", ar: "الملف" },
  "x.fromFile": { en: "The file you read", ar: "الملف الذي قرأته" },
  "x.rowsRead": { en: "Rows read", ar: "الصفوف المقروءة" },
  "x.lessOther": { en: "Less {bucket} rows", ar: "ناقص الصفوف: {bucket}" },
  "x.rowsAre": { en: "Rows ({bucket}): {list}",
    ar: "الصفوف ({bucket}): {list}" },
  "x.noRows": { en: "none", ar: "لا شيء" },
  "x.ruleNew": { en: "A row is new when its id is not known: not in " +
    "the company file and not in a batch that stands.",
  ar: "الصف جديد عندما لا يكون رقمه معروفاً: ليس في ملف الشركة ولا في " +
    "دفعة قائمة." },
  "x.ruleChanged": { en: "A row is changed when the id is known and a " +
    "cell that is not blank differs from what is held.",
  ar: "الصف معدّل عندما يكون الرقم معروفاً وتختلف خلية غير فارغة عما " +
    "هو محفوظ." },
  "x.ruleUnchanged": { en: "A row is unchanged when every cell given " +
    "equals what is held. A blank cell never changes anything.",
  ar: "الصف دون تغيير عندما تساوي كل خلية مذكورة ما هو محفوظ. الخلية " +
    "الفارغة لا تغيّر شيئاً." },
  "x.ruleRejected": { en: "A row is rejected when an id is missing or " +
    "repeated, a date is not real, a figure cannot be read or the " +
    "person is not known. Rejected rows are never written.",
  ar: "يُرفض الصف عند غياب الرقم أو تكراره أو تاريخ غير حقيقي أو رقم " +
    "غير مقروء أو شخص غير معروف. لا تُكتب الصفوف المرفوضة." },
  "x.cite": { en: "The import rules on this page",
    ar: "قواعد الاستيراد في هذه الصفحة" },
  "x.notWritten": { en: "A dry run writes nothing.",
    ar: "التشغيل التجريبي لا يكتب شيئاً." },
  "x.rejectedLeft": { en: "{n} rejected rows are left out of the totals.",
    ar: "تُستبعد {n} صفوف مرفوضة من المجاميع." },
  "x.totalOf": { en: "{what}: total of the rows to write",
    ar: "{what}: مجموع الصفوف التي ستُكتب" },
  "x.newRows": { en: "New rows", ar: "الصفوف الجديدة" },
  "x.changedRows": { en: "Changed rows", ar: "الصفوف المعدّلة" },
  "x.live": { en: "Batches standing", ar: "الدفعات القائمة" },
  "x.committed": { en: "Batches committed", ar: "الدفعات المثبّتة" },
  "x.rolled": { en: "Less batches rolled back",
    ar: "ناقص الدفعات الملغاة" },
  "x.peopleHeld": { en: "People held by imports",
    ar: "الأشخاص المحفوظون بالاستيراد" },
  "x.balancesHeld": { en: "People with opening balances",
    ar: "أشخاص لديهم أرصدة افتتاحية" },
  "x.fromBatches": { en: "Batches that stand", ar: "الدفعات القائمة" },
  "x.peopleStep": { en: "People in batch {no}", ar: "أشخاص الدفعة {no}" },
  "x.overlapNote": { en: "A person in two batches is counted once.",
    ar: "الشخص في دفعتين يُحسب مرة واحدة." },
  // Bell and to do.
  "n.title": { en: "Roll back of batch {no} waits for you",
    ar: "إلغاء الدفعة {no} بانتظارك" },
  "n.body": { en: "HR asked to roll back an import batch. Read it, then " +
    "sign it off or leave it.",
  ar: "طلبت الموارد البشرية إلغاء دفعة استيراد. اقرأها ثم وقّع أو اتركها." },
  "n.done": { en: "Roll back of batch {no} signed off",
    ar: "وُقّع على إلغاء الدفعة {no}" },
  "n.doneBody": { en: "The General manager signed off the roll back.",
    ar: "وقّع المدير العام على الإلغاء." },
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;

export function say(lang: Lang, key: WordKey,
  vars: Record<string, string | number> = {}): string {
  const text: string = WORDS[key][lang];
  return text.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = vars[k];
    return v === undefined ? all : String(v);
  });
}
