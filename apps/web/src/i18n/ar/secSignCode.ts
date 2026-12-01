// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { secSignCode as en } from "../en/secSignCode";
import type { ArOf } from "../types";

export const secSignCode: ArOf<typeof en> = {
  stepTitle: "أدخل الرمز الذي نرسله إلى هاتفك",
  stepLede: "يُرسل رمز من ستة أرقام برسالة نصية إلى رقم الهاتف " +
    "المحمول المسجل في حسابك. صلاحيته خمس دقائق.",
  send: "إرسال الرمز",
  sending: "جارٍ إرسال الرمز",
  sentTo: "أُرسل الرمز إلى {to}",
  digit: "الرقم {n} من ستة",
  check: "تحقّق من الرمز",
  resendIn: "إرسال رمز جديد خلال {s} ث",
  resend: "إرسال رمز جديد",
  wrong: "الرمز غير صحيح. تبقّى {tries} من المحاولات.",
  expired: "انتهت صلاحية هذا الرمز. أرسل رمزا جديدا.",
  locked: "محاولات كثيرة. أرسل رمزا جديدا للبدء من جديد.",
  resendSoon: "انتظر لحظة قبل إرسال رمز آخر.",
  sendFailed: "تعذّر إرسال الرمز. حاول مرة أخرى.",
  demoHead: "موصل الرسائل النصية التجريبي",
  demoNote: "للعرض فقط. لا تُرسل أي رسالة نصية. هذا هو الرمز الذي " +
    "كان العرض سيرسله.",
  demoCode: "الرمز إلى {to}: {code}",
  back: "العودة إلى القائمة",
  setupTitle: "تسجيل الدخول برمز يُرسل إلى الهاتف",
  setupLede: "يضيف خطوة رمز لمرة واحدة بعد اختيار الشخص عند تسجيل " +
    "الدخول. متوقفة افتراضيا.",
  setupOn: "مفعّل",
  setupOff: "متوقف",
  setupHead: "رمز الهاتف المحمول",
  featureStatus: "حالة رمز الهاتف عند تسجيل الدخول: {state}.",
  featureHelp: "يُشغَّل أو يُوقف من الإعداد، في مفاتيح الميزات. " +
    "الموارد البشرية والمدير العام فقط يغيّرون ذلك هناك.",
  featureLink: "الانتقال إلى مفاتيح الميزات",
};

declare module "../types" {
  interface ArCatalogParts { secSignCode: typeof secSignCode }
}
