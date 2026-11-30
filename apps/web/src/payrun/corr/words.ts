import { useLocale } from "../../i18n/LocaleProvider";
import { wordVars } from "../../tenant/tenant";

/**
 * Every word of the pay-run corrections, in English and Arabic, here
 * and not in the shared catalogue (the module owns its own text).
 * Decisions are "sign off", "decline" and "void", never "approved".
 * Nothing here claims a file was accepted or a rule was met: it records
 * what a named person did.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude and
// checked by the advisor method, not native reviewed.
export const EN = {
  "title": "Corrections to this pay run",
  "lede": "A correction is its own record. The run, its figures and its " +
    "sign-off are never changed. HR prepares it, then it is signed off " +
    "along the run's own chain, a different person at each step.",
  "norecall.title": "No recall once a file exists",
  "norecall.body": "Once the {salaryFile} is issued the run is not " +
    "recalled and the file is not edited. A change then is a correction: " +
    "money owed to a person is a rectification payment, money owed back " +
    "is a deduction carried into next month's run.",
  "new": "Correct this run",
  "back": "Back to the corrections",
  "list.empty": "No correction has been prepared for this run.",
  "list.heading": "Corrections",
  "col.prepared": "Prepared", "col.reason": "Reason",
  "col.people": "People", "col.to": "Owed to people",
  "col.back": "Owed back", "col.status": "Status", "col.open": "Open",
  "open": "Open correction",
  "st.draft": "Waiting for sign-off", "st.signed-off": "Signed off",
  "st.declined": "Declined", "st.void": "Voided",
  "wait.run": "This run is not signed off yet. A correction is for a run " +
    "that has been signed off.",
  "wait.seat": "Only HR prepares a correction.",
  "form.title": "Correct this run",
  "form.lede": "Add one line for each difference, then say why. Nothing " +
    "changes until the correction is signed off.",
  "form.person": "Person", "form.choose": "Choose a person",
  "form.kind": "Which line was wrong",
  "kind.overtime": "Overtime", "kind.deduction": "A deduction",
  "kind.other": "Another line",
  "form.amount": "Difference in AED, for example 120",
  "form.dir": "Which way the money goes",
  "dir.owed-to-person": "Owed to the person",
  "dir.owed-back": "Owed back to the company",
  "form.onFile": "This line changes what the {salaryFile} pays this person",
  "form.onFileHelp": "Only before the file is issued. After that the " +
    "file is never edited.",
  "form.note": "Note on this line (optional)",
  "form.add": "Add the line",
  "form.lines": "Lines in this correction",
  "form.noLines": "No line yet. Add at least one.",
  "form.remove": "Remove line",
  "form.reason": "Why the run was wrong (at least three letters)",
  "form.prepare": "Prepare the correction",
  "form.cancel": "Cancel",
  "form.badPerson": "Choose the person.",
  "form.badAmount": "Enter the difference in dirhams, above zero.",
  "form.badReason": "Say what was wrong, in a few words.",
  "form.needLine": "Add at least one line first.",
  "toast.prepared": "Correction prepared. It waits for the next sign-off.",
  "toast.signed": "Step signed.",
  "toast.signedOff": "Correction signed off. Its effects are recorded.",
  "toast.declined": "Correction declined.",
  "toast.voided": "Correction voided.",
  "page.title": "Correction to the pay run",
  "page.reason": "Why",
  "page.lines": "Lines",
  "page.chain": "Who signs off this correction",
  "row.prepared": "Prepared by HR",
  "row.checked": "Checked by Finance",
  "row.signed": "Signed off",
  "row.waitFinance": "Waiting for Finance",
  "row.waitFinal": "Waiting for the General Manager",
  "row.notYet": "Not yet",
  "row.code": "Signed with a recent code",
  "mfa.title": "The last step needs a recent code",
  "mfa.body": "The person who gives the last signature types a recent code " +
    "from their authenticator app. In this demo no code is checked.",
  "mfa.field": "Recent code (six digits)",
  "act.sign": "Sign this step",
  "act.signOff": "Sign off the correction",
  "act.decline": "Decline",
  "act.void": "Void this draft",
  "next": "Next: {who}",
  "why.next": "A different person signs each step. You prepared or signed " +
    "an earlier step.",
  "why.seat": "This step is for another seat.",
  "why.code": "Type the six digits of a recent code.",
  "why.closed": "This correction has been decided or voided already.",
  "why.run": "The run is not signed off.",
  "refused": "Refused",
  "fx.title": "What signing off did",
  "fx.none": "Nothing yet. The effects are recorded when the last step " +
    "signs.",
  "fx.rectification": "Rectification payment, pending",
  "fx.rectificationText": "Owed to the person. An Other payment " +
    "(rectification) takes it over; it is not part of this run.",
  "fx.deduction": "Deduction carried to next month",
  "fx.deductionText": "Owed back. It is taken from next month's pay, " +
    "reference {ref}.",
  "fx.salary-file": "Line on a superseding file",
  "fx.salaryFileText": "The run's next {salaryFile} carries this " +
    "difference; the file already made is never edited.",
  "fx.open": "Open Other payments",
  "fx.net": "Net for this person",
  "fx.explain": "How this was worked out",
  "ex.title": "Correction effect",
  "ex.summary": "Lines for one person are netted: money owed to the " +
    "person less money owed back.",
  "ex.owedTo": "Owed to the person", "ex.owedBack": "Owed back",
  "ex.net": "Net", "ex.from": "This correction",
  "ex.rule": "Only the amounts typed on this correction are used. The " +
    "run and its payslips are not recalculated.",
  "ex.scope": "This demo company",
  "ex.rectification": "The net is owed to the person: a rectification " +
    "payment is pending.",
  "ex.deduction": "The net is owed back: a deduction is carried into " +
    "next month.",
  "ex.salary-file": "The line changes the file: it goes on the next " +
    "file for the run.",
  "total.to": "Owed to people", "total.back": "Owed back",
  "acct.title": "Account details (older corrections)",
  "acct.before": "Before the {salaryFile} exists, a wrong account " +
    "number is put right on the Fix step of the run.",
  "acct.open": "Open the Fix step",
  "acct.after": "A usable {salaryFile} exists for this run, so its " +
    "accounts cannot be corrected. The run is not recalled: a change " +
    "now is a rectification, or an adjustment in next month's payroll.",
  "audit.title": "Audit trail",
  "audit.body": "Each step here writes one line to the audit trail: " +
    "who, what and when, never an amount.",
  "audit.open": "Open the audit trail",
  "na.title": "Not available",
  "na.body": "Corrections to a pay run are for HR and the General " +
    "Manager.",
  "who.nobody": "No one",
} as const;

type Key = keyof typeof EN;
type Words = Record<Key, string>;

export const AR: Words = {
  "title": "تصحيحات هذا الكشف",
  "lede": "التصحيح سجلّ قائم بذاته. لا يتغير الكشف ولا أرقامه ولا " +
    "توقيعه. تعدّه الموارد البشرية ثم يوقَّع على سلسلة الكشف نفسها، " +
    "وبشخص مختلف في كل خطوة.",
  "norecall.title": "لا استرجاع بعد إصدار الملف",
  "norecall.body": "بعد إصدار {salaryFile} لا يُسترجع الكشف ولا يُعدَّل " +
    "الملف. التغيير بعدها تصحيح: ما هو مستحق للشخص دفعة تصويب، وما هو " +
    "مستحق للشركة خصم يُرحَّل إلى كشف الشهر القادم.",
  "new": "صحّح هذا الكشف",
  "back": "عودة إلى التصحيحات",
  "list.empty": "لم يُعدّ أي تصحيح لهذا الكشف.",
  "list.heading": "التصحيحات",
  "col.prepared": "الإعداد", "col.reason": "السبب",
  "col.people": "الأشخاص", "col.to": "مستحق للأشخاص",
  "col.back": "مستحق للشركة", "col.status": "الحالة", "col.open": "فتح",
  "open": "افتح التصحيح",
  "st.draft": "بانتظار التوقيع", "st.signed-off": "تم التوقيع",
  "st.declined": "مرفوض", "st.void": "ملغى",
  "wait.run": "لم يُوقَّع هذا الكشف بعد. التصحيح لكشف تم توقيعه.",
  "wait.seat": "الموارد البشرية وحدها تعدّ التصحيح.",
  "form.title": "صحّح هذا الكشف",
  "form.lede": "أضف سطراً لكل فرق ثم اذكر السبب. لا يتغير شيء حتى " +
    "يُوقَّع التصحيح.",
  "form.person": "الشخص", "form.choose": "اختر شخصاً",
  "form.kind": "أي سطر كان خاطئاً",
  "kind.overtime": "العمل الإضافي", "kind.deduction": "خصم",
  "kind.other": "سطر آخر",
  "form.amount": "الفرق بالدرهم، مثلاً 120",
  "form.dir": "اتجاه المبلغ",
  "dir.owed-to-person": "مستحق للشخص",
  "dir.owed-back": "مستحق للشركة",
  "form.onFile": "هذا السطر يغيّر ما يدفعه {salaryFile} لهذا الشخص",
  "form.onFileHelp": "قبل إصدار الملف فقط. بعد ذلك لا يُعدَّل الملف " +
    "أبداً.",
  "form.note": "ملاحظة على هذا السطر (اختياري)",
  "form.add": "أضف السطر",
  "form.lines": "أسطر هذا التصحيح",
  "form.noLines": "لا سطر بعد. أضف سطراً واحداً على الأقل.",
  "form.remove": "احذف السطر",
  "form.reason": "لماذا كان الكشف خاطئاً (ثلاثة أحرف على الأقل)",
  "form.prepare": "أعدّ التصحيح",
  "form.cancel": "إلغاء",
  "form.badPerson": "اختر الشخص.",
  "form.badAmount": "أدخل الفرق بالدرهم، أكبر من صفر.",
  "form.badReason": "اذكر الخطأ في بضع كلمات.",
  "form.needLine": "أضف سطراً واحداً على الأقل أولاً.",
  "toast.prepared": "أُعدّ التصحيح. ينتظر التوقيع التالي.",
  "toast.signed": "تم توقيع الخطوة.",
  "toast.signedOff": "تم توقيع التصحيح. سُجّلت آثاره.",
  "toast.declined": "رُفض التصحيح.",
  "toast.voided": "أُلغي التصحيح.",
  "page.title": "تصحيح لكشف الرواتب",
  "page.reason": "السبب",
  "page.lines": "الأسطر",
  "page.chain": "من يوقّع هذا التصحيح",
  "row.prepared": "أعدّته الموارد البشرية",
  "row.checked": "راجعته المالية",
  "row.signed": "تم التوقيع",
  "row.waitFinance": "بانتظار المالية",
  "row.waitFinal": "بانتظار المدير العام",
  "row.notYet": "ليس بعد",
  "row.code": "وُقّع برمز حديث",
  "mfa.title": "الخطوة الأخيرة تحتاج رمزاً حديثاً",
  "mfa.body": "من يعطي التوقيع الأخير يكتب رمزاً حديثاً من تطبيق " +
    "المصادقة. في هذا العرض لا يُتحقَّق من الرمز.",
  "mfa.field": "رمز حديث (ستة أرقام)",
  "act.sign": "وقّع هذه الخطوة",
  "act.signOff": "وقّع التصحيح",
  "act.decline": "ارفض",
  "act.void": "ألغِ هذه المسودة",
  "next": "التالي: {who}",
  "why.next": "كل خطوة بشخص مختلف. أنت أعددت أو وقّعت خطوة سابقة.",
  "why.seat": "هذه الخطوة لمقعد آخر.",
  "why.code": "اكتب الأرقام الستة لرمز حديث.",
  "why.closed": "تم البت في هذا التصحيح أو إلغاؤه من قبل.",
  "why.run": "لم يُوقَّع الكشف.",
  "refused": "رُفض",
  "fx.title": "ما فعله التوقيع",
  "fx.none": "لا شيء بعد. تُسجَّل الآثار عند توقيع الخطوة الأخيرة.",
  "fx.rectification": "دفعة تصويب، قيد الانتظار",
  "fx.rectificationText": "مستحق للشخص. تتولاه دفعة أخرى (تصويب) " +
    "وليس جزءاً من هذا الكشف.",
  "fx.deduction": "خصم مُرحَّل إلى الشهر القادم",
  "fx.deductionText": "مستحق للشركة. يُخصم من راتب الشهر القادم، " +
    "المرجع {ref}.",
  "fx.salary-file": "سطر في ملف لاحق يحلّ محلّه",
  "fx.salaryFileText": "يحمل {salaryFile} التالي للكشف هذا الفرق؛ " +
    "والملف الذي أُنشئ لا يُعدَّل أبداً.",
  "fx.open": "افتح الدفعات الأخرى",
  "fx.net": "الصافي لهذا الشخص",
  "fx.explain": "كيف حُسب هذا",
  "ex.title": "أثر التصحيح",
  "ex.summary": "تُجمع أسطر الشخص الواحد: المستحق للشخص ناقص " +
    "المستحق للشركة.",
  "ex.owedTo": "مستحق للشخص", "ex.owedBack": "مستحق للشركة",
  "ex.net": "الصافي", "ex.from": "هذا التصحيح",
  "ex.rule": "تُستخدم فقط المبالغ المكتوبة في هذا التصحيح. لا يُعاد " +
    "حساب الكشف ولا قسائمه.",
  "ex.scope": "شركة العرض هذه",
  "ex.rectification": "الصافي مستحق للشخص: دفعة التصويب قيد الانتظار.",
  "ex.deduction": "الصافي مستحق للشركة: خصم يُرحَّل إلى الشهر القادم.",
  "ex.salary-file": "السطر يغيّر الملف: يدخل في الملف التالي للكشف.",
  "total.to": "مستحق للأشخاص", "total.back": "مستحق للشركة",
  "acct.title": "بيانات الحساب (التصحيحات الأقدم)",
  "acct.before": "قبل وجود {salaryFile} يُصحَّح رقم الحساب الخاطئ في " +
    "خطوة الإصلاح من الكشف.",
  "acct.open": "افتح خطوة الإصلاح",
  "acct.after": "يوجد {salaryFile} صالح لهذا الكشف، لذلك لا يمكن " +
    "تصحيح حساباته. الكشف لا يُسترجع: التغيير الآن تصويب، أو تعديل في " +
    "رواتب الشهر القادم.",
  "audit.title": "سجل التدقيق",
  "audit.body": "كل خطوة هنا تكتب سطراً في سجل التدقيق: من وماذا ومتى، " +
    "ولا مبلغاً أبداً.",
  "audit.open": "افتح سجل التدقيق",
  "na.title": "غير متاح",
  "na.body": "تصحيحات كشف الرواتب للموارد البشرية والمدير العام.",
  "who.nobody": "لا أحد",
};

type Vars = Record<string, string | number>;
export type Say = (k: Key, v?: Vars) => string;

function fill(text: string, v: Vars): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));
}

/** Read when called, never at load: the tenant's words are filled in. */
export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k], { ...wordVars(lang), ...v });

/** The module's words in the page's language. */
export function useCorrWords(): Say {
  return sayIn(useLocale().lang);
}
