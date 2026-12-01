// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Lang } from "../i18n/types";

/**
 * Every word of the background-check order pages: English then Arabic,
 * one pair per key, the same placeholders in both. Decisions read "clear"
 * or "hold", never "approved". Nothing here claims a legal requirement,
 * a regulator's rule or that a provider or authority accepts the result.
 */
type Pair = readonly [string, string];

export const WORDS = {
  "title": ["Background check orders", "طلبات التحقق من الخلفية"],
  "lede": ["Orders for a candidate or a new joiner, from the Demo " +
    "provider. Only HR sees them.",
  "طلبات لمرشح أو موظف جديد من المزوّد التجريبي. لا يراها إلا الموارد " +
    "البشرية."],
  "provider": ["Provider: {name}", "المزوّد: {name}"],
  "providerName": ["Demo provider (Demo connector)",
    "المزوّد التجريبي (موصل تجريبي)"],
  "list.start": ["Start an order", "ابدأ طلباً"],
  "list.subject": ["Candidate or new joiner", "مرشح أو موظف جديد"],
  "list.pick": ["Choose a person", "اختر شخصاً"],
  "list.candidates": ["Candidates on requisitions", "مرشحون على طلبات توظيف"],
  "list.joiners": ["New joiners", "موظفون جدد"],
  "list.go": ["Start the order", "ابدأ الطلب"],
  "list.none": ["No orders yet.", "لا توجد طلبات بعد."],
  "list.noneTitle": ["No orders yet", "لا توجد طلبات بعد"],
  "list.noneWhy": ["An order starts with one person and their consent.",
    "يبدأ الطلب بشخص واحد وموافقته."],
  "list.step1": ["Choose a candidate or a new joiner.",
    "اختر مرشحاً أو موظفاً جديداً."],
  "list.step2": ["Record consent before anything else.",
    "سجّل الموافقة قبل أي خطوة أخرى."],
  "list.step3": ["Choose the checks, collect the documents, then send.",
    "اختر الفحوص، واجمع المستندات، ثم أرسل."],
  "list.open": ["Open order", "فتح الطلب"],
  "subject.candidate": ["Candidate", "مرشح"],
  "subject.joiner": ["New joiner", "موظف جديد"],
  "subject.none": ["No one to choose yet.", "لا يوجد أحد للاختيار بعد."],
  "order.none": ["This order is not here.", "هذا الطلب غير موجود."],
  "order.back": ["All orders", "كل الطلبات"],
  "order.lede": ["Each step is recorded with who, their role and the " +
    "date. Undo takes back the latest step.",
  "يُسجَّل كل إجراء مع من قام به ودوره والتاريخ. التراجع يلغي آخر خطوة."],
  "order.opened": ["Opened by {name}, {date}.", "فتحه {name}، {date}."],
  "consent.title": ["1. Consent", "1. الموافقة"],
  "consent.date": ["Date consent was given", "تاريخ منح الموافقة"],
  "consent.note": ["How consent was given", "كيفية منح الموافقة"],
  "consent.default": ["Written consent on file", "موافقة خطية مرفقة"],
  "consent.go": ["Record consent", "سجّل الموافقة"],
  "consent.done": ["Consent recorded by {name}, {date}: {note}.",
    "سجّلت الموافقة {name}، {date}: {note}."],
  "consent.first": ["Consent comes first: no other step is possible " +
    "before it is recorded.",
  "الموافقة أولاً: لا يمكن أي خطوة أخرى قبل تسجيلها."],
  "checks.title": ["2. Checks", "2. الفحوص"],
  "checks.pick": ["Checks to order", "الفحوص المطلوبة"],
  "checks.go": ["Save the checks", "احفظ الفحوص"],
  "checks.need": ["Choose at least one check.", "اختر فحصاً واحداً على الأقل."],
  "checks.saved": ["Checks: {list}.", "الفحوص: {list}."],
  "check.identity": ["Identity check", "فحص الهوية"],
  "check.employment": ["Employment reference", "مرجع التوظيف"],
  "check.education": ["Education check", "فحص المؤهل الدراسي"],
  "docs.title": ["3. Documents", "3. المستندات"],
  "docs.name": ["Document", "المستند"],
  "docs.requested": ["Requested", "مطلوب"],
  "docs.received": ["Received", "مستلم"],
  "docs.checked": ["Checked", "مُدقَّق"],
  "docs.none": ["Not yet", "ليس بعد"],
  "doc.identity": ["Identity document copy", "نسخة وثيقة الهوية"],
  "doc.employment": ["Previous employer letter", "خطاب صاحب العمل السابق"],
  "doc.education": ["Education certificate copy", "نسخة الشهادة الدراسية"],
  "step.requested": ["Mark requested", "علّم كمطلوب"],
  "step.received": ["Mark received", "علّم كمستلم"],
  "step.checked": ["Mark checked", "علّم كمُدقَّق"],
  "send.title": ["4. Send", "4. الإرسال"],
  "send.go": ["Send to the Demo provider (Demo connector)",
    "أرسل إلى المزوّد التجريبي (موصل تجريبي)"],
  "send.need": ["Every document must be received first.",
    "يجب استلام كل المستندات أولاً."],
  "send.done": ["Sent by {name}, {date}. No live call is made.",
    "أرسله {name}، {date}. لا يجري أي اتصال حقيقي."],
  "status.title": ["Status", "الحالة"],
  "status.consent": ["Awaiting consent", "بانتظار الموافقة"],
  "status.checks": ["Choose the checks", "اختر الفحوص"],
  "status.documents": ["Collecting documents", "جمع المستندات"],
  "status.requested": ["Requested", "مطلوب"],
  "status.progress": ["In progress", "قيد التنفيذ"],
  "status.ready": ["Result ready", "النتيجة جاهزة"],
  "status.decision": ["Results in, awaiting decision",
    "النتائج وصلت، بانتظار القرار"],
  "status.cleared": ["Cleared", "مستوفاة"],
  "status.held": ["Held", "معلّقة"],
  "status.sentOn": ["Sent {date}. The result is ready {ready}.",
    "أُرسل {date}. تصبح النتيجة جاهزة {ready}."],
  "status.today": ["Today", "اليوم"],
  "result.title": ["5. Results", "5. النتائج"],
  "result.collect": ["Collect results from the Demo provider",
    "اجمع النتائج من المزوّد التجريبي"],
  "result.wait": ["The result is not ready until two days after sending.",
    "لا تكون النتيجة جاهزة قبل يومين من الإرسال."],
  "result.by": ["Collected by {name}, {date}.", "جمعها {name}، {date}."],
  "outcome.clear": ["Clear", "مستوفاة"],
  "outcome.review": ["Needs review", "تحتاج مراجعة"],
  "outcome.none": ["No record", "لا يوجد سجل"],
  "decide.title": ["6. Decision", "6. القرار"],
  "decide.clear": ["Clear", "مستوفاة"],
  "decide.hold": ["Hold", "تعليق"],
  "decide.reason": ["Reason", "السبب"],
  "decide.needWhy": ["A reason is needed for a hold or for a result " +
    "that needs review.",
  "السبب مطلوب للتعليق أو لنتيجة تحتاج مراجعة."],
  "decide.go": ["Record the decision", "سجّل القرار"],
  "decide.done": ["Decided by {name}, {date}: {verdict}. The order is " +
    "closed.", "قرّر {name}، {date}: {verdict}. أُغلق الطلب."],
  "undo.go": ["Undo the latest step", "تراجع عن آخر خطوة"],
  "undo.none": ["Nothing to undo.", "لا شيء للتراجع عنه."],
  "audit.opened": ["opened a background check order",
    "فتح طلب تحقق من الخلفية"],
  "audit.consent": ["recorded consent", "سجّل الموافقة"],
  "audit.checks": ["chose the checks", "اختار الفحوص"],
  "audit.document": ["marked a document {step}", "علّم مستنداً {step}"],
  "audit.sent": ["sent an order to the Demo provider",
    "أرسل طلباً إلى المزوّد التجريبي"],
  "audit.collected": ["collected the Demo provider's results",
    "جمع نتائج المزوّد التجريبي"],
  "audit.cleared": ["recorded a clear decision", "سجّل قرار الاستيفاء"],
  "audit.held": ["recorded a hold", "سجّل تعليقاً"],
  "audit.undone": ["took back the latest step", "تراجع عن آخر خطوة"],
  "na": ["This page is for HR only.",
    "هذه الصفحة للموارد البشرية فقط."],
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: Lang): Say => (key, vars = {}) => {
  const p = (WORDS as Record<string, Pair>)[key];
  return p === undefined ? key : fill(p[lang === "ar" ? 1 : 0], vars);
};

/** The English words for the audit trail (it is kept in English). */
export const auditEn = (key: string, vars: Vars = {}): string =>
  sayIn("en")(key, vars);
