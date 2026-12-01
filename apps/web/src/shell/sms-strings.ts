/**
 * Strings for the mobile-code sign-in step and its Setup switch. Kept
 * out of the shared i18n files: the same keys in English and Arabic.
 */
export const SMS_STRINGS = {
  en: {
    "sms.stepTitle": "Enter the code we send to your phone",
    "sms.stepLede":
      "A six-digit code is texted to the mobile number on your account. It " +
      "lasts five minutes.",
    "sms.send": "Send code",
    "sms.sending": "Sending the code",
    "sms.sentTo": "Code sent to {to}",
    "sms.digit": "Digit {n} of six",
    "sms.check": "Check code",
    "sms.resendIn": "Send a new code in {s} s",
    "sms.resend": "Send a new code",
    "sms.wrong": "That code is not right. {left} tries left.",
    "sms.expired": "This code has expired. Send a new one.",
    "sms.locked": "Too many tries. Send a new code to start again.",
    "sms.resendSoon": "Wait a moment before sending another code.",
    "sms.sendFailed": "The code could not be sent. Try again.",
    "sms.demoHead": "Demo SMS connector",
    "sms.demoNote":
      "Demo only. No text message is sent. This is the code the demo would " +
      "have texted.",
    "sms.demoCode": "Code for {to}: {code}",
    "sms.back": "Back to the list",
    "sms.setupTitle": "Sign-in with a mobile code",
    "sms.setupLede":
      "Adds a one-time code step after the person is chosen at sign-in. Off " +
      "by default.",
    "sms.setupSwitch": "Ask for a mobile code at sign-in",
    "sms.setupOn": "On",
    "sms.setupOff": "Off",
    "sms.setupNote":
      "Uses the demo SMS connector. No real text messages are sent.",
    "sms.setupReadOnly": "Only HR and the General manager can change this.",
    "sms.setupHead": "Mobile code",
  },
  ar: {
    "sms.stepTitle": "أدخل الرمز الذي نرسله إلى هاتفك",
    "sms.stepLede":
      "يُرسل رمز من ستة أرقام برسالة نصية إلى رقم الهاتف المحمول المسجل في " +
      "حسابك. صلاحيته خمس دقائق.",
    "sms.send": "إرسال الرمز",
    "sms.sending": "جارٍ إرسال الرمز",
    "sms.sentTo": "أُرسل الرمز إلى {to}",
    "sms.digit": "الرقم {n} من ستة",
    "sms.check": "تحقّق من الرمز",
    "sms.resendIn": "إرسال رمز جديد خلال {s} ث",
    "sms.resend": "إرسال رمز جديد",
    "sms.wrong": "الرمز غير صحيح. تبقّى {left} من المحاولات.",
    "sms.expired": "انتهت صلاحية هذا الرمز. أرسل رمزا جديدا.",
    "sms.locked": "محاولات كثيرة. أرسل رمزا جديدا للبدء من جديد.",
    "sms.resendSoon": "انتظر لحظة قبل إرسال رمز آخر.",
    "sms.sendFailed": "تعذّر إرسال الرمز. حاول مرة أخرى.",
    "sms.demoHead": "موصل الرسائل النصية التجريبي",
    "sms.demoNote":
      "للعرض فقط. لا تُرسل أي رسالة نصية. هذا هو الرمز الذي كان العرض سيرسله.",
    "sms.demoCode": "الرمز إلى {to}: {code}",
    "sms.back": "العودة إلى القائمة",
    "sms.setupTitle": "تسجيل الدخول برمز يُرسل إلى الهاتف",
    "sms.setupLede":
      "يضيف خطوة رمز لمرة واحدة بعد اختيار الشخص عند تسجيل الدخول. متوقفة " +
      "افتراضيا.",
    "sms.setupSwitch": "اطلب رمز الهاتف المحمول عند تسجيل الدخول",
    "sms.setupOn": "مفعّل",
    "sms.setupOff": "متوقف",
    "sms.setupNote":
      "يستخدم موصل الرسائل النصية التجريبي. لا تُرسل رسائل نصية حقيقية.",
    "sms.setupReadOnly":
      "الموارد البشرية والمدير العام وحدهما يملكان تغيير هذا.",
    "sms.setupHead": "رمز الهاتف المحمول",
  },
} as const;

export type SmsKey = keyof typeof SMS_STRINGS.en;

/** The text for `key` in `lang`, with `{name}` slots filled. */
export function smsText(lang: "en" | "ar", key: SmsKey,
  vars: Record<string, string | number> = {}): string {
  return SMS_STRINGS[lang][key].replace(/\{(\w+)\}/g,
    (whole, name: string) => String(vars[name] ?? whole));
}
