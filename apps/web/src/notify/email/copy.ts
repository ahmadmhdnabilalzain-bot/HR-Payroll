// NEEDS NATIVE REVIEW: the Arabic copy is authored by Claude.
import type { MailKind } from "./templates";

type Pair = { en: string; ar: string };

/** Screen words of the e-mail pages, each in both languages. */
export const COPY = {
  banner: { en: "Demo mailbox: nothing is sent to a real address",
    ar: "صندوق بريد تجريبي: لا يُرسل أي شيء إلى عنوان حقيقي" },
  setupTitle: { en: "E-mail notifications",
    ar: "إشعارات البريد الإلكتروني" },
  setupLede: { en: "Choose whether the company sends e-mail notices and " +
    "which kinds. Every message goes to the Demo mailbox. Each person " +
    "opts in to the kinds they want. A notice never carries an amount.",
  ar: "اختر هل ترسل الشركة إشعارات بالبريد وأي أنواع منها. كل رسالة " +
    "تذهب إلى صندوق البريد التجريبي. كل شخص يختار الأنواع التي يريدها. " +
    "لا يحمل أي إشعار مبلغاً." },
  readOnly: { en: " You can read this; HR and the General manager " +
    "change it.", ar: " يمكنك القراءة فقط؛ الموارد البشرية والمدير " +
    "العام يغيّرانها." },
  switchLabel: { en: "Send e-mail notifications",
    ar: "إرسال إشعارات البريد الإلكتروني" },
  switchOff: { en: "Off. Nothing is sent while this is off.",
    ar: "متوقف. لا يُرسل شيء أثناء الإيقاف." },
  switchOn: { en: "On. People who opted in get their notices.",
    ar: "يعمل. يتلقى الإشعارات من اختاروها." },
  kinds: { en: "Kinds of notice", ar: "أنواع الإشعارات" },
  preview: { en: "Templates", ar: "القوالب" },
  previewLang: { en: "Preview language", ar: "لغة المعاينة" },
  sample: { en: "Shown with sample values.",
    ar: "تظهر بقيم تجريبية." },
  test: { en: "Send a test to the Demo mailbox",
    ar: "إرسال رسالة تجريبية إلى صندوق البريد التجريبي" },
  testTo: { en: "Address for the test", ar: "عنوان الرسالة التجريبية" },
  testNeedsOn: { en: "Switch e-mail notifications on to send a test.",
    ar: "شغّل إشعارات البريد لإرسال رسالة تجريبية." },
  demoTime: { en: "Demo time of day (UAE)",
    ar: "وقت اليوم التجريبي (الإمارات)" },
  events: { en: "Sample events", ar: "أحداث تجريبية" },
  eventsHelp: { en: "Send five sample notices to the people they are " +
    "about. Each person's opt-ins and quiet hours decide what happens.",
  ar: "أرسل خمسة إشعارات تجريبية إلى المعنيين بها. اختيارات كل شخص " +
    "وساعات الهدوء تقرر ما يحدث." },
  sendEvents: { en: "Send the sample events",
    ar: "إرسال الأحداث التجريبية" },
  release: { en: "Release held mails for this time",
    ar: "إطلاق الرسائل المحجوزة لهذا الوقت" },
  log: { en: "Delivery log", ar: "سجل التسليم" },
  logEmpty: { en: "Nothing has been sent yet.",
    ar: "لم يُرسل شيء بعد." },
  colRef: { en: "Reference", ar: "المرجع" },
  colKind: { en: "Template", ar: "القالب" },
  colTo: { en: "To", ar: "إلى" },
  colState: { en: "State", ar: "الحالة" },
  colReason: { en: "Reason", ar: "السبب" },
  colKeys: { en: "Parameters", ar: "المعاملات" },
  changes: { en: "Changes", ar: "التغييرات" },
  mineTitle: { en: "My notifications", ar: "إشعاراتي" },
  mineLede: { en: "Choose which notices reach your mailbox, in which " +
    "language, and when to keep quiet. Nothing is sent to a real " +
    "address.", ar: "اختر الإشعارات التي تصل إلى بريدك وبأي لغة ومتى " +
    "تهدأ. لا يُرسل شيء إلى عنوان حقيقي." },
  myAddress: { en: "My address", ar: "عنواني" },
  addressHelp: { en: "Leave empty to use the address on file.",
    ar: "اتركه فارغاً لاستخدام العنوان المسجل." },
  save: { en: "Save", ar: "حفظ" },
  badAddress: { en: "Type an address like name@company.example.",
    ar: "اكتب عنواناً مثل name@company.example." },
  myKinds: { en: "Notices I want", ar: "الإشعارات التي أريدها" },
  language: { en: "Language of my e-mails", ar: "لغة رسائلي" },
  quiet: { en: "Quiet hours", ar: "ساعات الهدوء" },
  quietOn: { en: "Hold mail during quiet hours",
    ar: "حجز الرسائل في ساعات الهدوء" },
  quietFrom: { en: "From", ar: "من" },
  quietTo: { en: "Until", ar: "حتى" },
  quietBad: { en: "Start and end must be two different times.",
    ar: "يجب أن يكون البدء والانتهاء وقتين مختلفين." },
  quietHelp: { en: "UAE time. Mail sent in this window waits until it " +
    "ends.", ar: "بتوقيت الإمارات. تنتظر الرسائل المرسلة في هذه الفترة " +
    "حتى تنتهي." },
  sendMine: { en: "Send me a test", ar: "أرسل لي رسالة تجريبية" },
  companyOff: { en: "The company has not switched e-mail on yet.",
    ar: "لم تشغّل الشركة البريد الإلكتروني بعد." },
  mailTitle: { en: "Demo mailbox", ar: "صندوق البريد التجريبي" },
  mailLede: { en: "The messages exactly as they would arrive.",
    ar: "الرسائل كما كانت ستصل تماماً." },
  mailEmpty: { en: "The mailbox fills when the first mail is delivered",
    ar: "يمتلئ صندوق البريد عند تسليم أول رسالة" },
  mailWhy: { en: "A mail shows here only after it has been delivered.",
    ar: "لا تظهر الرسالة هنا إلا بعد تسليمها." },
  mailS1: { en: "A mail kind is switched on in Setup.",
    ar: "يُفعَّل نوع من الرسائل في الإعداد." },
  mailS2: { en: "Something happens that the kind covers.",
    ar: "يحدث ما يغطيه هذا النوع." },
  mailS3: { en: "The mail is delivered and drawn here as it arrives.",
    ar: "تُسلَّم الرسالة وتُعرض هنا كما تصل." },
  mailTo: { en: "To", ar: "إلى" },
  mailHeld: { en: "Held until", ar: "محجوزة حتى" },
  on: { en: "On", ar: "مفعّل" },
  off: { en: "Off", ar: "متوقف" },
  yes: { en: "Yes", ar: "نعم" },
  explainTitle: { en: "How this works", ar: "كيف يعمل هذا" },
  explain: { en: "A mail goes out only when the company switch is on, " +
    "the kind is on and the person opted in. Mail sent in someone's " +
    "quiet hours waits until they end. A failed mail is logged with its " +
    "reason; there is no other channel to fall back on. The log keeps " +
    "the template and the parameter names, not the message text.",
  ar: "لا تخرج الرسالة إلا إذا كان مفتاح الشركة مفعلاً والنوع مفعلاً " +
    "والشخص قد اختارها. الرسائل المرسلة في ساعات الهدوء تنتظر حتى " +
    "تنتهي. الرسالة الفاشلة تُسجل بسببها؛ لا توجد قناة بديلة. " +
    "يحفظ السجل القالب وأسماء المعاملات لا نص الرسالة." },
  toastOn: { en: "E-mail notifications on.",
    ar: "تم تشغيل إشعارات البريد." },
  toastOff: { en: "E-mail notifications off.",
    ar: "تم إيقاف إشعارات البريد." },
  toastSent: { en: "Test sent to the Demo mailbox.",
    ar: "أُرسلت الرسالة التجريبية إلى صندوق البريد التجريبي." },
  toastSaved: { en: "Saved.", ar: "تم الحفظ." },
} as const satisfies Record<string, Pair>;

