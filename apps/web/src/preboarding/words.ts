// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude, not
// yet confirmed by a native speaker.
import { useLocale } from "../i18n/LocaleProvider";
import type { Lang } from "../i18n/types";

/** One string in both languages; `{name}` marks a placeholder. */
interface Pair { en: string; ar: string }
const p = (en: string, ar: string): Pair => ({ en, ar });

export const WORDS = {
  title: p("Pre-boarding", "ما قبل الالتحاق"),
  lede: p("Papers, personal details and signatures a joiner completes " +
    "before the start date. HR verifies each paper.",
  "الأوراق والبيانات الشخصية والتوقيعات التي يستكملها المنضم قبل " +
    "تاريخ المباشرة. تتحقق الموارد البشرية من كل ورقة."),
  offTitle: p("Pre-boarding is off", "ما قبل الالتحاق متوقف"),
  offBody: p("Switch it on to start packs for joiners. Nothing is sent " +
    "to anyone while it is off.",
  "فعّله لبدء الحزم للمنضمين. لا يُرسل شيء إلى أحد وهو متوقف."),
  switchOn: p("Switch on", "تشغيل"),
  switchOff: p("Switch off", "إيقاف"),
  startTitle: p("Start a pack", "بدء حزمة"),
  startLede: p("The link works until the start date, then it stops.",
    "يعمل الرابط حتى تاريخ المباشرة ثم يتوقف."),
  joiner: p("Joiner", "المنضم"),
  startDate: p("Start date (YYYY-MM-DD)", "تاريخ المباشرة (YYYY-MM-DD)"),
  start: p("Start pack", "بدء الحزمة"),
  noJoiners: p("Every joiner already has a pack.",
    "لكل منضم حزمة بالفعل."),
  badDate: p("Enter the start date as YYYY-MM-DD.",
    "أدخل تاريخ المباشرة بصيغة YYYY-MM-DD."),
  packsTitle: p("Joiners", "المنضمون"),
  packsEmpty: p("No packs yet.", "لا توجد حزم بعد."),
  progress: p("{done} of {of} papers verified",
    "تم التحقق من {done} من {of} ورقة"),
  open: p("Open", "مفتوح"),
  missing: p("Missing", "ناقص"),
  rejected: p("Rejected", "مرفوض"),
  toVerify: p("To verify", "للتحقق"),
  verify: p("Verify", "تحقق"),
  reject: p("Reject", "رفض"),
  reason: p("Reason for rejecting", "سبب الرفض"),
  reasonNeeded: p("Give a reason before rejecting.",
    "اذكر السبب قبل الرفض."),
  remind: p("Send reminder", "إرسال تذكير"),
  remindNote: p("Reminder: please upload your missing papers.",
    "تذكير: يرجى رفع الأوراق الناقصة."),
  reminded: p("Reminders sent: {n}", "التذكيرات المرسلة: {n}"),
  signs: p("Signed: {done} of {of}", "موقّع: {done} من {of}"),
  personal: p("Personal details", "البيانات الشخصية"),
  personalDone: p("Given", "مُقدّمة"),
  personalMissing: p("Not yet given", "لم تُقدَّم بعد"),
  dayOne: p("Create employee record", "إنشاء سجل الموظف"),
  dayOneNotYet: p("Complete every paper, the details and the signatures " +
    "first.", "أكمل كل الأوراق والبيانات والتوقيعات أولاً."),
  dayOneDone: p("Record created on {on}", "أُنشئ السجل في {on}"),
  revoke: p("Stop the link", "إيقاف الرابط"),
  revoked: p("Link stopped", "أُوقف الرابط"),
  outside: p("Only HR and the general manager can see pre-boarding.",
    "الموارد البشرية والمدير العام فقط يمكنهما رؤية ما قبل الالتحاق."),
  docKind: p("Paper", "الورقة"),
  kindPassport: p("Passport", "جواز السفر"),
  kindVisa: p("Visa page", "صفحة التأشيرة"),
  kindEid: p("Emirates ID", "الهوية الإماراتية"),
  kindPhoto: p("Photo", "صورة شخصية"),
  kindCert: p("Certificate", "الشهادة"),
  kindBank: p("Bank letter", "خطاب البنك"),
  planTitle: p("First-week plan", "خطة الأسبوع الأول"),
  day: p("Day {n}", "اليوم {n}"),
  saved: p("Saved", "تم الحفظ"),
} as const;

export type WordKey = keyof typeof WORDS;
export type WVars = Record<string, string | number>;
export type W = (k: WordKey, v?: WVars) => string;

export const wFor = (lang: Lang): W => (k, v = {}) =>
  WORDS[k][lang === "ar" ? "ar" : "en"].replace(/\{(\w+)\}/g, (all, n:
    string) => v[n] === undefined ? all : String(v[n]));

export function useW(): W {
  return wFor(useLocale().lang);
}
