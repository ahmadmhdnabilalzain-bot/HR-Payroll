import { useLocale } from "../i18n/LocaleProvider";
import type { Lang } from "../i18n/types";
import type { CandStatus } from "./model";

/** One string in both languages; `{name}` marks a placeholder. */
interface Pair { en: string; ar: string }
const p = (en: string, ar: string): Pair => ({ en, ar });

/* Every Arabic string below needs native review. */
export const CAND_WORDS = {
  // NEEDS NATIVE REVIEW
  title: p("Your application", "طلبك"),
  // NEEDS NATIVE REVIEW
  lede: p("Your status, interview times and the papers we need. Open " +
    "this page only from the link we sent you.",
  "حالة طلبك ومواعيد المقابلات والأوراق المطلوبة. افتح هذه الصفحة " +
    "فقط من الرابط الذي أرسلناه إليك."),
  // NEEDS NATIVE REVIEW
  refusedTitle: p("This link is not available", "هذا الرابط غير متاح"),
  // NEEDS NATIVE REVIEW
  refusedBody: p("Please contact the recruiter who sent it.",
    "يرجى التواصل مع مسؤول التوظيف الذي أرسله."),
  // NEEDS NATIVE REVIEW
  statusTitle: p("Status", "الحالة"),
  // NEEDS NATIVE REVIEW
  st_applied: p("Applied", "تم التقديم"),
  // NEEDS NATIVE REVIEW
  st_review: p("In review", "قيد المراجعة"),
  // NEEDS NATIVE REVIEW
  st_interviewing: p("Interviews under way", "المقابلات جارية"),
  // NEEDS NATIVE REVIEW
  st_offer: p("Offer made", "تم تقديم عرض"),
  // NEEDS NATIVE REVIEW
  st_hired: p("Offer accepted", "تم قبول العرض"),
  // NEEDS NATIVE REVIEW
  st_declined: p("Offer declined", "تم رفض العرض"),
  // NEEDS NATIVE REVIEW
  st_withdrawn: p("Withdrawn", "منسحب"),
  // NEEDS NATIVE REVIEW
  interviewsTitle: p("Interviews", "المقابلات"),
  // NEEDS NATIVE REVIEW
  noInterviews: p("No interviews are booked yet.",
    "لم تُحجز مقابلات بعد."),
  // NEEDS NATIVE REVIEW
  interviewAt: p("{date} at {time}", "{date} الساعة {time}"),
  // NEEDS NATIVE REVIEW
  joinLink: p("Join link", "رابط الانضمام"),
  // NEEDS NATIVE REVIEW
  linkToFollow: p("The join link will follow.",
    "سيُرسل رابط الانضمام لاحقاً."),
  // NEEDS NATIVE REVIEW
  docsTitle: p("Papers requested", "الأوراق المطلوبة"),
  // NEEDS NATIVE REVIEW
  docsLede: p("Upload each paper as a file. Only the file name is kept.",
    "ارفع كل ورقة كملف. يُحفظ اسم الملف فقط."),
  // NEEDS NATIVE REVIEW
  noDocs: p("Nothing is requested from you right now.",
    "لا يُطلب منك شيء الآن."),
  // NEEDS NATIVE REVIEW
  uploadPaper: p("Upload {paper}", "رفع {paper}"),
  // NEEDS NATIVE REVIEW
  demoNothing: p("Demo: nothing leaves this browser.",
    "عرض تجريبي: لا شيء يغادر هذا المتصفح."),
  // NEEDS NATIVE REVIEW
  offerTitle: p("Your offer", "عرضك"),
  // NEEDS NATIVE REVIEW
  offerLetter: p("Dear candidate, we would like to offer you a role in " +
    "our team. This letter is fictional and shown for reference only.",
  "عزيزي المرشح، نودّ أن نعرض عليك دوراً في فريقنا. هذه الرسالة " +
    "وهمية وتُعرض للاطلاع فقط."),
  // NEEDS NATIVE REVIEW
  accept: p("Accept", "قبول"),
  // NEEDS NATIVE REVIEW
  decline: p("Decline", "رفض"),
  // NEEDS NATIVE REVIEW
  messagesTitle: p("Messages", "الرسائل"),
  // NEEDS NATIVE REVIEW
  noMessages: p("No messages yet.", "لا توجد رسائل بعد."),
  // NEEDS NATIVE REVIEW
  connector: p("Demo connector", "موصّل تجريبي"),
  // NEEDS NATIVE REVIEW
  connectorNote: p("Sent through the {connector}: fictional traffic, " +
    "nothing is sent on.",
  "أُرسلت عبر {connector}: رسائل وهمية، ولا يُرسل شيء إلى الخارج."),
  // NEEDS NATIVE REVIEW
  demoFrom: p("Demo recruiter", "مسؤول توظيف تجريبي"),
  // NEEDS NATIVE REVIEW
  msgWelcome: p("Thank you for your application. Interview times and the " +
    "papers we need will appear on this page.",
  "شكراً لطلبك. ستظهر مواعيد المقابلات والأوراق المطلوبة في هذه الصفحة."),
  // NEEDS NATIVE REVIEW
  msgPapers: p("Please upload the papers under Papers requested when " +
    "you can.",
  "يرجى رفع الأوراق المدرجة تحت الأوراق المطلوبة متى استطعت."),
  // NEEDS NATIVE REVIEW
  hrTitle: p("Candidate portal link", "رابط بوابة المرشح"),
  // NEEDS NATIVE REVIEW
  hrLede: p("A private page for this candidate. The link works until the " +
    "date you set, then it stops.",
  "صفحة خاصة بهذا المرشح. يعمل الرابط حتى التاريخ الذي تحدده ثم يتوقف."),
  // NEEDS NATIVE REVIEW
  hrExpiry: p("Link works until (YYYY-MM-DD)",
    "يعمل الرابط حتى (YYYY-MM-DD)"),
  // NEEDS NATIVE REVIEW
  hrBadDate: p("Enter a date as YYYY-MM-DD, today or later.",
    "أدخل تاريخاً بصيغة YYYY-MM-DD، اليوم أو بعده."),
  // NEEDS NATIVE REVIEW
  hrCreate: p("Create link", "إنشاء الرابط"),
  // NEEDS NATIVE REVIEW
  hrShown: p("Shown once. Copy it now: {path}",
    "يُعرض مرة واحدة. انسخه الآن: {path}"),
  // NEEDS NATIVE REVIEW
  hrLive: p("Live until {date}. The candidate sees: {status}.",
    "يعمل حتى {date}. يرى المرشح: {status}."),
  // NEEDS NATIVE REVIEW
  hrStop: p("Stop the link", "إيقاف الرابط"),
  // NEEDS NATIVE REVIEW
  hrSync: p("Update from recruiting", "تحديث من التوظيف"),
  // NEEDS NATIVE REVIEW
  hrPaperLabel: p("Paper to ask for", "الورقة المطلوبة"),
  // NEEDS NATIVE REVIEW
  hrAsk: p("Ask for paper", "طلب ورقة"),
  // NEEDS NATIVE REVIEW
  hrWaiting: p("Waiting for upload: {count}", "بانتظار الرفع: {count}"),
  // NEEDS NATIVE REVIEW
  hrNoView: p("Rejected candidates have no portal link.",
    "لا يُنشأ رابط بوابة للمرشحين المرفوضين."),
  // NEEDS NATIVE REVIEW
  typedName: p("Type your full name to accept",
    "اكتب اسمك الكامل لقبول العرض"),
  // NEEDS NATIVE REVIEW
  withdrawTitle: p("Withdraw your application", "سحب طلبك"),
  // NEEDS NATIVE REVIEW
  withdrawLede: p("You may withdraw at any time. A reason is optional.",
    "يمكنك سحب طلبك في أي وقت. السبب اختياري."),
  // NEEDS NATIVE REVIEW
  withdrawReason: p("Reason (optional)", "السبب (اختياري)"),
  // NEEDS NATIVE REVIEW
  withdrawDo: p("Withdraw application", "سحب الطلب"),
} as const;

export type CandWordKey = keyof typeof CAND_WORDS;

/** The status label keys, by the portal's own status. */
export const CAND_STATUS_KEY: Record<CandStatus, CandWordKey> = {
  applied: "st_applied", "in-review": "st_review",
  interviewing: "st_interviewing", "offer-made": "st_offer",
  hired: "st_hired", declined: "st_declined", withdrawn: "st_withdrawn",
};

/** A word in the language, with its placeholders filled. */
export function candText(key: CandWordKey, lang: Lang,
  vars?: Record<string, string | number>): string {
  const pair = CAND_WORDS[key];
  let text: string = lang === "ar" ? pair.ar : pair.en;
  for (const [name, value] of Object.entries(vars ?? {})) {
    text = text.split(`{${name}}`).join(String(value));
  }
  return text;
}

/** The words in the current language: `w("title")`. */
export function useCandWords(): (key: CandWordKey,
  vars?: Record<string, string | number>) => string {
  const { lang } = useLocale();
  return (key, vars) => candText(key, lang, vars);
}
