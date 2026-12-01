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
  // Joiner page and HR day-one step. Each Arabic line needs native review.
  // ar: needs native review
  linkShownOnce: p("Copy this link now. It is shown once and is not stored.",
    "انسخ هذا الرابط الآن. يُعرض مرة واحدة ولا يُحفظ."),
  // ar: needs native review
  linkLabel: p("Joiner link", "رابط المنضم"),
  // ar: needs native review
  refusedTitle: p("This link is not available",
    "هذا الرابط غير متاح"),
  // ar: needs native review
  refusedBody: p("Check the link you were sent, or ask HR for a new one.",
    "تحقق من الرابط المُرسل إليك، أو اطلب رابطاً جديداً من الموارد البشرية."),
  // ar: needs native review
  joinWelcome: p("Welcome, {name}", "أهلاً بك، {name}"),
  // ar: needs native review
  joinStart: p("Your start date is {date}.", "تاريخ مباشرتك هو {date}."),
  // ar: needs native review
  docsTitle: p("Documents to upload", "الأوراق المطلوب رفعها"),
  // ar: needs native review
  docsLede: p("Upload a clear copy of each paper. HR checks each one.",
    "ارفع نسخة واضحة من كل ورقة. تتحقق الموارد البشرية من كل واحدة."),
  // ar: needs native review
  demoNothing: p("Demo: nothing leaves this browser.",
    "عرض تجريبي: لا يغادر شيء هذا المتصفح."),
  // ar: needs native review
  uploadPaper: p("Upload {paper}", "رفع {paper}"),
  // ar: needs native review
  uploadedWord: p("Uploaded", "مرفوعة"),
  // ar: needs native review
  verifiedWord: p("Verified", "تم التحقق"),
  // ar: needs native review
  fileShown: p("File: {file}", "الملف: {file}"),
  // ar: needs native review
  fieldLegalName: p("Full legal name", "الاسم القانوني الكامل"),
  // ar: needs native review
  fieldPreferred: p("Preferred name", "الاسم المفضل"),
  // ar: needs native review
  fieldDob: p("Date of birth (YYYY-MM-DD)", "تاريخ الميلاد (YYYY-MM-DD)"),
  // ar: needs native review
  fieldMobile: p("Mobile", "الهاتف المحمول"),
  // ar: needs native review
  fieldEmail: p("Personal email", "البريد الإلكتروني الشخصي"),
  // ar: needs native review
  fieldAddress: p("Home address", "عنوان السكن"),
  // ar: needs native review
  fieldEmergencyName: p("Emergency contact name",
    "اسم جهة الاتصال للطوارئ"),
  // ar: needs native review
  fieldEmergencyPhone: p("Emergency contact phone",
    "هاتف جهة الاتصال للطوارئ"),
  // ar: needs native review
  fieldBankName: p("Bank name", "اسم البنك"),
  // ar: needs native review
  fieldAccountHolder: p("Account holder name", "اسم صاحب الحساب"),
  // ar: needs native review
  fieldIban: p("IBAN (only the last four digits are kept)",
    "رقم IBAN (تُحفظ الأرقام الأربعة الأخيرة فقط)"),
  // ar: needs native review
  saveDetails: p("Save details", "حفظ البيانات"),
  // ar: needs native review
  fillRequired: p("Fill in every required field.",
    "املأ كل الحقول المطلوبة."),
  // ar: needs native review
  ibanInvalid: p("Enter a valid IBAN. Its last four characters must be " +
    "digits.", "أدخل رقم IBAN صالحاً. يجب أن تكون آخر أربعة أحرف أرقاماً."),
  // ar: needs native review
  signTitle: p("Sign your documents", "وقّع مستنداتك"),
  // ar: needs native review
  signLede: p("Type your full name as it is in your personal details, " +
    "then sign each document.",
  "اكتب اسمك الكامل كما هو في بياناتك الشخصية، ثم وقّع كل مستند."),
  // ar: needs native review
  signTyped: p("Your full name", "اسمك الكامل"),
  // ar: needs native review
  signButton: p("Sign", "توقيع"),
  // ar: needs native review
  signed: p("Signed", "موقّع"),
  // ar: needs native review
  notSigned: p("Not yet signed", "لم يُوقَّع بعد"),
  // ar: needs native review
  signNeedsDetails: p("Save your personal details first.",
    "احفظ بياناتك الشخصية أولاً."),
  // ar: needs native review
  signMismatch: p("The name does not match your personal details.",
    "الاسم لا يطابق بياناتك الشخصية."),
  // ar: needs native review
  docContract: p("Employment contract", "عقد العمل"),
  // ar: needs native review
  docConduct: p("Code of conduct", "مدونة السلوك"),
  // ar: needs native review
  docData: p("Data policy", "سياسة البيانات"),
  // ar: needs native review
  dayOneTitle: p("Your first day", "يومك الأول"),
  // ar: needs native review
  startOn: p("Start date: {date}", "تاريخ المباشرة: {date}"),
  // ar: needs native review
  bringTitle: p("What to bring", "ما يجب إحضاره"),
  // ar: needs native review
  bringLine: p("The original of each paper you uploaded.",
    "الأصل من كل ورقة رفعتها."),
  // ar: needs native review
  contactTitle: p("Who to contact", "من تتصل به"),
  // ar: needs native review
  contactLine: p("{name}, {role}", "{name}، {role}"),
  // ar: needs native review
  planLine: p("{title}: {where}", "{title}: {where}"),
  // ar: needs native review
  daySummary: p("{name} starts {start}. {papers} papers and {signs} " +
    "signed documents are on file.",
  "{name} تبدأ في {start}. لدينا {papers} ورقة و{signs} مستندات موقّعة."),
  // ar: needs native review
  dayOneCopy: p("Creating the record copies the personal details and the " +
    "signed documents once. Bank details are not copied.",
  "إنشاء السجل ينسخ البيانات الشخصية والمستندات الموقّعة مرة واحدة. " +
    "لا تُنسخ البيانات البنكية."),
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
