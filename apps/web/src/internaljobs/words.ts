// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Lang } from "../i18n/types";

export interface Pair { en: string; ar: string }

export const pick = (p: Pair, lang: Lang): string => p[lang];

/** Fills {name} style placeholders; the same keys in both languages. */
export function fill(text: string, vars: Record<string, string>): string {
  return Object.entries(vars).reduce((t, [k, v]) =>
    t.split(`{${k}}`).join(v), text);
}

export const W = {
  title: { en: "Internal job board", ar: "لوحة الوظائف الداخلية" },
  lede: { en: "Open positions are shown to current staff first. Your " +
    "interest goes to the recruiting pipeline as an internal candidate.",
  ar: "تُعرض الوظائف المفتوحة على الموظفين الحاليين أولاً. يذهب اهتمامك " +
    "إلى خط التوظيف كمرشح داخلي." },
  none: { en: "No open positions right now.",
    ar: "لا توجد وظائف مفتوحة الآن." },
  internalFirst: { en: "Internal first. Open to external posting from {date}.",
    ar: "داخلية أولاً. تُفتح للنشر الخارجي من {date}." },
  external: { en: "Open to external posting too.",
    ar: "مفتوحة للنشر الخارجي أيضاً." },
  settingsLink: { en: "Board settings", ar: "إعدادات اللوحة" },
  back: { en: "Back to the internal job board",
    ar: "العودة إلى لوحة الوظائف الداخلية" },
  department: { en: "Department", ar: "القسم" },
  place: { en: "Place", ar: "المكان" },
  grade: { en: "Grade", ar: "الدرجة" },
  headcount: { en: "Positions", ar: "عدد الوظائف" },
  manager: { en: "Hiring manager", ar: "مدير التوظيف" },
  signedOff: { en: "Signed off on", ar: "تاريخ التأكيد" },
  interest: { en: "I am interested", ar: "أنا مهتم" },
  note: { en: "Short note (optional)", ar: "ملاحظة قصيرة (اختياري)" },
  noteHint: { en: "Up to 300 characters. Your name and work email are " +
    "copied with it; nothing else.",
  ar: "حتى 300 حرف. يُنسخ اسمك وبريدك الوظيفي معه، ولا شيء آخر." },
  sent: { en: "Your interest is with recruiting.",
    ar: "طلب اهتمامك عند فريق التوظيف." },
  sentOn: { en: "You expressed interest on {date}.",
    ar: "أبديت اهتمامك في {date}." },
  yours: { en: "Your interest", ar: "اهتمامك" },
  notStaff: { en: "Only current staff can express interest in a role.",
    ar: "يمكن للموظفين الحاليين فقط إبداء الاهتمام بالوظيفة." },
  countHr: { en: "Interest received: {count}.",
    ar: "عدد الاهتمامات المستلمة: {count}." },
  noticesTitle: { en: "Notices for you", ar: "إشعارات لك" },
  noticesNone: { en: "No one has expressed interest yet.",
    ar: "لم يبدِ أحد اهتمامه بعد." },
  noticeRow: { en: "{name} expressed interest on {date}.",
    ar: "أبدى {name} اهتمامه في {date}." },
  notFound: { en: "This position is not open.",
    ar: "هذه الوظيفة غير مفتوحة." },
  settingsTitle: { en: "Internal job board settings",
    ar: "إعدادات لوحة الوظائف الداخلية" },
  settingsLede: { en: "Changes are kept in a log and can be taken back. " +
    "Only HR changes these; the General manager can read them.",
  ar: "تُحفظ التغييرات في سجل ويمكن التراجع عنها. الموارد البشرية وحدها " +
    "تغيّرها، والمدير العام يطّلع عليها." },
  windowLabel: { en: "Internal window, in days",
    ar: "فترة الأولوية الداخلية، بالأيام" },
  windowHelp: { en: "Whole days, 0 to 60. A position is internal first " +
    "from its sign-off date for this many days.",
  ar: "أيام كاملة من 0 إلى 60. تكون الوظيفة داخلية أولاً من تاريخ " +
    "تأكيدها لهذا العدد من الأيام." },
  tellLabel: { en: "Tell the hiring manager of each interest",
    ar: "إبلاغ مدير التوظيف بكل اهتمام" },
  tellHelp: { en: "When on, the hiring manager sees a notice for each " +
    "interest in their own position.",
  ar: "عند التشغيل، يرى مدير التوظيف إشعاراً بكل اهتمام في وظيفته." },
  windowValue: { en: "{days} days", ar: "{days} يوماً" },
  on: { en: "On", ar: "مفعّل" },
  off: { en: "Off", ar: "متوقف" },
  save: { en: "Save", ar: "حفظ" },
  turnOn: { en: "Turn on", ar: "تشغيل" },
  turnOff: { en: "Turn off", ar: "إيقاف" },
  invalidDays: { en: "Enter whole days from 0 to 60.",
    ar: "أدخل أياماً كاملة من 0 إلى 60." },
  saved: { en: "Saved.", ar: "تم الحفظ." },
  logTitle: { en: "Change log", ar: "سجل التغييرات" },
  logNone: { en: "No changes yet.", ar: "لا توجد تغييرات بعد." },
  logLine: { en: "{who}: {setting} set to {value}.",
    ar: "{who}: تم ضبط {setting} على {value}." },
  takenBack: { en: "taken back", ar: "تم التراجع عنها" },
  undo: { en: "Undo", ar: "تراجع" },
  readOnlyNote: { en: "You can read these settings but not change them.",
    ar: "يمكنك قراءة هذه الإعدادات دون تغييرها." },
  windowName: { en: "Internal window", ar: "فترة الأولوية الداخلية" },
  tellName: { en: "Manager notices", ar: "إشعارات المدير" },
  readOnly: { en: "This page is read only for your session.",
    ar: "هذه الصفحة للقراءة فقط في جلستك." },
} as const satisfies Record<string, Pair>;
