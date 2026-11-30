import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word of the Other payments screens, in English and Arabic,
 * here and not in the shared catalogue. Decisions are "check",
 * "sign off" and "decline", never "approved". "Not a payroll" is on
 * every screen and in every export of these payments. Nothing here
 * claims a payment is lawful or that an institution accepted it: the
 * payment record is what a named person typed.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude and
// checked by the advisor method, not native reviewed.
export const EN = {
  "not.payroll": "Not a payroll",
  "who.hidden": "A person (name not shown to your seat)",
  "na.title": "Not available",
  "na.body": "Other payments are for HR, the General Manager and the " +
    "Finance seat. Your seat does not open them.",
  "list.title": "Other payments",
  "list.honest": "Anything paid outside the month's payroll is an Other " +
    "payment: a bonus, a commission, a reimbursement, or a " +
    "rectification. It has its own sign-off, its own payment record and " +
    "its own entries in the books, and it never changes the month's " +
    "payroll or its totals.",
  "list.none": "No Other payment has been made yet.",
  "list.state": "{n} waiting for you", "list.clear": "Nothing waiting",
  "list.waits": "Waiting for {who}",
  "list.you": "(you)",
  "els.title": "Handled in their own screens",
  "els.sub": "These keep their own screens and figures. They are listed " +
    "here by type, read only.",
  "els.count": "{n} bonus runs made here",
  "els.leaveAdv": "{n} requests made here",
  "earlier.title": "Earlier payments",
  "earlier.sub": "Paid or declined before this month's run, kept for the " +
    "record. They are in no run total and have no step left to take.",
  "earlier.paid": "Paid {date}, reference {ref}",
  "earlier.declined": "Declined {date}: {why}",
  "earlier.n1": "Commission for the third quarter",
  "earlier.n2": "Travel to a client visit, receipts checked",
  "earlier.n3": "One-off relocation allowance",
  "earlier.n4": "Bonus for finishing the project on time",
  "earlier.n5": "Rectification of a pay error found after payment",
  "earlier.n6": "A spot bonus asked for outside the bonus policy",
  "earlier.n7": "A claim with no receipt",
  "earlier.w6": "it is outside the bonus policy",
  "earlier.w7": "no receipt was attached",
  "act.new": "New Other payment",
  "act.save": "Save the draft", "act.cancel": "Cancel",
  "act.send": "Send for sign-off", "act.edit": "Edit the draft",
  "act.check": "Check", "act.signOff": "Sign off",
  "act.decline": "Decline", "act.declineWhy": "Reason, if you decline",
  "act.undo": "Take back my step", "act.paid": "Record as paid",
  "type.bonus": "Bonus", "type.commission": "Commission",
  "type.settlement": "Leaver settlement",
  "type.leaveAdvance": "Leave salary in advance",
  "type.reimbursement": "Reimbursement",
  "type.rectification": "Rectification",
  "st.draft": "Draft", "st.waiting": "Waiting for sign-off",
  "st.signed-off": "Signed off", "st.paid": "Paid",
  "st.declined": "Declined",
  "seat.hr": "HR", "seat.finance": "Finance",
  "seat.gm": "the General Manager",
  "row.hr.done": "Sent by HR", "row.hr.wait": "To be sent by HR",
  "row.finance.done": "Checked by Finance",
  "row.finance.wait": "Waiting for Finance",
  "row.gm.done": "Signed off", "row.gm.wait": "Waiting for the General " +
    "Manager",
  "row.declined": "Declined",
  "rect.rejected-line": "A line the institution returned",
  "rect.pay-error": "An error found in the paid run",
  "form.new": "New Other payment", "form.edit": "Change the draft",
  "form.hrOnly": "Only HR starts an Other payment, and only while it " +
    "is a draft.",
  "form.type": "Type", "form.payee": "Person paid",
  "form.amount": "Amount", "form.note": "Why it is paid",
  "form.choose": "Choose",
  "form.run": "Corrects the {month} run. The run itself is not edited.",
  "form.rectWhy": "What is being corrected",
  "form.line": "The returned line",
  "page.missing": "There is no such Other payment.",
  "page.back": "Back to Other payments",
  "page.item": "History, owner and next step",
  "page.not": "Not a payroll. This does not change the month's payroll, " +
    "its totals or its file.",
  "page.payee": "Person paid", "page.amount": "Amount",
  "page.note": "Why", "page.rect": "Corrects",
  "page.rectOf": "The {month} run: {why}", "page.line": "line {n}",
  "page.paid": "Payment record",
  "page.paidBy": "Recorded by {name} on {date}. Reference: {ref}",
  "page.chain": "Who signs it off",
  "page.pdf": "Download as PDF (Not a payroll)",
  "page.payNote": "Sign-off is done. Record the payment once it has " +
    "been made, with the reference you were given. This records; it does " +
    "not move money.",
  "page.ref": "Reference you were given",
  "page.ledger": "Where it shows in the books",
  "toast.saved": "Saved as a draft.", "toast.sent": "Sent for sign-off.",
  "toast.checked": "Checked. It waits for the General Manager.",
  "toast.signed": "Signed off.", "toast.declined": "Declined.",
  "toast.paid": "Recorded as paid. Not a payroll.",
  "why.bad-type": "Choose a type.",
  "why.bad-amount": "Type an amount greater than zero, with a point " +
    "for the fils.",
  "why.need-payee": "Choose the person paid.",
  "why.need-note": "Say why it is paid, in a few words.",
  "why.need-run": "Name the run it corrects.",
  "why.need-reason-kind": "Say what is being corrected.",
  "why.need-line": "Choose the returned line.",
  "why.line-not-rejected": "That line was not returned in the result.",
  "why.line-amount": "A returned line is paid for its own amount.",
  "why.line-taken": "A rectification for that line already exists.",
  "why.not-draft": "Only a draft changes.",
  "why.not-found": "There is no such payment.",
  "why.need-ref": "Type the reference you were given.",
  "why.not-signed-off": "It is not signed off yet.",
  "why.need-decline-reason": "Say why, in a few words.",
  "why.wrong-seat": "This step is for another seat.",
  "why.same-person": "You took an earlier step. A different person " +
    "takes this one.",
  "why.not-next": "It is not your step.",
  "why.done": "This step is done.",
  "why.run-not-issued": "A rectification is for a run whose file is " +
    "issued. Before that, the run goes back to draft.",
  "why.locked": "It is paid. Nothing is taken back now.",
  "why.not-latest": "A later step stands; it is taken back first.",
  "why.not-yours": "Only the person who took the step takes it back.",
  "why.nothing-to-take-back": "There is nothing to take back.",
};

