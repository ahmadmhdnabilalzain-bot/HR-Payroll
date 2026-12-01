// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { wfh as en } from "../en/wfh";
import type { ArOf } from "../types";

export const wfh: ArOf<typeof en> = {
  myTitle: "وكيل العمل من المنزل",
  myLede: "بقبولك، يحسب وكيل على حاسوبك دقائق النشاط والخمول أثناء " +
    "تسجيل حضورك للعمل عن بُعد. ترى كل ما يرسله.",
  peopleTitle: "وكيل العمل من المنزل: من قَبِل",
  peopleLede: "يقرر كل شخص بنفسه. ترى الموارد البشرية المجاميع اليومية " +
    "فقط، ولا ترى التفاصيل ساعة بساعة.",
  neverTitle: "لا يُلتقط أبدًا، دون أي مفتاح لتشغيله",
  neverText: "لا لقطات شاشة ولا تسجيل فيديو للشاشة. لا ضغطات مفاتيح. " +
    "لا محتوى صفحات. لا عناوين نوافذ. لا عناوين مواقع. لا كاميرا ولا " +
    "ميكروفون.",
  collectsTitle: "ما يحسبه الوكيل",
  collectsText: "نعم أو لا لكل دقيقة: نشط أو خامل. فقط أثناء تسجيل " +
    "حضورك للعمل عن بُعد ودون إيقاف مؤقت. لا يجمع الوكيل التجريبي فئات " +
    "التطبيقات.",
  consentTitle: "قبولك",
  consentText: "أقبل أن يحسب وكيل العمل من المنزل دقائق نشاطي " +
    "وخمولي أثناء تسجيل حضوري للعمل عن بُعد، كما هو مبيّن أعلاه. يمكنني " +
    "إيقافه مؤقتًا في أي وقت وسحب هذا القبول في أي وقت. إصدار " +
    "الإشعار {version}.",
  consentNone: "لم تقرر بعد. لا يُحسب شيء حتى تقبل.",
  consentGranted: "قبلت في {date}.",
  consentDeclined: "رفضت في {date}. لا يُحسب شيء.",
  consentWithdrawn: "سحبت قبولك في {date}. لا يُحسب شيء.",
  agree: "أقبل الإشعار",
  decline: "أرفض",
  withdraw: "سحب القبول",
  withdrawArchive: "سحب القبول ونقل عيّناتي إلى الأرشيف",
  withdrawNote: "تخرج العيّنات المؤرشفة من الاستخدام وتُحفظ في الأرشيف؛ " +
    "لا يُحذف شيء.",
  demoLabel: "الوكيل التجريبي",
  demoNote: "هذا وكيل تجريبي في المتصفح. يرسل دقائق محاكاة بالطريقة " +
    "نفسها التي يرسل بها الوكيل الحقيقي، لترى الأدلة. يُثبَّت الوكيل " +
    "الحقيقي على الحاسوب.",
  start: "تشغيل الوكيل التجريبي",
  stop: "إيقاف الوكيل التجريبي",
  send: "إرسال الدفعة التالية",
  history: "ملء سجل محاكاة",
  historyNote: "يضيف أيام العمل الخمسة السابقة لليوم كأنك قبلت حينها. " +
    "الوكيل الحقيقي لا يرسل شيئًا من قبل قبولك.",
  needConsent: "اقبل أولًا لتشغيل الوكيل.",
  refused: "توقف الوكيل: {reason}",
  dayDone: "أُغلق سجل اليوم عند {time}.",
  stateRunning: "يعمل",
  statePaused: "متوقف مؤقتًا",
  stateOff: "متوقف",
  indicatorRunning: "الوكيل التجريبي يعمل: يحسب دقائق النشاط فقط",
  indicatorPaused: "الوكيل التجريبي متوقف مؤقتًا: لا يُحسب شيء",
  pause: "إيقاف مؤقت",
  resume: "استئناف",
  pauseTitle: "إيقاف الوكيل مؤقتًا",
  pauseReason: "السبب",
  pauseConfirm: "إيقاف الآن",
  reasonBreak: "استراحة",
  reasonPersonal: "وقت شخصي",
  reasonAppointment: "موعد",
  reasonOther: "سبب آخر",
  cancel: "إلغاء",
  cursor: "الساعة التجريبية {time}. الدفعات المرسلة اليوم: {count}.",
  retentionTitle: "مدة حفظ العيّنات",
  retentionText: "العيّنات الأقدم من {days} يومًا تخرج من الاستخدام " +
    "وتنتقل إلى الأرشيف. المدة الافتراضية في المنتج {default} يومًا؛ " +
    "وتحدد الشركة مدتها.",
  retentionLabel: "حفظ العيّنات لمدة (أيام)",
  retentionPreview: "بمدة {days} يومًا، الأيام المخزنة قبل {from} التي " +
    "تنتقل إلى الأرشيف: {count}. لا يُحذف شيء.",
  retentionNone: "بمدة {days} يومًا، لا ينتقل شيء مخزن.",
  retentionSave: "حفظ ونقل إلى الأرشيف",
  retentionBad: "أدخل عددًا صحيحًا من الأيام بين 1 و3650.",
  evidenceTitle: "الأدلة لكل يوم",
  evidenceEmpty: "لا عيّنات بعد. لا يُخزَّن شيء حتى يعمل الوكيل.",
  colDate: "اليوم",
  colActive: "نشط",
  colIdle: "خامل",
  colPaused: "متوقف مؤقتًا",
  colClock: "مقارنة بالحضور",
  colFlags: "للمراجعة",
  colSource: "مصدر البيانات",
  minutes: "{count} دقيقة",
  clockMatch: "يطابق {clocked} دقيقة مسجلة",
  clockDiffer: "{gap} دقيقة غير محسوبة من {clocked} دقيقة مسجلة",
  flagNone: "لا شيء",
  flagNoClockOut: "لم يُسجَّل الانصراف: توقف عند الحد",
  flagHoursDiffer: "الوقت المتتبع يختلف عن المسجل",
  flagMostlyIdle: "الخمول أكثر من النشاط",
  flagLongPause: "إيقاف مؤقت لأكثر من ساعة",
  flagsNote: "العلامات لمراجعة شخص. لا تغيّر الراتب أبدًا.",
  why: "كيف يُحسب هذا",
  explainTitle: "دقائق العمل من المنزل",
  explainSummary: "كل دقيقة أرسلها الوكيل نشطة أو خاملة؛ دقائق الإيقاف " +
    "المؤقت لا تُلتقط. يقارنها فحص الحضور بالوقت المسجل.",
  hourLine: "{hour}:00، {active} من {total} دقيقة نشطة",
  explainActive: "دقائق النشاط المرسلة",
  explainIdle: "دقائق الخمول المرسلة",
  explainPaused: "دقائق الإيقاف المؤقت (لا يُلتقط شيء)",
  explainClocked: "الدقائق المسجلة",
  explainGap: "دقائق غير محسوبة",
  explainFrom: "دفعات الوكيل التجريبي",
  explainFromClock: "سجل الحضور عن بُعد",
  explainRule: "يمكن أن يختلف الوقت المسجل والمتتبع حتى 15 دقيقة قبل " +
    "وضع علامة. إعداد في المنتج، وليس قانونًا.",
  explainNot: "لا يُحسب أي راتب من هذه الدقائق.",
  explainScope: "أدلة العمل من المنزل، تجريبي",
  colPerson: "الشخص",
  colDecision: "القرار",
  colDays: "الأيام المخزنة",
  decisionGranted: "قَبِل",
  decisionDeclined: "رفض",
  decisionWithdrawn: "سحب القبول",
  peopleEmpty: "لم يقرر أحد بعد. يقبل كل شخص في صفحة وكيل العمل من " +
    "المنزل الخاصة به.",
  personTitle: "{name}: المجاميع اليومية",
  personNote: "المجاميع فقط. التفاصيل ساعة بساعة خاصة بالشخص.",
  back: "من قَبِل",
  outside: "هذه الصفحة غير متاحة لدورك.",
};

declare module "../types" {
  interface ArCatalogParts { wfh: typeof wfh }
}
