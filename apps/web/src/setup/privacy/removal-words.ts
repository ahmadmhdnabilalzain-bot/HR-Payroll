// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import type { Why } from "./removal";

/**
 * The words of removal on request, English and Arabic together. A test
 * holds that every key has both, that the placeholders agree, and that
 * no text says "approved" or makes a legal or compliance claim.
 */
type Pair = readonly [en: string, ar: string];

export const WORDS = {
  // The policy page.
  "r.title": ["Removal on request", "الإزالة عند الطلب"],
  "r.ledeOff": ["Removal on request is off: when a person asks for " +
    "their data to be removed, the company keeps their records and HR " +
    "records the answer. HR can ask to turn it on; the General manager " +
    "signs it off or declines it.",
  "الإزالة عند الطلب متوقفة: إذا طلب شخص إزالة بياناته تحتفظ الشركة " +
    "بسجلاته ويسجّل قسم الموارد البشرية الرد. يمكن للموارد البشرية " +
    "طلب تشغيلها، ويوقّعها المدير العام أو يرفضها."],
  "r.ledeOn": ["Removal on request is on. When a person asks, HR and " +
    "then the General manager sign it off. Their personal details are " +
    "then replaced by a pseudonym. Pay figures and legal records are " +
    "kept until the retention date set on the Privacy and retention " +
    "page; audit entries are kept, with the pseudonym.",
  "الإزالة عند الطلب مفعّلة. إذا طلب شخص ذلك يوقّع قسم الموارد " +
    "البشرية ثم المدير العام، فتُستبدل بياناته الشخصية باسم مستعار. " +
    "تبقى أرقام الرواتب والسجلات القانونية حتى تاريخ الاحتفاظ المحدد " +
    "في صفحة الخصوصية والاحتفاظ، وتبقى قيود التدقيق بالاسم المستعار."],
  "r.setting": ["Setting", "الإعداد"],
  "r.on": ["On", "مفعّلة"],
  "r.off": ["Off", "متوقفة"],
  "r.askOn": ["Ask to turn it on", "طلب التشغيل"],
  "r.askOff": ["Ask to turn it off", "طلب الإيقاف"],
  "r.reason": ["Reason", "السبب"],
  "r.reasonHelp": ["A few words: why the client's policy changes.",
    "كلمات قليلة: لماذا تتغير سياسة العميل."],
  "r.send": ["Send to the General manager", "إرسال إلى المدير العام"],
  "r.asked": ["Asked. It waits for the General manager.",
    "تم الطلب. ينتظر المدير العام."],
  "r.waitingOn": ["{name} asked to turn it on on {date}. Reason: {reason}",
    "طلب {name} التشغيل في {date}. السبب: {reason}"],
  "r.waitingOff": ["{name} asked to turn it off on {date}. Reason: " +
    "{reason}", "طلب {name} الإيقاف في {date}. السبب: {reason}"],
  "r.sign": ["Sign off", "توقيع"],
  "r.decline": ["Decline", "رفض"],
  "r.note": ["Note, needed to decline", "ملاحظة، مطلوبة للرفض"],
  "r.signedOn": ["Signed off: removal on request is now on.",
    "تم التوقيع: الإزالة عند الطلب مفعّلة الآن."],
  "r.signedOff": ["Signed off: removal on request is now off.",
    "تم التوقيع: الإزالة عند الطلب متوقفة الآن."],
  "r.declined": ["Declined. The setting stays as it was.",
    "تم الرفض. يبقى الإعداد كما كان."],
  "r.readOnly": ["You can read this. HR asks for a change and the " +
    "General manager signs it off.",
  "يمكنك القراءة. يطلب قسم الموارد البشرية التغيير ويوقّعه المدير العام."],
  "r.history": ["Changes", "التغييرات"],
  "r.noHistory": ["No change yet.", "لا تغيير بعد."],
  "r.histOn": ["{name} asked to turn it on, {date}",
    "طلب {name} التشغيل، {date}"],
  "r.histOff": ["{name} asked to turn it off, {date}",
    "طلب {name} الإيقاف، {date}"],
  "r.histSigned": ["Signed off by {name}, {date}",
    "وقّعه {name}، {date}"],
  "r.histDeclined": ["Declined by {name}, {date}: {note}",
    "رفضه {name}، {date}: {note}"],
  "r.histWaiting": ["Waiting for the General manager",
    "بانتظار المدير العام"],
  "r.handling": ["What happens to each kind of data",
    "ما يحدث لكل نوع من البيانات"],
  "r.kind": ["Kind of data", "نوع البيانات"],
  "r.ifAsked": ["If removal is asked", "عند طلب الإزالة"],
  "r.back": ["Privacy and retention", "الخصوصية والاحتفاظ"],
  "h.anonymise": ["Replaced by the pseudonym",
    "يُستبدل بالاسم المستعار"],
  "h.keep": ["Kept until the retention date, then removed",
    "يُحتفظ به حتى تاريخ الاحتفاظ ثم يُزال"],
  "h.remove": ["Removed", "يُزال"],
  // The request record.
  "q.tab": ["Removal", "الإزالة"],
  "q.off": ["This client keeps a person's records: removal on request " +
    "is off, so nothing is removed or changed. HR records the answer " +
    "with the buttons above. HR can ask to change the policy on the " +
    "Removal on request page.",
  "يحتفظ هذا العميل بسجلات الشخص: الإزالة عند الطلب متوقفة، فلا يُزال " +
    "شيء ولا يتغير. يسجّل قسم الموارد البشرية الرد بالأزرار أعلاه، " +
    "ويمكنه طلب تغيير السياسة في صفحة الإزالة عند الطلب."],
  "q.policy": ["Open Removal on request", "فتح الإزالة عند الطلب"],
  "q.hr": ["Waiting for HR to sign off the removal.",
    "بانتظار توقيع الموارد البشرية على الإزالة."],
  "q.gm": ["HR signed off. Waiting for the General manager.",
    "وقّعت الموارد البشرية. بانتظار المدير العام."],
  "q.declined": ["Declined. The records stay as they are.",
    "تم الرفض. تبقى السجلات كما هي."],
  "q.signed": ["Both signed off. The record is anonymised next.",
    "وقّع الاثنان. يُجهَّل السجل بعد ذلك."],
  "q.anonymised": ["Removed. The person now shows as {pseudonym}.",
    "تمت الإزالة. يظهر الشخص الآن باسم {pseudonym}."],
  "q.signRemoval": ["Sign off removal", "توقيع الإزالة"],
  "q.decline": ["Decline removal", "رفض الإزالة"],
  "q.note": ["Note, needed to decline", "ملاحظة، مطلوبة للرفض"],
  "q.toastSigned": ["Signed off the removal of {name}.",
    "تم توقيع إزالة بيانات {name}."],
  "q.toastAnon": ["{name} now shows as {pseudonym}. Pay figures and legal " +
    "records are kept until the retention date.",
  "يظهر {name} الآن باسم {pseudonym}. تبقى أرقام الرواتب والسجلات " +
    "القانونية حتى تاريخ الاحتفاظ."],
  "q.toastDeclined": ["Declined the removal. Nothing changed.",
    "تم رفض الإزالة. لم يتغير شيء."],
  "q.stepHr": ["HR sign-off", "توقيع الموارد البشرية"],
  "q.stepGm": ["General manager sign-off", "توقيع المدير العام"],
  "q.stepBy": ["{verdict} by {name}, {date}", "{verdict}: {name}، {date}"],
  "q.signedWord": ["Signed off", "تم التوقيع"],
  "q.declinedWord": ["Declined", "تم الرفض"],
  "q.notYet": ["Not yet", "ليس بعد"],
  "q.report": ["What was changed and what was kept",
    "ما تغيّر وما بقي"],
  "q.preview": ["What removal would change and keep",
    "ما ستغيّره الإزالة وما ستبقيه"],
  "q.data": ["Data", "البيانات"],
  "q.handling": ["Handling", "المعالجة"],
  "q.why": ["Why", "السبب"],
  "q.until": ["Kept until {date}", "حتى {date}"],
  "q.keptNet": ["Net pay kept", "صافي الراتب المحتفظ به"],
  "q.keptGross": ["Gross pay kept", "إجمالي الراتب المحتفظ به"],
  "q.explain": ["How this is worked out", "كيف حُسب هذا"],
  "q.explainLede": ["The sum of the pay records kept for {pseudonym}. " +
    "Removal does not change a figure.",
  "مجموع سجلات الرواتب المحتفظ بها لـ {pseudonym}. الإزالة لا تغيّر أي رقم."],
  "q.audit": ["Their audit entries, with the pseudonym",
    "قيود التدقيق الخاصة به، بالاسم المستعار"],
  "q.noAudit": ["No audit entry names this person.",
    "لا قيد تدقيق يذكر هذا الشخص."],
  "q.status": ["Removed: {pseudonym}", "أُزيلت: {pseudonym}"],
  "q.statusDeclined": ["Removal declined", "رُفضت الإزالة"],
  "q.statusHr": ["Removal: waiting for HR",
    "الإزالة: بانتظار الموارد البشرية"],
  "q.statusGm": ["Removal: waiting for the General manager",
    "الإزالة: بانتظار المدير العام"],
  "p.name": ["Former employee {n}", "موظف سابق {n}"],
  // The retention run.
  "run.anon": ["Anonymised on request", "جُهّل عند الطلب"],
  "run.removed": ["Removed on request", "أُزيل عند الطلب"],
  // Report rows: what.
  "f.name": ["Name", "الاسم"],
  "f.nameAr": ["Arabic name", "الاسم بالعربية"],
  "f.email": ["E-mail", "البريد الإلكتروني"],
  "f.phone": ["Phone", "الهاتف"],
  "f.address": ["Address", "العنوان"],
  "f.emiratesId": ["Emirates ID", "الهوية الإماراتية"],
  "f.passport": ["Passport", "جواز السفر"],
  "f.iban": ["IBAN", "رقم الحساب الدولي"],
  "f.photo": ["Photo", "الصورة"],
  "f.notes": ["Notes", "الملاحظات"],
  "f.health": ["Health papers", "الأوراق الصحية"],
  "f.freeText": ["Notes and free text", "الملاحظات والنص الحر"],
  "f.pay": ["Pay records ({n})", "سجلات الرواتب ({n})"],
  "f.legal": ["Contracts, letters and settlement ({n})",
    "العقود والخطابات والتسوية ({n})"],
  "f.audit": ["Audit entries ({n})", "قيود التدقيق ({n})"],
  "f.number": ["Staff number", "الرقم الوظيفي"],
  // Report rows: why.
  "w.personal": ["A personal detail", "بيان شخصي"],
  "w.photo": ["A picture of the person", "صورة الشخص"],
  "w.sensitive": ["Health data; nothing needs it kept",
    "بيانات صحية؛ لا حاجة للاحتفاظ بها"],
  "w.free-text": ["Free text may name the person",
    "النص الحر قد يذكر الشخص"],
  "w.pay-retention": ["Pay figures are kept for the retention period",
    "تبقى أرقام الرواتب طوال مدة الاحتفاظ"],
  "w.legal-retention": ["Legal records are kept for the retention period",
    "تبقى السجلات القانونية طوال مدة الاحتفاظ"],
  "w.past-retention": ["The retention date has passed",
    "انقضى تاريخ الاحتفاظ"],
  "w.audit-kept": ["The audit trail is kept, with the pseudonym",
    "يبقى سجل التدقيق بالاسم المستعار"],
  "w.link": ["Links the kept records; it names no one",
    "يربط السجلات المحتفظ بها؛ لا يسمّي أحدًا"],
  // Why a step was refused.
  "why.role": ["This step is for another role.", "هذه الخطوة لدور آخر."],
  "why.reason": ["Write a reason in a few words.", "اكتب سببًا بكلمات قليلة."],
  "why.same": ["That is already the setting.", "هذا هو الإعداد الحالي."],
  "why.waiting": ["A change already waits for the General manager.",
    "تغيير ينتظر المدير العام بالفعل."],
  "why.nothing-waiting": ["Nothing waits for a decision.",
    "لا شيء ينتظر قرارًا."],
  "why.same-person": ["A second person signs off, not the one who asked.",
    "يوقّع شخص ثانٍ، لا من طلب."],
  "why.note": ["Say why you decline.", "اذكر سبب الرفض."],
  "why.off": ["Removal on request is off.", "الإزالة عند الطلب متوقفة."],
  "why.done": ["This request is already decided.", "تم البت في هذا الطلب."],
  "why.not-signed": ["Both sign-offs are needed first.",
    "يلزم التوقيعان أولًا."],
  "why.anonymised": ["This person is already anonymised.",
    "هذا الشخص مُجهَّل بالفعل."],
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

export const whyWord = (w: Why): WordKey => `why.${w}`;