export type WordKey = keyof typeof EN;
export type Vars = Record<string, string | number>;
export type Say = (k: WordKey, v?: Vars) => string;

export const AR: Record<WordKey, string> = {
  "not.payroll": "ليست كشف رواتب",
  "who.hidden": "شخص (الاسم غير ظاهر لمقعدك)",
  "na.title": "غير متاح",
  "na.body": "الدفعات الأخرى للموارد البشرية والمدير العام ومقعد " +
    "المالية. مقعدك لا يفتحها.",
  "list.title": "دفعات أخرى",
  "list.honest": "كل ما يُدفع خارج كشف رواتب الشهر دفعة أخرى: مكافأة أو " +
    "عمولة أو تعويض أو تصحيح. لها توقيعها وسجل دفعها وقيودها في " +
    "الدفاتر، ولا تغيّر كشف الشهر ولا مجاميعه.",
  "list.none": "لم تُنشأ أي دفعة أخرى بعد.",
  "list.state": "{n} بانتظارك", "list.clear": "لا شيء بانتظارك",
  "list.waits": "بانتظار {who}",
  "list.you": "(أنت)",
  "els.title": "تُعالج في شاشاتها",
  "els.sub": "هذه تحتفظ بشاشاتها وأرقامها. تُعرض هنا حسب النوع للقراءة " +
    "فقط.",
  "els.count": "{n} دورات مكافآت أُنشئت هنا",
  "els.leaveAdv": "{n} طلبات أُنشئت هنا",
  "earlier.title": "دفعات سابقة",
  "earlier.sub": "دُفعت أو رُفضت قبل دورة هذا الشهر، وتُحفظ للسجل. ليست " +
    "في أي إجمالي دورة ولا خطوة متبقية فيها.",
  "earlier.paid": "دُفعت في {date}، المرجع {ref}",
  "earlier.declined": "رُفضت في {date}: {why}",
  "earlier.n1": "عمولة الربع الثالث",
  "earlier.n2": "سفر لزيارة عميل مع إيصالات تم فحصها",
  "earlier.n3": "بدل انتقال لمرة واحدة",
  "earlier.n4": "مكافأة لإنجاز المشروع في موعده",
  "earlier.n5": "تصحيح خطأ في الراتب ظهر بعد الدفع",
  "earlier.n6": "مكافأة فورية طُلبت خارج سياسة المكافآت",
  "earlier.n7": "مطالبة بلا إيصال",
  "earlier.w6": "خارج سياسة المكافآت",
  "earlier.w7": "لم يُرفق إيصال",
  "act.new": "دفعة أخرى جديدة",
  "act.save": "احفظ المسودة", "act.cancel": "إلغاء",
  "act.send": "أرسل للتوقيع", "act.edit": "عدّل المسودة",
  "act.check": "راجع", "act.signOff": "وقّع",
  "act.decline": "ارفض", "act.declineWhy": "السبب إن رفضت",
  "act.undo": "تراجع عن خطوتي", "act.paid": "سجّل كمدفوعة",
  "type.bonus": "مكافأة", "type.commission": "عمولة",
  "type.settlement": "تسوية مغادر",
  "type.leaveAdvance": "الراتب مقدماً قبل الإجازة",
  "type.reimbursement": "تعويض",
  "type.rectification": "تصحيح",
  "st.draft": "مسودة", "st.waiting": "بانتظار التوقيع",
  "st.signed-off": "موقّعة", "st.paid": "مدفوعة",
  "st.declined": "مرفوضة",
  "seat.hr": "الموارد البشرية", "seat.finance": "المالية",
  "seat.gm": "المدير العام",
  "row.hr.done": "أرسلتها الموارد البشرية",
  "row.hr.wait": "ترسلها الموارد البشرية",
  "row.finance.done": "راجعتها المالية",
  "row.finance.wait": "بانتظار المالية",
  "row.gm.done": "تم التوقيع", "row.gm.wait": "بانتظار المدير العام",
  "row.declined": "مرفوضة",
  "rect.rejected-line": "سطر أعادته الجهة",
  "rect.pay-error": "خطأ وُجد في الكشف المدفوع",
  "form.new": "دفعة أخرى جديدة", "form.edit": "عدّل المسودة",
  "form.hrOnly": "الموارد البشرية وحدها تبدأ دفعة أخرى، وما دامت " +
    "مسودة.",
  "form.type": "النوع", "form.payee": "الشخص المدفوع له",
  "form.amount": "المبلغ", "form.note": "سبب الدفع",
  "form.choose": "اختر",
  "form.run": "تصحّح كشف {month}. الكشف نفسه لا يُعدَّل.",
  "form.rectWhy": "ما الذي يُصحَّح", "form.line": "السطر المُعاد",
  "page.missing": "لا توجد دفعة أخرى بهذا الرقم.",
  "page.back": "عودة إلى الدفعات الأخرى",
  "page.item": "السجل والمسؤول والخطوة التالية",
  "page.not": "ليست كشف رواتب. لا تغيّر كشف الشهر ولا مجاميعه ولا ملفه.",
  "page.payee": "الشخص المدفوع له", "page.amount": "المبلغ",
  "page.note": "السبب", "page.rect": "تصحّح",
  "page.rectOf": "كشف {month}: {why}", "page.line": "السطر {n}",
  "page.paid": "سجل الدفع",
  "page.paidBy": "سجّله {name} في {date}. المرجع: {ref}",
  "page.chain": "من يوقّعها",
  "page.pdf": "نزّل كملف PDF (ليست كشف رواتب)",
  "page.payNote": "انتهى التوقيع. سجّل الدفع بعد إجرائه مع المرجع الذي " +
    "أُعطيته. هذا تسجيل ولا ينقل أموالاً.",
  "page.ref": "المرجع الذي أُعطيته",
  "page.ledger": "أين تظهر في الدفاتر",
  "toast.saved": "حُفظت كمسودة.", "toast.sent": "أُرسلت للتوقيع.",
  "toast.checked": "تمت المراجعة. بانتظار المدير العام.",
  "toast.signed": "تم التوقيع.", "toast.declined": "تم الرفض.",
  "toast.paid": "سُجّلت كمدفوعة. ليست كشف رواتب.",
  "why.bad-type": "اختر نوعاً.",
  "why.bad-amount": "اكتب مبلغاً أكبر من صفر، بنقطة للفلس.",
  "why.need-payee": "اختر الشخص المدفوع له.",
  "why.need-note": "اذكر سبب الدفع بكلمات قليلة.",
  "why.need-run": "سمِّ الكشف الذي تصحّحه.",
  "why.need-reason-kind": "اذكر ما الذي يُصحَّح.",
  "why.need-line": "اختر السطر المُعاد.",
  "why.line-not-rejected": "هذا السطر لم يُعَد في النتيجة.",
  "why.line-amount": "السطر المُعاد يُدفع بمبلغه نفسه.",
  "why.line-taken": "يوجد تصحيح لهذا السطر.",
  "why.not-draft": "المسودة وحدها تتغير.",
  "why.not-found": "لا توجد دفعة بهذا الرقم.",
  "why.need-ref": "اكتب المرجع الذي أُعطيته.",
  "why.not-signed-off": "لم يتم التوقيع بعد.",
  "why.need-decline-reason": "اذكر السبب بكلمات قليلة.",
  "why.wrong-seat": "هذه الخطوة لمقعد آخر.",
  "why.same-person": "أخذت خطوة سابقة. يأخذ هذه شخص آخر.",
  "why.not-next": "ليست خطوتك.",
  "why.done": "هذه الخطوة تمت.",
  "why.run-not-issued": "التصحيح لكشف صدر ملفه. قبل ذلك يعود الكشف " +
    "إلى المسودة.",
  "why.locked": "دُفعت. لا يُسترجع شيء الآن.",
  "why.not-latest": "توجد خطوة لاحقة؛ تُسترجع أولاً.",
  "why.not-yours": "من أخذ الخطوة وحده يتراجع عنها.",
  "why.nothing-to-take-back": "لا شيء للتراجع عنه.",
};

function fill(text: string, v: Vars): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));
}

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

/** The module's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}
