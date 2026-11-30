import { useLocale } from "../i18n/LocaleProvider";
import type { Lang } from "../i18n/types";

/**
 * Every word of the second-step screens, English and Arabic, in the
 * module and not in the shared catalogue. Decisions are sign off,
 * book and decline. Nothing here claims a real second factor: the
 * demo code is a labelled test code.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
export const WORDS = {
  title: ["Second step", "الخطوة الثانية"],
  lede: ["Before a sensitive action, the person enters a code again. " +
    "Here HR and the General manager choose which actions ask for it.",
  "قبل أي إجراء حساس يُدخل الشخص رمزاً مرة أخرى. هنا يختار قسم الموارد " +
    "البشرية والمدير العام الإجراءات التي تطلبه."],
  testNote: ["In this demo the code is a labelled test code shown on " +
    "screen. It is not an authenticator and not a real second factor. " +
    "The server makes its own check on the routes listed below.",
  "في هذا العرض الرمز رمز اختبار معنون يظهر على الشاشة. وهو ليس تطبيق " +
    "مصادقة وليس عاملاً ثانياً حقيقياً. يجري الخادم فحصه الخاص على " +
    "المسارات المذكورة أدناه."],
  readOnly: ["You can read this; HR and the General manager change it.",
    "يمكنك قراءة هذه الصفحة؛ يغيّرها قسم الموارد البشرية والمدير العام."],
  switchLabel: ["Ask for a second step", "اطلب خطوة ثانية"],
  on: ["On", "مفعّل"], off: ["Off", "متوقف"],
  offNote: ["Off: no screen asks for the step.",
    "متوقف: لا تطلب أي شاشة الخطوة."],
  onNote: ["On: the chosen actions ask for the code.",
    "مفعّل: الإجراءات المختارة تطلب الرمز."],
  actionsTitle: ["Actions that ask for it", "الإجراءات التي تطلبه"],
  "a.pay-run-sign-off": ["Pay run sign-off", "التوقيع على مسيّر الرواتب"],
  "a.bank-detail-change": ["Bank detail change", "تغيير بيانات الحساب البنكي"],
  "a.salary-change": ["Salary change", "تغيير الراتب"],
  "a.payment-send": ["Sending a payment or a pay file",
    "إرسال دفعة أو ملف الرواتب"],
  "a.month-end": ["Month-end sign-off and booking",
    "توقيع وترحيل إقفال الشهر"],
  "a.access-change": ["Changing the sign-off chain",
    "تغيير سلسلة التوقيع"],
  serverAlways: ["The server always asks for a recent code here. No " +
    "demo screen uses the step yet.",
  "يطلب الخادم دائماً رمزاً حديثاً هنا. لا توجد شاشة عرض تستخدم الخطوة بعد."],
  routes: ["Server routes: {routes}", "مسارات الخادم: {routes}"],
  windowLabel: ["Minutes a passed code stays fresh",
    "دقائق بقاء الرمز صالحاً بعد اجتيازه"],
  attemptsLabel: ["Wrong codes before a lock", "رموز خاطئة قبل القفل"],
  lockLabel: ["Minutes a lock lasts", "دقائق مدة القفل"],
  range: ["From {min} to {max}", "من {min} إلى {max}"],
  save: ["Save", "حفظ"],
  saveLimit: ["Save this limit", "حفظ هذا الحد"],
  saved: ["Saved.", "تم الحفظ."],
  badNumber: ["Type a whole number from {min} to {max}.",
    "اكتب عدداً صحيحاً من {min} إلى {max}."],
  numsTitle: ["Window and limits", "النافذة والحدود"],
  explain: ["Explain", "اشرح"],
  explainWindow: ["Why this number", "لماذا هذا الرقم"],
  exWindow: ["After a code passes, the next sensitive action within " +
    "this many minutes does not ask again. The minutes are counted on " +
    "the demo clock, not the real one. The server uses its own window " +
    "(MFA_RECENT_MINUTES, 15 by default).",
  "بعد اجتياز الرمز لا يُطلب مرة أخرى في الإجراء الحساس التالي خلال هذا " +
    "العدد من الدقائق. تُحسب الدقائق بساعة العرض لا بالساعة الحقيقية. " +
    "للخادم نافذته الخاصة (MFA_RECENT_MINUTES، وقيمتها 15 افتراضياً)."],
  exAttempts: ["After this many wrong codes in a row the person is " +
    "locked out of the step. A right code resets the count.",
  "بعد هذا العدد من الرموز الخاطئة المتتالية يُقفل الشخص عن الخطوة. " +
    "والرمز الصحيح يعيد العدّ."],
  exLock: ["The lock ends this many demo-clock minutes after the last " +
    "wrong code that caused it.",
  "ينتهي القفل بعد هذا العدد من دقائق ساعة العرض من آخر رمز خاطئ سبّبه."],
  clockTitle: ["Demo clock", "ساعة العرض"],
  clockNow: ["The demo clock reads {time}.", "تشير ساعة العرض إلى {time}."],
  clockMove: ["Move on {n} minutes", "قدّم {n} دقائق"],
  clockMoved: ["The demo clock moved on.", "تقدّمت ساعة العرض."],
  logTitle: ["Challenge log", "سجل التحقق"],
  logEmpty: ["No code has been asked for yet.",
    "لم يُطلب أي رمز بعد."],
  logRow: ["{who}, {role}: {outcome} for {action} at {time}",
    "{who}، {role}: {outcome} لـ {action} عند {time}"],
  "o.passed": ["Code passed", "اجتاز الرمز"],
  "o.failed": ["Wrong code", "رمز خاطئ"],
  "o.locked": ["Locked", "قُفل"],
  changesTitle: ["Changes", "التغييرات"],
  changesEmpty: ["Nothing has been changed yet.",
    "لم يُغيَّر شيء بعد."],
  changeRow: ["{who}, {role}, {time}: {what}",
    "{who}، {role}، {time}: {what}"],
  cfgOn: ["Second step turned on", "تم تفعيل الخطوة الثانية"],
  cfgOff: ["Second step turned off", "تم إيقاف الخطوة الثانية"],
  cfgAction: ["{action} {state}", "{action} {state}"],
  stateAsks: ["now asks for the step", "أصبح يطلب الخطوة"],
  stateNoAsk: ["no longer asks for the step", "لم يعد يطلب الخطوة"],
  cfgNumber: ["{label} set to {n}", "تم ضبط {label} على {n}"],
  dlgTitle: ["Enter the code again", "أدخل الرمز مرة أخرى"],
  dlgWhy: ["This action asks for a second step: {action}.",
    "يطلب هذا الإجراء خطوة ثانية: {action}."],
  dlgCodeLabel: ["Code", "الرمز"],
  dlgTestLabel: ["Demo test code", "رمز الاختبار التجريبي"],
  dlgTestNote: ["Shown here because this is a demo. It is a test code, " +
    "not an authenticator and not a real second factor.",
  "يظهر هنا لأن هذا عرض تجريبي. هو رمز اختبار وليس تطبيق مصادقة وليس " +
    "عاملاً ثانياً حقيقياً."],
  dlgConfirm: ["Check the code", "تحقق من الرمز"],
  dlgCancel: ["Cancel", "إلغاء"],
  dlgUse: ["Use the test code", "استخدم رمز الاختبار"],
  dlgBad: ["Type the six digits.", "اكتب الأرقام الستة."],
  dlgWrong: ["That code is wrong. {n} tries left.",
    "هذا الرمز خاطئ. تبقّت {n} محاولات."],
  dlgLocked: ["Too many wrong codes. This step is locked until the demo " +
    "clock reads {time}.",
  "رموز خاطئة كثيرة. هذه الخطوة مقفلة حتى تشير ساعة العرض إلى {time}."],
  dlgLockedNow: ["This step is locked until the demo clock reads {time}.",
    "هذه الخطوة مقفلة حتى تشير ساعة العرض إلى {time}."],
  dlgOpen: ["Open the second step page", "افتح صفحة الخطوة الثانية"],
  dlgPassed: ["Code passed. Continuing.", "اجتاز الرمز. نتابع."],
} as const satisfies Record<string, readonly [string, string]>;

export type WordKey = keyof typeof WORDS;
export type Vars = Record<string, string | number>;

export function say(lang: Lang, key: WordKey, vars: Vars = {}): string {
  const text = WORDS[key][lang === "ar" ? 1 : 0] as string;
  return text.replace(/\{(\w+)\}/g, (all, n: string) =>
    vars[n] === undefined ? all : String(vars[n]));
}

export type Say = (key: WordKey, vars?: Vars) => string;

export function useWords(): Say {
  const { lang } = useLocale();
  return (key, vars) => say(lang, key, vars);
}
