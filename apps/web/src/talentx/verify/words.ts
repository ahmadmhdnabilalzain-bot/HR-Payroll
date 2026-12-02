// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Lang } from "../../i18n/types";

/**
 * Every word of the background-check pages, English then Arabic, one
 * pair per key so the two can never drift apart. Decisions read "sign
 * off" and "decline", never "approved". Nothing here claims a legal
 * requirement, a regulator's rule or that any authority accepted a case:
 * it is the client's own checklist, run with a labelled Demo provider.
 */
type Pair = readonly [string, string];

export const WORDS = {
  "title": ["Background checks", "التحقق من الخلفية"],
  "na": ["This page is not available for your role.",
    "هذه الصفحة غير متاحة لدورك."],
  "provider": ["Provider", "المزوّد"],
  "undo": ["Undo the latest step", "تراجع عن آخر خطوة"],
  "start": ["Start the case", "ابدأ الحالة"],
  "send": ["Send to the Demo provider", "أرسل إلى المزوّد التجريبي"],
  "send.need": ["Every document must be received first.",
    "يجب استلام كل المستندات أولاً."],
  "sent.done": ["Sent to the Demo provider by {name}, {date}. No live " +
    "call is made.", "أرسلها {name} إلى المزوّد التجريبي، {date}. لا " +
    "يجري أي اتصال حقيقي."],
  "chip.title": ["Verification status", "حالة التحقق"],
  "chip.lede": ["For candidates on your own requisitions. You see one " +
    "word, never the details.", "للمرشحين على طلباتك أنت. ترى كلمة واحدة " +
    "فقط دون أي تفاصيل."],
  "chip.none": ["No candidate on your requisitions.",
    "لا مرشحين على طلباتك."],
  "chip.guideTitle": ["Status appears when a candidate joins your " +
    "requisition", "تظهر الحالة عند انضمام مرشح إلى طلبك"],
  "chip.guideWhy": ["Each candidate on your own requisitions gets one " +
    "word here once HR opens a check.", "يحصل كل مرشح على طلباتك على كلمة " +
    "واحدة هنا عندما تفتح الموارد البشرية فحصاً."],
  "chip.s1": ["A candidate is placed on one of your requisitions.",
    "يوضع مرشح على أحد طلباتك."],
  "chip.s2": ["HR opens a background check for that candidate.",
    "تفتح الموارد البشرية فحص خلفية لذلك المرشح."],
  "chip.s3": ["The word shows here: cleared or not cleared.",
    "تظهر الكلمة هنا: مستوفاة أو غير مستوفاة."],
  "chip.way": ["Open recruiting", "فتح التوظيف"],
  "chip.cleared": ["Verification status: cleared",
    "حالة التحقق: مستوفاة"],
  "chip.not": ["Verification status: not cleared",
    "حالة التحقق: غير مستوفاة"],
  "open.title": ["Open a case", "افتح حالة"],
  "open.cand": ["Candidate", "المرشح"],
  "open.pick": ["Choose a candidate", "اختر مرشحاً"],
  "open.checks": ["Checks to run", "الفحوص المطلوبة"],
  "open.consentNote": ["The case cannot start until you record the " +
    "candidate's consent.", "لا تبدأ الحالة قبل تسجيل موافقة المرشح."],
  "open.go": ["Open the case", "افتح الحالة"],
  "list.title": ["Background check cases", "حالات التحقق من الخلفية"],
  "list.lede": ["One case per candidate, from the client's own " +
    "checklist. Results shown are Demo results.",
  "حالة لكل مرشح من قائمة الجهة نفسها. النتائج المعروضة نتائج تجريبية."],
  "list.counts": ["Cases by status", "الحالات بحسب الوضع"],
  "list.howCounts": ["How these counts are made",
    "كيف حُسبت هذه الأعداد"],
  "list.none": ["No cases in this view.", "لا حالات في هذا العرض."],
  "list.checks": ["{n} checks", "{n} فحوص"],
  "status.all": ["All", "الكل"],
  "status.open": ["Open", "مفتوحة"],
  "status.waiting": ["Waiting for documents", "بانتظار المستندات"],
  "status.provider": ["With provider", "لدى المزوّد"],
  "status.results": ["Results in", "النتائج وصلت"],
  "status.cleared": ["Cleared", "مستوفاة"],
  "status.flagged": ["Flagged", "عليها ملاحظة"],
  "status.closed": ["Closed", "مغلقة"],
  "counts.title": ["How these counts are made", "كيف حُسبت هذه الأعداد"],
  "counts.lede": ["Each case counts under exactly one status, worked " +
    "out from its items.", "تُحتسب كل حالة تحت وضع واحد فقط، يُستنتج من " +
    "بنودها."],
  "counts.none": ["No case", "لا حالة"],
  "case.missing": ["VerifyCase not found", "الحالة غير موجودة"],
  "case.back": ["All cases", "كل الحالات"],
  "case.lede": ["The client's own checklist for this candidate.",
    "قائمة الجهة نفسها لهذا المرشح."],
  "cand.title": ["Candidate", "المرشح"],
  "cand.nat": ["Nationality", "الجنسية"],
  "cand.email": ["Email", "البريد الإلكتروني"],
  "cand.phone": ["Phone", "الهاتف"],
  "consent.title": ["Consent", "الموافقة"],
  "consent.done": ["The candidate consented on {date}, recorded by " +
    "{name}.", "وافق المرشح بتاريخ {date}، وسجّل ذلك {name}."],
  "consent.need": ["No consent is recorded. Nothing can start until HR " +
    "records it.", "لا توجد موافقة مسجلة. لا يبدأ شيء قبل أن تسجلها " +
    "الموارد البشرية."],
  "consent.date": ["Date of consent", "تاريخ الموافقة"],
  "consent.note": ["Note (how it was given)", "ملاحظة (كيف أُعطيت)"],
  "consent.record": ["Record consent", "سجّل الموافقة"],
  "docs.title": ["Document checklist", "قائمة المستندات"],
  "doc.requested": ["Requested by {name}, {date}.",
    "طلبه {name}، {date}."],
  "doc.received": ["Received by {name}, {date}.",
    "استلمه {name}، {date}."],
  "doc.checked": ["Checked by {name}, {date}.", "راجعه {name}، {date}."],
  "doc.do.requested": ["Mark requested", "سجّل أنه طُلب"],
  "doc.do.received": ["Mark received", "سجّل أنه استُلم"],
  "doc.do.checked": ["Mark checked", "سجّل أنه روجع"],
  "checks.title": ["Checks and Demo results", "الفحوص والنتائج التجريبية"],
  "res.label": ["Demo result", "نتيجة تجريبية"],
  "res.clear": ["Clear", "سليمة"],
  "res.attention": ["Needs attention", "تحتاج إلى متابعة"],
  "res.enter": ["Enter the Demo result", "أدخل النتيجة التجريبية"],
  "res.none": ["Not in yet", "لم تصل بعد"],
  "res.note": ["A Demo result comes from the Demo provider and is " +
    "worked out from the case number only. It is not a real finding.",
  "النتيجة التجريبية من المزوّد التجريبي وتُحسب من رقم الحالة فقط. وليست " +
    "نتيجة حقيقية."],
  "dec.title": ["Decision", "القرار"],
  "dec.wait": ["HR can decide once every result is in.",
    "تقرر الموارد البشرية بعد وصول كل النتائج."],
  "dec.hrDecides": ["HR records the decision.",
    "الموارد البشرية تسجل القرار."],
  "dec.ready": ["Every result is in.", "وصلت كل النتائج."],
  "dec.attention": ["A result needs attention: a reason is needed.",
    "إحدى النتائج تحتاج إلى متابعة: السبب مطلوب."],
  "dec.reason": ["Reason", "السبب"],
  "dec.doClear": ["Cleared to proceed", "مستوفاة للمتابعة"],
  "dec.doHold": ["Hold", "إيقاف مؤقت"],
  "dec.cleared": ["Cleared to proceed, recorded by {name}, {date}.",
    "مستوفاة للمتابعة، سجّلها {name}، {date}."],
  "dec.held": ["Held, recorded by {name}, {date}.",
    "موقوفة مؤقتاً، سجّلها {name}، {date}."],
  "dec.declined": ["{name} declined the hold, so HR decides again.",
    "رفض {name} الإيقاف، فتقرر الموارد البشرية من جديد."],
  "sign.waiting": ["A hold waits for the General manager to sign off " +
    "or decline.", "الإيقاف بانتظار توقيع المدير العام أو رفضه."],
  "sign.do": ["Sign off the hold", "وقّع الإيقاف"],
  "sign.decline": ["Decline the hold", "ارفض الإيقاف"],
  "sign.declineTitle": ["Decline the hold, with a reason",
    "ارفض الإيقاف، مع ذكر السبب"],
  "dec.holdTitle": ["Hold this case, with a reason",
    "أوقف هذه الحالة، مع ذكر السبب"],
  "sign.signed": ["{name} signed off the hold, {date}.",
    "وقّع {name} الإيقاف، {date}."],
  "sign.declined": ["{name} declined the hold, {date}.",
    "رفض {name} الإيقاف، {date}."],
  "close.title": ["Closing and keeping", "الإغلاق والاحتفاظ"],
  "close.need": ["A case closes once it is cleared, or a hold is signed " +
    "off.", "تُغلق الحالة بعد استيفائها أو بعد توقيع الإيقاف."],
  "close.do": ["Close the case", "أغلق الحالة"],
  "close.done": ["Closed by {name}, {date}. Kept for {n} months, until " +
    "{keep}. Nothing is deleted by this product.",
  "أغلقها {name}، {date}. تُحفظ {n} شهراً، حتى {keep}. لا يحذف هذا " +
    "المنتج شيئاً."],
  "hist.title": ["History", "السجل"],
  "hist.line": ["{date}: {name}, {what}", "{date}: {name}، {what}"],
  "h.open": ["opened the case", "فتح الحالة"],
  "h.consent": ["recorded consent", "سجّل الموافقة"],
  "h.start": ["started the case", "بدأ الحالة"],
  "h.doc": ["moved a document on", "حرّك مستنداً خطوة"],
  "h.send": ["sent it to the Demo provider",
    "أرسلها إلى المزوّد التجريبي"],
  "h.result": ["entered a Demo result", "أدخل نتيجة تجريبية"],
  "h.decide": ["recorded a decision", "سجّل قراراً"],
  "h.signoff": ["answered the hold", "ردّ على الإيقاف"],
  "h.close": ["closed the case", "أغلق الحالة"],
  "h.retention": ["changed how long a closed case is kept",
    "غيّر مدة حفظ الحالة المغلقة"],
  "h.type-on": ["turned a check type on or off",
    "شغّل نوع فحص أو أوقفه"],
  "h.type-add": ["added a check type", "أضاف نوع فحص"],
  "why.open": ["Why this status", "لماذا هذا الوضع"],
  "why.title": ["Why this status", "لماذا هذا الوضع"],
  "why.lede": ["The status is {status}. The items that drive it are " +
    "marked.", "الوضع هو {status}. البنود التي تحدده مؤشَّر عليها."],
  "why.drives": ["drives the status", "تحدد الوضع"],
  "ex.consent.no": ["Consent: not recorded.", "الموافقة: غير مسجلة."],
  "ex.consent.yes": ["Consent: recorded.", "الموافقة: مسجلة."],
  "ex.docs": ["Documents received: {got} of {all}.",
    "المستندات المستلمة: {got} من {all}."],
  "ex.sent.no": ["Sent to the Demo provider: no.",
    "أُرسلت إلى المزوّد التجريبي: لا."],
  "ex.sent.yes": ["Sent to the Demo provider: yes.",
    "أُرسلت إلى المزوّد التجريبي: نعم."],
  "ex.results": ["Results in: {got} of {all}.",
    "النتائج الواصلة: {got} من {all}."],
  "ex.decision.none": ["Decision: none yet.", "القرار: لا قرار بعد."],
  "ex.decision.cleared": ["Decision: cleared to proceed.",
    "القرار: مستوفاة للمتابعة."],
  "ex.decision.held": ["Decision: held.", "القرار: موقوفة مؤقتاً."],
  "ex.signoff.none": ["General manager on a hold: nothing yet.",
    "المدير العام بشأن الإيقاف: لا شيء بعد."],
  "ex.signoff.signed": ["General manager on a hold: signed off.",
    "المدير العام بشأن الإيقاف: وقّع."],
  "ex.signoff.declined": ["General manager on a hold: declined.",
    "المدير العام بشأن الإيقاف: رفض."],
  "ex.closed.no": ["Closed: no.", "مغلقة: لا."],
  "ex.closed.yes": ["Closed: yes.", "مغلقة: نعم."],
  "set.title": ["Background check settings",
    "إعدادات التحقق من الخلفية"],
  "set.lede": ["The checks this client offers, how long a closed case " +
    "is kept and the provider.", "الفحوص التي تقدمها هذه الجهة، ومدة " +
    "حفظ الحالة المغلقة، والمزوّد."],
  "set.readOnly": ["HR changes these settings. You can read them.",
    "الموارد البشرية تغيّر هذه الإعدادات. يمكنك قراءتها."],
  "set.types": ["Check types", "أنواع الفحوص"],
  "set.typesHelp": ["The client's own checklist items. A case offers " +
    "only the types that are on.", "بنود قائمة الجهة نفسها. تعرض الحالة " +
    "الأنواع المفعّلة فقط."],
  "set.on": ["On", "مفعّل"],
  "set.off": ["Off", "متوقف"],
  "set.turnOn": ["Turn on", "شغّل"],
  "set.turnOff": ["Turn off", "أوقف"],
  "set.addName": ["Name of a new check type", "اسم نوع فحص جديد"],
  "set.add": ["Add the check type", "أضف نوع الفحص"],
  "set.keep": ["Keeping closed cases", "حفظ الحالات المغلقة"],
  "set.keepNow": ["A closed case is kept for {n} months.",
    "تُحفظ الحالة المغلقة {n} شهراً."],
  "set.keepHelp": ["The date is shown on the closed case. Nothing is " +
    "deleted by this product.", "يظهر التاريخ على الحالة المغلقة. لا " +
    "يحذف هذا المنتج شيئاً."],
  "set.months": ["Months to keep (1 to 120)", "أشهر الحفظ (1 إلى 120)"],
  "set.save": ["Save", "احفظ"],
  "set.providerHelp": ["For now the only provider is the Demo provider. " +
    "No live call is made and nothing it returns is a real finding.",
  "المزوّد الوحيد حالياً هو المزوّد التجريبي. لا يجري أي اتصال حقيقي " +
    "وما يعيده ليس نتيجة حقيقية."],
  "set.log": ["Changes", "التغييرات"],
  "set.logNone": ["No changes yet.", "لا تغييرات بعد."],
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
