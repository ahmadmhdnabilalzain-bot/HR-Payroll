// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../../i18n/LocaleProvider";

type Pair = readonly [en: string, ar: string];

/** The close's words, English and Arabic together; a test holds that
 * every key has both and that the placeholders agree. */
export const WORDS = {
  "title": ["Month-end close", "إقفال نهاية الشهر"],
  "lede": ["Close a month in order: each step is ticked by the person " +
    "who owns it, one person asks to close and a second signs it off on " +
    "the Periods page. Prepared from the ledger.",
  "أغلق الشهر بالترتيب: يضع صاحب كل خطوة علامتها، ويطلب شخص الإقفال " +
    "ويوقّع شخص ثانٍ في صفحة الفترات. معدّ من الدفتر."],
  "months": ["Months", "الأشهر"],
  "crumb": ["Books", "الدفاتر"],
  "month.progress": ["{done} of {all} steps done", "{done} من {all} خطوة"],
  "month.before": ["Closed before these books began: nothing to tick.",
    "أُقفل قبل بدء هذه الدفاتر: لا شيء للتأشير."],
  "status.open": ["Open", "مفتوح"],
  "status.soft-closed": ["Soft-closed", "إقفال مبدئي"],
  "status.closed": ["Closed", "مقفل"],
  "back": ["All months", "كل الأشهر"],
  "loading": ["Loading the close", "جارٍ تحميل الإقفال"],
  "outside": ["Not for your seat", "ليست لمقعدك"],
  // Steps.
  "step.pay-run": ["Pay run posted", "كشف الرواتب مرحَّل"],
  "step.pay-file": ["Pay file cleared", "ملف الدفع مُسوّى"],
  "step.statement": ["Statement reconciled", "كشف الحساب مطابق"],
  "step.bills": ["Supplier bills booked", "فواتير الموردين مقيّدة"],
  "step.recurring": ["Recurring journals run", "القيود المتكررة نُفّذت"],
  "step.journals": ["Manual journals signed off or declined",
    "القيود اليدوية موقّعة أو مرفوضة"],
  "step.accruals": ["Accruals reviewed", "المستحقات مراجعة"],
  "step.integrity": ["Integrity check passed", "فحص السلامة ناجح"],
  "owner.hr": ["HR", "الموارد البشرية"],
  "owner.gm": ["General manager", "المدير العام"],
  "owner.finance": ["Finance", "المالية"],
  "col.step": ["Step", "الخطوة"],
  "col.owner": ["Owner", "المسؤول"],
  "col.state": ["State", "الحالة"],
  "state.done": ["Done", "منجزة"],
  "state.waiting": ["Waiting", "بانتظار"],
  "state.blocked": ["Blocked", "معطّلة"],
  "ticked": ["{name}, {date}", "{name}، {date}"],
  "tick": ["Mark done", "ضع علامة منجز"],
  "untick": ["Take back", "تراجع"],
  "owner.is": ["Owner: {owner}", "المسؤول: {owner}"],
  "after": ["After: {steps}", "بعد: {steps}"],
  // What the books say about each step.
  "ev.pay-run.met": ["The pay run's journal is posted.",
    "قيد كشف الرواتب مرحَّل."],
  "ev.pay-run.unmet": ["No pay run journal is posted for this month.",
    "لا قيد لكشف الرواتب مرحَّل لهذا الشهر."],
  "ev.pay-file.met": ["The pay file's clearing journal is posted.",
    "قيد تسوية ملف الدفع مرحَّل."],
  "ev.pay-file.unmet": ["The pay file has not been cleared yet.",
    "لم يُسوَّ ملف الدفع بعد."],
  "ev.statement.met": ["The statement is reconciled and signed off.",
    "كشف الحساب مطابق وموقّع."],
  "ev.statement.unmet": ["The statement is not reconciled and signed " +
    "off yet.", "كشف الحساب غير مطابق وغير موقّع بعد."],
  "ev.statement.problem": ["The pay file and the statement differ.",
    "ملف الدفع وكشف الحساب مختلفان."],
  "ev.bills.manual": ["The books cannot tell: the finance seat says " +
    "that every bill of the month is booked.",
  "لا يستطيع الدفتر الجزم: تقرّر المالية أن كل فواتير الشهر مقيّدة."],
  "ev.recurring.met": ["{n} recurring run(s) logged for this month.",
    "{n} تشغيل متكرر مسجّل لهذا الشهر."],
  "ev.recurring.manual": ["No recurring run is logged: the finance " +
    "seat says none is due or all have run.",
  "لا تشغيل متكرر مسجّل: تقرّر المالية أنه لا شيء مستحق أو أن الكل نُفّذ."],
  "ev.journals.met": ["No manual journal of this month is waiting.",
    "لا قيد يدوي لهذا الشهر بانتظار القرار."],
  "ev.journals.unmet": ["{n} manual journal(s) wait for a second person.",
    "{n} قيد يدوي بانتظار شخص ثانٍ."],
  "ev.accruals.manual": ["The books cannot tell: the finance seat " +
    "says the month's accruals were reviewed.",
  "لا يستطيع الدفتر الجزم: تقرّر المالية أن مستحقات الشهر روجعت."],
  "ev.integrity.met": ["The latest integrity check passed.",
    "آخر فحص للسلامة نجح."],
  "ev.integrity.unmet": ["No integrity check has been run for this " +
    "month.", "لم يُجرَ فحص للسلامة لهذا الشهر."],
  "ev.integrity.problem": ["The latest integrity check found problems.",
    "وجد آخر فحص للسلامة مشكلات."],
  "ev.trial.problem": ["The trial balance does not balance.",
    "ميزان المراجعة غير متوازن."],
  // Explain drawer.
  "x.title": ["Close step: {step}", "خطوة الإقفال: {step}"],
  "x.open": ["Why this state", "لماذا هذه الحالة"],
  "x.summary": ["{step} for {month} is {state}.",
    "{step} لشهر {month}: {state}."],
  "x.result": ["State of the step", "حالة الخطوة"],
  "x.evidence": ["What the books say", "ما يقوله الدفتر"],
  "x.from.ledger": ["The ledger", "الدفتر"],
  "x.from.books": ["The books log", "سجل الدفاتر"],
  "x.from.person": ["A person's tick", "علامة شخص"],
  "x.rule": ["A step is ticked only when the steps before it are, and " +
    "only when the books do not contradict it.",
  "لا تُوضع علامة الخطوة إلا بعد ما قبلها، وحين لا يناقضها الدفتر."],
  "x.not": ["Nothing here is posted: the close only records who " +
    "checked what.", "لا شيء يُرحَّل هنا: الإقفال يسجّل من راجع ماذا فقط."],
  "x.scope": ["Prepared from the ledger", "معدّ من الدفتر"],
  "x.journal": ["Journal", "القيد"],
  "x.waiting": ["Journals waiting", "قيود بانتظار القرار"],
  "x.difference": ["Difference", "الفرق"],
  "x.tick": ["Ticked by", "وُضعت العلامة بواسطة"],
  "x.none": ["Not ticked yet", "لم تُوضع العلامة بعد"],
  "x.link.journals": ["Open the journals", "افتح القيود"],
  "x.link.recon": ["Open the reconciliation", "افتح المطابقة"],
  "x.link.trial": ["Open the trial balance", "افتح ميزان المراجعة"],
  "x.link.integrity": ["Open the integrity check", "افتح فحص السلامة"],
  "x.link.journal": ["Open the journal", "افتح القيد"],
  "x.link.bills": ["Open the supplier bills", "افتح فواتير الموردين"],
  // The carry.
  "carry.title": ["Balances that carry to {month}",
    "الأرصدة المنقولة إلى {month}"],
  "carry.lede": ["A computed carry, not a journal: nothing is posted. " +
    "Balance-sheet accounts carry as they closed; income and expense " +
    "accounts reset, and the result is shown as carried to retained " +
    "earnings. It must equal {month}'s opening in the statements.",
  "نقل محسوب وليس قيدًا: لا شيء يُرحَّل. تُنقل حسابات الميزانية كما " +
    "أُقفلت؛ وتبدأ حسابات الإيراد والمصروف من الصفر ويظهر الناتج " +
    "منقولًا إلى الأرباح المحتجزة. يجب أن يساوي افتتاح {month} في " +
    "القوائم."],
  "carry.result": ["Result carried to retained earnings",
    "الناتج المنقول إلى الأرباح المحتجزة"],
  "carry.reset": ["{n} income and expense account(s) reset to nil",
    "{n} حساب إيراد ومصروف يبدأ من الصفر"],
  "carry.debits": ["Opening debits", "مدين الافتتاح"],
  "carry.credits": ["Opening credits", "دائن الافتتاح"],
  "carry.ok": ["The opening balances balance.", "أرصدة الافتتاح متوازنة."],
  "carry.bad": ["The closing trial balance does not balance, so the " +
    "carry is not reliable.",
  "ميزان الإقفال غير متوازن فلا يُعتمد النقل."],
  "carry.none": ["Nothing is posted for this month yet.",
    "لم يُرحَّل شيء لهذا الشهر بعد."],
  "carry.income": ["Income and expense of the month, net",
    "صافي إيراد ومصروف الشهر"],
  "carry.xTitle": ["Result carried", "الناتج المنقول"],
  "carry.xSummary": ["The income and expense accounts reset and their " +
    "net result is shown as carried to retained earnings.",
  "تبدأ حسابات الإيراد والمصروف من الصفر ويظهر صافيها منقولًا إلى " +
    "الأرباح المحتجزة."],
  "carry.xBalance": ["Balance-sheet accounts, net debit",
    "حسابات الميزانية، صافي المدين"],
  "carry.xLess": ["Result shown as a credit", "الناتج كدائن"],
  // Ask and reopen.
  "ask.title": ["Ask to close", "اطلب الإقفال"],
  "ask.soft": ["Ask to soft close", "اطلب الإقفال المبدئي"],
  "ask.hard": ["Ask to close for good", "اطلب الإقفال النهائي"],
  "ask.reason": ["Why (a few words)", "السبب (بضع كلمات)"],
  "ask.send": ["Send to the General manager",
    "أرسل إلى المدير العام"],
  "ask.sent": ["Sent to the General manager.",
    "أُرسل إلى المدير العام."],
  "ask.waiting": ["Waiting for a second person. {name} asked: {reason}",
    "بانتظار شخص ثانٍ. سأل {name}: {reason}"],
  "ask.decide": ["Decide it on the Periods page",
    "قرّر في صفحة الفترات"],
  "ask.soft.first": ["Soft close comes first; the month closes for " +
    "good after that.",
  "الإقفال المبدئي أولًا؛ ثم يُقفل الشهر نهائيًا."],
  "ask.final": ["A closed month is final: adjustments go to the next " +
    "open month.", "الشهر المقفل نهائي: التعديلات تذهب إلى الشهر المفتوح " +
    "التالي."],
  "reopen.title": ["Reopen with a reason", "أعد الفتح بسبب"],
  "reopen.send": ["Ask to reopen", "اطلب إعادة الفتح"],
  "reopen.sent": ["Asked to reopen: a second person decides.",
    "طُلب إعادة الفتح: يقرّر شخص ثانٍ."],
  "cancel": ["Cancel", "إلغاء"],
  "history": ["History of this close", "سجل هذا الإقفال"],
  "history.none": ["Nothing asked yet.", "لم يُطلب شيء بعد."],
  "h.ask": ["{name} asked to move it to {to}, {date}: {reason}",
    "{name} طلب نقله إلى {to}، {date}: {reason}"],
  "h.reopen": ["{name} asked to reopen it, {date}: {reason}",
    "{name} طلب إعادة فتحه، {date}: {reason}"],
  "h.note": ["{name}, {date}: {text}", "{name}، {date}: {text}"],
  "h.snapshot": ["The checklist then: {n} of {all} steps done",
    "قائمة التحقق حينها: {n} من {all} خطوة"],
  "readOnly": ["You can read this month's close; you cannot change it.",
    "يمكنك قراءة إقفال الشهر دون تغييره."],
  "note.label": ["Add a note", "أضف ملاحظة"],
  "note.send": ["Save the note", "احفظ الملاحظة"],
  // Why a step is refused.
  "why.close.order": ["An earlier step is not done yet.",
    "خطوة سابقة لم تكتمل بعد."],
  "why.close.evidence": ["The books do not show this step done yet.",
    "الدفتر لا يُظهر اكتمال هذه الخطوة بعد."],
  "why.close.problem": ["The books show a problem with this step.",
    "الدفتر يُظهر مشكلة في هذه الخطوة."],
  "why.close.dependents": ["A later step relies on this one: take " +
    "that back first.", "خطوة لاحقة تعتمد عليها: تراجع عنها أولًا."],
  "why.close.already": ["This step is already done.",
    "هذه الخطوة منجزة أصلًا."],
  "why.close.not-ticked": ["This step is not ticked.",
    "هذه الخطوة بلا علامة."],
  "why.close.closed": ["The month is closed: nothing more is ticked.",
    "الشهر مقفل: لا تُوضع علامات أخرى."],
  "why.close.blocked": ["A step is blocked, so the month cannot " +
    "close.", "هناك خطوة معطّلة فلا يمكن إقفال الشهر."],
  "why.close.notready": ["Not every step is done yet.",
    "لم تكتمل كل الخطوات بعد."],
  "why.close.need-reason": ["Say why, in three letters or more.",
    "اذكر السبب في ثلاثة أحرف على الأقل."],
  "why.close.need-text": ["Write the note.", "اكتب الملاحظة."],
  "why.close.bad-step": ["That is not a step of the close.",
    "هذه ليست خطوة من الإقفال."],
  "why.close.ledger.closed-final": ["A closed month is final.",
    "الشهر المقفل نهائي."],
  "why.close.ledger.bad-move": ["The month cannot move that way: soft " +
    "close comes first, then close.",
  "لا يمكن نقل الشهر هكذا: الإقفال المبدئي أولًا ثم الإقفال."],
  "why.close.ledger.already-waiting": ["A request for this month is " +
    "already waiting.", "يوجد طلب لهذا الشهر بانتظار القرار."],
  "why.close.ledger.other": ["The ledger does not allow this move.",
    "الدفتر لا يسمح بهذه الخطوة."],
  "why.close.same-person": ["A second person signs: not the one who " +
    "asked.", "يوقّع شخص ثانٍ: ليس من طلب."],
  "why.close.no-request": ["There is no such request.",
    "لا يوجد طلب كهذا."],
  "why.close.need-decline-reason": ["Say why you decline.",
    "اذكر سبب الرفض."],
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
export type Vars = Record<string, string | number>;
export type Say = (key: WordKey, vars?: Vars) => string;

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

/** The words in the language the person reads. */
export function useSay(): Say {
  const { lang } = useLocale();
  return useCallback((key, vars) => say(lang, key, vars), [lang]);
}

/** The word for a refusal code. */
export const whyWord = (code: string): WordKey =>
  (`why.${code}` in WORDS ? `why.${code}` : "why.close.ledger.other") as
    WordKey;