export type CopyKey = keyof typeof COPY;

export const KIND_NAME: Record<MailKind, Pair> = {
  "payslip-ready": { en: "Payslip ready", ar: "قسيمة الراتب جاهزة" },
  "leave-booked": { en: "Leave booked", ar: "تم حجز الإجازة" },
  "leave-declined": { en: "Leave declined", ar: "تم رفض الإجازة" },
  "decision-request": { en: "Decision waiting",
    ar: "قرار بانتظارك" },
  "expiring-papers": { en: "Paper expiring", ar: "مستند يقترب من الانتهاء" },
  "test-notice": { en: "Test message", ar: "رسالة تجريبية" },
  "daily-digest": { en: "Daily digest", ar: "الملخص اليومي" },
};

export const STATE_NAME: Record<string, Pair> = {
  queued: { en: "Held", ar: "محجوزة" },
  delivered: { en: "Delivered", ar: "سُلّمت" },
  failed: { en: "Failed", ar: "فشلت" },
  skipped: { en: "Not sent", ar: "لم تُرسل" },
};

export const REASON_NAME: Record<string, Pair> = {
  "": { en: "None", ar: "لا شيء" },
  "demo-unreachable": { en: "demo-unreachable: this demo address " +
    "cannot be reached", ar: "demo-unreachable: هذا العنوان " +
    "التجريبي لا يمكن الوصول إليه" },
  "quiet-hours": { en: "quiet-hours: waits for the quiet hours to end",
    ar: "quiet-hours: تنتظر انتهاء ساعات الهدوء" },
  "company-disabled": { en: "company-disabled: the company switch is off",
    ar: "company-disabled: مفتاح الشركة متوقف" },
  "channel-off": { en: "channel-off: this kind is off",
    ar: "channel-off: هذا النوع متوقف" },
  "no-opt-in": { en: "no-opt-in: the person did not opt in",
    ar: "no-opt-in: لم يختر الشخص هذا النوع" },
  digest: { en: "digest: held for the daily digest",
    ar: "digest: محجوزة للملخص اليومي" },
  "in-digest": { en: "in-digest: sent inside the daily digest",
    ar: "in-digest: أُرسلت داخل الملخص اليومي" },
  "no-address": { en: "no-address: no address on file",
    ar: "no-address: لا يوجد عنوان" },
  "bad-address": { en: "bad-address: not an address",
    ar: "bad-address: ليس عنواناً" },
};

export const say = (lang: "en" | "ar", k: CopyKey): string =>
  COPY[k][lang];
export const reasonText = (lang: "en" | "ar", r: string): string =>
  (REASON_NAME[r] ?? { en: r, ar: r })[lang];
