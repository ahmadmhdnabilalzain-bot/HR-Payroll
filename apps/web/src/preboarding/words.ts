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
  why: p("Why this figure: {what}", "لماذا هذا الرقم: {what}"),
  // NEEDS NATIVE REVIEW
  whyProgress: p("the papers HR has verified, out of the {of} this joiner " +
    "needs", "الأوراق التي تحققت منها الموارد البشرية من أصل {of} مطلوبة " +
    "من هذا المنضم"),
  // NEEDS NATIVE REVIEW
  whySigns: p("the documents signed with a typed name, out of {of}",
    "المستندات الموقّعة بالاسم المكتوب، من أصل {of}"),
  // NEEDS NATIVE REVIEW
  whyDetails: p("whether the personal and bank details have been saved",
    "هل حُفظت البيانات الشخصية والبنكية"),
  // NEEDS NATIVE REVIEW
  whyReminders: p("the reminders HR has sent to this joiner",
    "التذكيرات التي أرسلتها الموارد البشرية إلى هذا المنضم"),
  // NEEDS NATIVE REVIEW
  whyJoiner: p("the papers HR has verified, and the documents you have signed",
    "الأوراق التي تحققت منها الموارد البشرية، والمستندات التي وقّعتها"),
  // NEEDS NATIVE REVIEW
  whyDayOne: p("the papers and signed documents on file for this joiner",
    "الأوراق والمستندات الموقّعة المحفوظة لهذا المنضم"),
  // NEEDS NATIVE REVIEW
  ibanSaved: p("Bank account ending in {last4}. Only these digits are kept.",
    "حساب بنكي ينتهي بـ {last4}. تُحفظ هذه الأرقام فقط."),
  // NEEDS NATIVE REVIEW
  linkExpired: p("The link expired on {on}.", "انتهت صلاحية الرابط في {on}."),
  // Joiner page and HR day-one step. Each Arabic line needs native review.
  // NEEDS NATIVE REVIEW
  linkShownOnce: p("Copy this link now. It is shown once and is not stored.",
    "انسخ هذا الرابط الآن. يُعرض مرة واحدة ولا يُحفظ."),
  // NEEDS NATIVE REVIEW
  linkLabel: p("Joiner link", "رابط المنضم"),
  // NEEDS NATIVE REVIEW
  refusedTitle: p("This link is not available",
    "هذا الرابط غير متاح"),
  // NEEDS NATIVE REVIEW
  refusedBody: p("Check the link you were sent, or ask HR for a new one.",
    "تحقق من الرابط المُرسل إليك، أو اطلب رابطاً جديداً من الموارد البشرية."),
  // NEEDS NATIVE REVIEW
  joinWelcome: p("Welcome, {name}", "أهلاً بك، {name}"),
  // NEEDS NATIVE REVIEW
  joinStart: p("Your start date is {date}.", "تاريخ مباشرتك هو {date}."),
  // NEEDS NATIVE REVIEW
  docsTitle: p("Documents to upload", "الأوراق المطلوب رفعها"),
  // NEEDS NATIVE REVIEW
  docsLede: p("Upload a clear copy of each paper. HR checks each one.",
    "ارفع نسخة واضحة من كل ورقة. تتحقق الموارد البشرية من كل واحدة."),
  // NEEDS NATIVE REVIEW
  demoNothing: p("Demo: nothing leaves this browser.",
    "عرض تجريبي: لا يغادر شيء هذا المتصفح."),
  // NEEDS NATIVE REVIEW
  uploadPaper: p("Upload {paper}", "رفع {paper}"),
  // NEEDS NATIVE REVIEW
  uploadedWord: p("Uploaded", "مرفوعة"),
  // NEEDS NATIVE REVIEW
  verifiedWord: p("Verified", "تم التحقق"),
  // NEEDS NATIVE REVIEW
  fileShown: p("File: {file}", "الملف: {file}"),
  // NEEDS NATIVE REVIEW
  fieldLegalName: p("Full legal name", "الاسم القانوني الكامل"),
  // NEEDS NATIVE REVIEW
  fieldPreferred: p("Preferred name", "الاسم المفضل"),
  // NEEDS NATIVE REVIEW
  fieldDob: p("Date of birth (YYYY-MM-DD)", "تاريخ الميلاد (YYYY-MM-DD)"),
  // NEEDS NATIVE REVIEW
  fieldMobile: p("Mobile", "الهاتف المحمول"),
  // NEEDS NATIVE REVIEW
  fieldEmail: p("Personal email", "البريد الإلكتروني الشخصي"),
  // NEEDS NATIVE REVIEW
  fieldAddress: p("Home address", "عنوان السكن"),
  // NEEDS NATIVE REVIEW
  fieldEmergencyName: p("Emergency contact name",
    "اسم جهة الاتصال للطوارئ"),
  // NEEDS NATIVE REVIEW
  fieldEmergencyPhone: p("Emergency contact phone",
    "هاتف جهة الاتصال للطوارئ"),
  // NEEDS NATIVE REVIEW
  fieldBankName: p("Bank name", "اسم البنك"),
  // NEEDS NATIVE REVIEW
  fieldAccountHolder: p("Account holder name", "اسم صاحب الحساب"),
  // NEEDS NATIVE REVIEW
  fieldIban: p("IBAN (only the last four digits are kept)",
    "رقم IBAN (تُحفظ الأرقام الأربعة الأخيرة فقط)"),
  // NEEDS NATIVE REVIEW
  saveDetails: p("Save details", "حفظ البيانات"),
  // NEEDS NATIVE REVIEW
  fillRequired: p("Fill in every required field.",
    "املأ كل الحقول المطلوبة."),
  // NEEDS NATIVE REVIEW
  ibanInvalid: p("Enter a valid IBAN. Its last four characters must be " +
    "digits.", "أدخل رقم IBAN صالحاً. يجب أن تكون آخر أربعة أحرف أرقاماً."),
  // NEEDS NATIVE REVIEW
  signTitle: p("Sign your documents", "وقّع مستنداتك"),
  // NEEDS NATIVE REVIEW
  signLede: p("Type your full name as it is in your personal details, " +
    "then sign each document.",
  "اكتب اسمك الكامل كما هو في بياناتك الشخصية، ثم وقّع كل مستند."),
  // NEEDS NATIVE REVIEW
  signTyped: p("Your full name", "اسمك الكامل"),
  // NEEDS NATIVE REVIEW
  signButton: p("Sign", "توقيع"),
  // NEEDS NATIVE REVIEW
  signed: p("Signed", "موقّع"),
  // NEEDS NATIVE REVIEW
  notSigned: p("Not yet signed", "لم يُوقَّع بعد"),
  // NEEDS NATIVE REVIEW
  signNeedsDetails: p("Save your personal details first.",
    "احفظ بياناتك الشخصية أولاً."),
  // NEEDS NATIVE REVIEW
  signMismatch: p("The name does not match your personal details.",
    "الاسم لا يطابق بياناتك الشخصية."),
  // NEEDS NATIVE REVIEW
  docContract: p("Employment contract", "عقد العمل"),
  // NEEDS NATIVE REVIEW
  docConduct: p("Code of conduct", "مدونة السلوك"),
  // NEEDS NATIVE REVIEW
  docData: p("Data policy", "سياسة البيانات"),
  // NEEDS NATIVE REVIEW
  dayOneTitle: p("Your first day", "يومك الأول"),
  // NEEDS NATIVE REVIEW
  startOn: p("Start date: {date}", "تاريخ المباشرة: {date}"),
  // NEEDS NATIVE REVIEW
  bringTitle: p("What to bring", "ما يجب إحضاره"),
  // NEEDS NATIVE REVIEW
  bringLine: p("The original of each paper you uploaded.",
    "الأصل من كل ورقة رفعتها."),
  // NEEDS NATIVE REVIEW
  contactTitle: p("Who to contact", "من تتصل به"),
  // NEEDS NATIVE REVIEW
  contactLine: p("{name}, {role}", "{name}، {role}"),
  // NEEDS NATIVE REVIEW
  planLine: p("{title}: {where}", "{title}: {where}"),
  // NEEDS NATIVE REVIEW
  daySummary: p("{name} starts {start}. {papers} papers and {signs} " +
    "signed documents are on file.",
  "{name} تبدأ في {start}. لدينا {papers} ورقة و{signs} مستندات موقّعة."),
  // NEEDS NATIVE REVIEW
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
