// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Lang } from "../../i18n/types";
import type { Pair } from "../switches/words";

export const pick = (p: Pair, lang: Lang): string => p[lang];

/** "{n}" style fill, as in people/talent/common.tsx. */
export function fill(text: string, v: Record<string, string | number>)
  : string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));
}

export const W = {
  area: { en: "Continuous feedback", ar: "التغذية الراجعة " +
    "المستمرة" },
  feedLede: { en: "Praise and suggestions between colleagues, outside " +
    "review cycles. Each person's feed shows what they received and what " +
    "they gave, as far as you may read it.",
  ar: "تقدير واقتراحات بين الزملاء خارج " +
    "دورات التقييم. تعرض خلاصة كل " +
    "شخص ما تلقّاه وما قدّمه، بقدر ما يحق لك " +
      "الاطلاع عليه." },
  mine: { en: "Your feedback", ar: "تغذيتك الراجعة" },
  personTitle: { en: "Feedback for {name}", ar: "التغذية " +
    "الراجعة لـ {name}" },
  giveBtn: { en: "Give feedback", ar: "تقديم تغذية راجعة" },
  askBtn: { en: "Ask for feedback", ar: "طلب تغذية راجعة" },
  concernsLink: { en: "Concerns (HR)", ar: "الشكاوى (الموارد " +
    "البشرية)" },
  received: { en: "Received", ar: "المستلَم" },
  given: { en: "Given", ar: "المُقدَّم" },
  none: { en: "Nothing here yet.", ar: "لا شيء هنا بعد." },
  noneGiven: { en: "Nothing given yet.", ar: "لم يُقدَّم شيء " +
    "بعد." },
  counts: { en: "{r} received and {g} given in the last 90 days.",
    ar: "{r} مستلَمة و{g} مُقدَّمة خلال آخر 90 " +
      "يومًا." },
  why: { en: "Why this figure", ar: "لماذا هذا الرقم" },
  whyLine: { en: "Feedback you can read, dated from {from} to {to}. " +
    "Manager-visible feedback is counted for managers and HR.",
  ar: "التغذية الراجعة التي يحق لك قراءتها، " +
    "بتاريخ من {from} إلى {to}. " +
    "تُحسب التغذية الراجعة المرئية للمدير " +
      "للمديرين والموارد البشرية." },
  praise: { en: "Praise", ar: "تقدير" },
  suggestion: { en: "Suggestion", ar: "اقتراح" },
  from: { en: "From {name}", ar: "من {name}" },
  to: { en: "To {name}", ar: "إلى {name}" },
  visPrivate: { en: "Only the recipient", ar: "المستلم وحده" },
  visManager: { en: "Recipient, their manager and HR",
    ar: "المستلم ومديره والموارد البشرية" },
  stub: { en: "Private feedback. Only {name} can read it.",
    ar: "تغذية راجعة خاصة. لا يقرؤها إلا {name}." },
  stubShared: { en: "Shared feedback. Only {name}, their manager and HR " +
    "can read the text.",
  ar: "تغذية راجعة مشتركة. لا يقرأ النص إلا " +
    "{name} ومديره والموارد " +
    "البشرية." },
  values: { en: "Values", ar: "القيم" },
  goal: { en: "Goal", ar: "الهدف" },
  reportIt: { en: "Report a concern", ar: "الإبلاغ عن شكوى" },
  reportPerson: { en: "Report a concern about {name}",
    ar: "الإبلاغ عن شكوى بخصوص {name}" },
  waitingTitle: { en: "Requests for you", ar: "طلبات موجّهة " +
    "إليك" },
  asked: { en: "{name} asked: {question}",
    ar: "سأل {name}: {question}" },
  replyLink: { en: "Reply", ar: "ردّ" },
  unknown: { en: "Unknown person", ar: "شخص غير معروف" },
  notFound: { en: "Nobody matches that link.",
    ar: "لا يوجد شخص يطابق هذا الرابط." },
  notOn: { en: "Continuous feedback is not on for your company.",
    ar: "التغذية الراجعة المستمرة غير مفعّلة " +
      "لشركتك." },
  // Give
  giveTitle: { en: "Give feedback", ar: "تقديم تغذية راجعة" },
  giveLede: { en: "Say what a colleague did and why it helped. You can " +
    "choose who reads it.",
  ar: "اذكر ما فعله الزميل ولماذا كان مفيدًا. " +
    "يمكنك اختيار من يقرؤه." },
  replyTitle: { en: "Reply to a request", ar: "الرد على طلب" },
  forWhom: { en: "For", ar: "إلى" },
  choose: { en: "Choose a colleague", ar: "اختر زميلًا" },
  kind: { en: "Kind", ar: "النوع" },
  words: { en: "Your words", ar: "كلماتك" },
  wordsHint: { en: "Say what they did and why it helped.",
    ar: "اذكر ما فعله ولماذا كان مفيدًا." },
  goalPick: { en: "Linked goal (optional)", ar: "هدف مرتبط " +
    "(اختياري)" },
  noGoal: { en: "No goal", ar: "بلا هدف" },
  valuesPick: { en: "Company values (optional)",
    ar: "قيم الشركة (اختياري)" },
  noValues: { en: "No values are set up yet.",
    ar: "لم تُحدَّد قيم بعد." },
  who: { en: "Who can read it", ar: "من يمكنه القراءة" },
  send: { en: "Send feedback", ar: "إرسال التغذية الراجعة" },
  needTo: { en: "Choose who the feedback is for.",
    ar: "اختر من تُوجَّه إليه التغذية " +
      "الراجعة." },
  needSelf: { en: "You cannot give feedback to yourself.",
    ar: "لا يمكنك تقديم تغذية راجعة لنفسك." },
  needText: { en: "Write a few words first.",
    ar: "اكتب بضع كلمات أولًا." },
  sent: { en: "Feedback sent.", ar: "أُرسلت التغذية " +
    "الراجعة." },
  notAsked: { en: "This request is not waiting for you.",
    ar: "هذا الطلب ليس بانتظارك." },
  // Ask
  askTitle: { en: "Ask for feedback", ar: "طلب تغذية راجعة" },
  askLede: { en: "Ask named colleagues one question. Each reply becomes a " +
    "normal feedback entry.",
  ar: "اطرح سؤالًا واحدًا على زملاء محددين. " +
    "يصبح كل ردّ تغذية راجعة " +
    "عادية." },
  askWho: { en: "Ask these colleagues", ar: "اسأل هؤلاء " +
    "الزملاء" },
  question: { en: "Your question", ar: "سؤالك" },
  questionHint: { en: "For example: what should I keep doing in client " +
    "reviews?", ar: "مثال: ما الذي يجب أن أواصل فعله " +
      "في مراجعات العملاء؟" },
  needAsk: { en: "Choose at least one colleague.",
    ar: "اختر زميلًا واحدًا على الأقل." },
  needQ: { en: "Write the question first.", ar: "اكتب السؤال " +
    "أولًا." },
  askSelf: { en: "You cannot ask yourself.", ar: "لا يمكنك أن " +
    "تسأل نفسك." },
  askSent: { en: "Request sent.", ar: "أُرسل الطلب." },
  // Report
  reportTitle: { en: "Report a concern", ar: "الإبلاغ عن شكوى" },
  reportLede: { en: "Concerns go to HR only. The person named is not told.",
    ar: "تُرفع الشكاوى إلى الموارد البشرية " +
      "وحدها. لا يُبلَّغ الشخص المذكور." },
  aboutEntry: { en: "About a piece of feedback",
    ar: "بخصوص تغذية راجعة" },
  aboutPerson: { en: "About {name}", ar: "بخصوص {name}" },
  concernText: { en: "What is the concern?", ar: "ما هي الشكوى؟" },
  concernHint: { en: "Say what happened. Misuse includes feedback meant to " +
    "hurt, pressure or single someone out.",
  ar: "اذكر ما حدث. تشمل الإساءة تغذية راجعة " +
    "تهدف إلى الإيذاء أو الضغط " +
    "أو عزل شخص بعينه." },
  fileIt: { en: "Send to HR", ar: "إرسال إلى الموارد " +
    "البشرية" },
  filed: { en: "Sent to HR. The person named will not be told.",
    ar: "أُرسلت إلى الموارد البشرية. لن " +
      "يُبلَّغ الشخص المذكور." },
  nothingToReport: { en: "There is nothing to report here.",
    ar: "لا يوجد ما يُبلَّغ عنه هنا." },
  // Concerns (HR)
  concernsTitle: { en: "Feedback concerns", ar: "شكاوى التغذية " +
    "الراجعة" },
  concernsLede: { en: "Concerns about misuse of the feedback feature. " +
    "Only HR reads these.",
  ar: "شكاوى حول إساءة استخدام ميزة التغذية " +
    "الراجعة. لا يقرؤها إلا " +
    "الموارد البشرية." },
  noConcerns: { en: "No concerns filed.", ar: "لم تُرفع أي " +
    "شكاوى." },
  open: { en: "Open", ar: "مفتوحة" },
  closed: { en: "Closed", ar: "مغلقة" },
  aboutWord: { en: "About", ar: "بخصوص" },
  filedBy: { en: "Filed by {name} on {date}",
    ar: "رفعها {name} بتاريخ {date}" },
  closeNote: { en: "Note for the record", ar: "ملاحظة للسجل" },
  closeIt: { en: "Close concern", ar: "إغلاق الشكوى" },
  closedBy: { en: "Closed by {name} on {date}",
    ar: "أغلقها {name} بتاريخ {date}" },
  needNote: { en: "Write a note before closing.",
    ar: "اكتب ملاحظة قبل الإغلاق." },
  hrOnly: { en: "Only HR can read concerns.",
    ar: "الموارد البشرية وحدها تقرأ الشكاوى." },
  entryLabel: { en: "Feedback {id}, from {from} to {to}",
    ar: "التغذية الراجعة {id}، من {from} إلى {to}" },
  personLabel: { en: "The person {name}", ar: "الشخص {name}" },
};
