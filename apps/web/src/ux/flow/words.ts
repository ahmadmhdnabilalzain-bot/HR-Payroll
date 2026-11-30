import { useLocale } from "../../i18n/LocaleProvider";

/**
 * Every word of the flow helpers (leave day picker, live letter
 * preview, sample data, sign-off sheet), in English and Arabic, here
 * and not in the shared catalogue. State is a word, never colour alone.
 * Decisions are "sign off" and "decline", never "approved". The
 * coverage minimum is a planning default, never a legal figure.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
export const EN = {
  "pick.title": "Pick your days",
  "pick.help": "Arrow keys move between days. Enter picks the first " +
    "day, then the last day. Each day shows how many of your team are " +
    "already off.",
  "pick.grid": "Days of {month}",
  "pick.prev": "Earlier month",
  "pick.next": "Later month",
  "pick.off": "{n} of {team} off",
  "pick.none": "Nobody else off",
  "pick.offShort": "{n} off",
  "pick.short": "Short-staffed",
  "pick.rest": "Day off",
  "pick.picked": "Your day",
  "pick.first": "First day",
  "pick.last": "Last day",
  "pick.cell": "{date}: {state}",
  "pick.chosen": "Chosen: {range}",
  "pick.none2": "No days chosen yet",
  "pick.shortSome": "{n} chosen days would leave the team short-staffed.",
  "pick.shortNone": "No chosen day would leave the team short-staffed.",
  "pick.why": "How this is worked out",
  "pick.xTitle": "Team cover on a day",
  "pick.xSubject": "Your team of {team}",
  "pick.xSummary": "A day is short-staffed when fewer than {need} of " +
    "{team} would be at work if you were off. The minimum is {pct}% of " +
    "the team, rounded up.",
  "pick.xResult": "Short-staffed days in the range",
  "pick.xTeam": "People in the team",
  "pick.xNeed": "Needed at work",
  "pick.xOffRule": "Minimum cover",
  "pick.xDefault": "A planning default: this company has not set its " +
    "own minimum. Waiting requests count as off.",
  "pick.xFrom": "The team list and the leave requests",
  "pick.xScope": "Counts only. No names are shown here, and the rule " +
    "informs the person who decides; it does not stop a request.",
  "prev.title": "Letter preview",
  "prev.label": "Preview of the letter as it will be sent",
  "prev.live": "Updates as you change the fields.",
  "prev.read": "I have read the letter as it will be sent",
  "prev.first": "Read the preview, then tick the box to send or " +
    "download.",
  "prev.send": "Send",
  "prev.download": "Download PDF",
  "prev.lang": "Preview language",
  "prev.en": "English",
  "prev.ar": "العربية",
  "sample.load": "Load sample data",
  "sample.remove": "Remove sample data",
  "sample.tag": "Sample",
  "sample.banner": "Sample data: fictional rows for trying this " +
    "screen. They are held in this demo only and are not part of any " +
    "pay run or report.",
  "sample.loaded": "Sample data loaded",
  "sample.removed": "Sample data removed",
  "sample.why": "Nothing is here yet. You can fill this screen with " +
    "clearly labelled fictional rows to see how it works, and remove " +
    "them again at any time.",
  "sample.audit.load": "{who} loaded sample data on the {screen} screen.",
  "sample.audit.remove": "{who} removed the sample data on the " +
    "{screen} screen.",
  "sample.gigs": "Gigs",
  "sample.drafts": "Suggested changes",
  "sample.links": "Document room links",
  "sample.gig1": "Sample: help with the stock count",
  "sample.gig1b": "Two days of work. A fictional gig.",
  "sample.gig2": "Sample: cover the front desk",
  "sample.gig2b": "One day of work. A fictional gig.",
  "sample.dr1": "Sample: a clearer notice-period sentence",
  "sample.dr1b": "A fictional suggested change. Nothing is filed or sent.",
  "sample.dr2": "Sample: a shorter leave policy summary",
  "sample.dr2b": "A fictional suggested change. Nothing is filed or sent.",
  "sample.ln1": "Sample: a link to a fictional offer pack",
  "sample.ln1b": "A fictional link. It opens nothing.",
  "sample.ln2": "Sample: a link to a fictional policy file",
  "sample.ln2b": "A fictional link. It opens nothing.",
  "sign.title": "Confirm the sign-off",
  "sign.what": "You are signing off",
  "sign.figure": "The figure",
  "sign.explain": "Why this number",
  "sign.who": "Signing as",
  "sign.next": "What happens next",
  "sign.confirm": "Confirm sign-off",
  "sign.cancel": "Cancel",
  "sign.nofig": "No amount on this one.",
  "sign.countKept": "The Waiting for a decision count stays at {n} " +
    "until you confirm.",
  "sign.next.leave": "The request is booked and the person is told.",
  "sign.next.expense": "The claim goes on to the next pay run.",
  "sign.next.pay-run": "The pay run moves on to the next step.",
  "sign.next.overtime": "The overtime goes into the pay run.",
  "sign.next.access": "IT sets up the access.",
  "sign.xTitle": "The figure on this request",
  "sign.xSummary": "The amount is the one recorded on the request. " +
    "Nothing is recalculated here.",
  "sign.xResult": "Amount on the request",
  "sign.xFrom": "The request",
  "sign.xScope": "Signing off records your decision; you can undo it " +
    "from the message that follows.",
} as const;

export const AR: Record<keyof typeof EN, string> = {
  "pick.title": "اختر أيامك",
  "pick.help": "مفاتيح الأسهم تنقلك بين الأيام. مفتاح الإدخال يختار " +
    "اليوم الأول ثم اليوم الأخير. يعرض كل يوم عدد من هم في إجازة " +
    "من فريقك.",
  "pick.grid": "أيام {month}",
  "pick.prev": "الشهر السابق",
  "pick.next": "الشهر التالي",
  "pick.off": "{n} من {team} في إجازة",
  "pick.none": "لا أحد آخر في إجازة",
  "pick.offShort": "{n} في إجازة",
  "pick.short": "نقص في الكوادر",
  "pick.rest": "يوم عطلة",
  "pick.picked": "يومك",
  "pick.first": "اليوم الأول",
  "pick.last": "اليوم الأخير",
  "pick.cell": "{date}: {state}",
  "pick.chosen": "المختار: {range}",
  "pick.none2": "لم تختر أي يوم بعد",
  "pick.shortSome": "{n} من الأيام المختارة ستترك الفريق ناقصًا.",
  "pick.shortNone": "لا يوم مختار يترك الفريق ناقصًا.",
  "pick.why": "كيف يُحسب هذا",
  "pick.xTitle": "تغطية الفريق في يوم",
  "pick.xSubject": "فريقك المكوّن من {team}",
  "pick.xSummary": "يكون اليوم ناقص الكوادر عندما يقل عدد الحاضرين " +
    "عن {need} من {team} لو كنت في إجازة. الحد الأدنى {pct}% من " +
    "الفريق، مقرّبًا إلى الأعلى.",
  "pick.xResult": "الأيام الناقصة في المدى",
  "pick.xTeam": "عدد أفراد الفريق",
  "pick.xNeed": "المطلوب في العمل",
  "pick.xOffRule": "الحد الأدنى للتغطية",
  "pick.xDefault": "قيمة تخطيط افتراضية: لم تحدد هذه الشركة حدًا " +
    "خاصًا بها. الطلبات المنتظرة تُحسب إجازة.",
  "pick.xFrom": "قائمة الفريق وطلبات الإجازة",
  "pick.xScope": "أعداد فقط. لا تظهر أسماء هنا، والقاعدة تفيد من " +
    "يقرر ولا تمنع الطلب.",
  "prev.title": "معاينة الخطاب",
  "prev.label": "معاينة الخطاب كما سيُرسل",
  "prev.live": "تتحدث المعاينة أثناء تغيير الحقول.",
  "prev.read": "قرأت الخطاب كما سيُرسل",
  "prev.first": "اقرأ المعاينة ثم ضع علامة في المربع للإرسال أو " +
    "التنزيل.",
  "prev.send": "إرسال",
  "prev.download": "تنزيل PDF",
  "prev.lang": "لغة المعاينة",
  "prev.en": "English",
  "prev.ar": "العربية",
  "sample.load": "تحميل بيانات نموذجية",
  "sample.remove": "إزالة البيانات النموذجية",
  "sample.tag": "نموذج",
  "sample.banner": "بيانات نموذجية: صفوف خيالية لتجربة هذه الشاشة. " +
    "تُحفظ في هذا العرض فقط ولا تدخل في أي دورة رواتب أو تقرير.",
  "sample.loaded": "تم تحميل البيانات النموذجية",
  "sample.removed": "تمت إزالة البيانات النموذجية",
  "sample.why": "لا شيء هنا بعد. يمكنك ملء هذه الشاشة بصفوف خيالية " +
    "موسومة بوضوح لترى كيف تعمل، وإزالتها في أي وقت.",
  "sample.audit.load": "حمّل {who} بيانات نموذجية في شاشة {screen}.",
  "sample.audit.remove": "أزال {who} البيانات النموذجية في شاشة " +
    "{screen}.",
  "sample.gigs": "المهام المؤقتة",
  "sample.drafts": "التغييرات المقترحة",
  "sample.links": "روابط غرفة المستندات",
  "sample.gig1": "نموذج: مساعدة في جرد المخزون",
  "sample.gig1b": "يومان من العمل. مهمة خيالية.",
  "sample.gig2": "نموذج: تغطية مكتب الاستقبال",
  "sample.gig2b": "يوم عمل واحد. مهمة خيالية.",
  "sample.dr1": "نموذج: صياغة أوضح لجملة فترة الإشعار",
  "sample.dr1b": "تغيير مقترح خيالي. لا يُقدَّم ولا يُرسل شيء.",
  "sample.dr2": "نموذج: ملخص أقصر لسياسة الإجازات",
  "sample.dr2b": "تغيير مقترح خيالي. لا يُقدَّم ولا يُرسل شيء.",
  "sample.ln1": "نموذج: رابط إلى حزمة عرض خيالية",
  "sample.ln1b": "رابط خيالي. لا يفتح شيئًا.",
  "sample.ln2": "نموذج: رابط إلى ملف سياسة خيالي",
  "sample.ln2b": "رابط خيالي. لا يفتح شيئًا.",
  "sign.title": "تأكيد التوقيع",
  "sign.what": "أنت توقّع على",
  "sign.figure": "الرقم",
  "sign.explain": "لماذا هذا الرقم",
  "sign.who": "توقّع بصفتك",
  "sign.next": "ما الذي يحدث بعد ذلك",
  "sign.confirm": "تأكيد التوقيع",
  "sign.cancel": "إلغاء",
  "sign.nofig": "لا مبلغ في هذا الطلب.",
  "sign.countKept": "يبقى عدد بانتظار قرار عند {n} حتى تؤكد.",
  "sign.next.leave": "يُحجز الطلب ويُبلَّغ صاحبه.",
  "sign.next.expense": "تنتقل المطالبة إلى دورة الرواتب القادمة.",
  "sign.next.pay-run": "تنتقل دورة الرواتب إلى الخطوة التالية.",
  "sign.next.overtime": "تدخل الساعات الإضافية في دورة الرواتب.",
  "sign.next.access": "يجهّز قسم تقنية المعلومات الصلاحية.",
  "sign.xTitle": "الرقم في هذا الطلب",
  "sign.xSummary": "المبلغ هو المسجّل في الطلب. لا يُعاد حساب شيء هنا.",
  "sign.xResult": "المبلغ في الطلب",
  "sign.xFrom": "الطلب",
  "sign.xScope": "يسجّل التوقيع قرارك، ويمكنك التراجع من الرسالة " +
    "التي تلي.",
};

type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill(((lang === "ar" ? AR : EN) as Record<string, string>)[k] ?? k, v);

export function useWords(): Say {
  return sayIn(useLocale().lang);
}
