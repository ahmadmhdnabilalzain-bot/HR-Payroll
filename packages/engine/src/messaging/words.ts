import type { MessageKind } from "./types";

/**
 * What a message says, per kind, in each language, and the parameters a
 * kind may take. A parameter is a name, a month or a date: never an
 * amount. `{link}` and `{rule}` are filled by the channel itself.
 */
interface Pair { en: string; ar: string }

export const MESSAGE_BODY: Readonly<Record<MessageKind, Pair>> = {
  "payslip-ready": {
    en: "Hello {name}. Your payslip for {month} is ready. File: {link}. " +
      "It is locked with a password you can work out yourself: {rule}",
    ar: "مرحبًا {name}. كشف راتبك لشهر {month} جاهز. الملف: {link}. " +
      "الملف مقفل بكلمة مرور يمكنك استنتاجها بنفسك: {rule}" },
  "pay-paid": {
    en: "Hello {name}. Salaries for {month} were sent for payment. Your " +
      "payslip is in the app.",
    ar: "مرحبًا {name}. أُرسلت رواتب شهر {month} للدفع. كشف راتبك في " +
      "التطبيق." },
  "leave-booked": {
    en: "Hello {name}. Your leave from {from} to {to} was booked.",
    ar: "مرحبًا {name}. تم تسجيل إجازتك من {from} إلى {to}." },
  "leave-declined": {
    en: "Hello {name}. Your leave from {from} to {to} was declined.",
    ar: "مرحبًا {name}. تم رفض إجازتك من {from} إلى {to}." },
  "decision-request": {
    en: "Leave: {name} asks for leave from {from} to {to}. Reply YES to " +
      "book or NO to decline.",
    ar: "إجازة: {name} يطلب إجازة من {from} إلى {to}. أجب بنعم للتسجيل " +
      "أو بلا للرفض." },
  "test-notice": {
    en: "Hello {name}. This is a test notice from the demo. Nothing " +
      "was sent to anyone.",
    ar: "مرحبًا {name}. هذا إشعار تجريبي من العرض. لم يُرسل شيء إلى أحد." },
};

/** The parameters each kind takes, all required, none an amount. */
export const MESSAGE_PARAMS: Readonly<Record<MessageKind,
  readonly string[]>> = {
  "payslip-ready": ["name", "month"],
  "pay-paid": ["name", "month"],
  "leave-booked": ["name", "from", "to"],
  "leave-declined": ["name", "from", "to"],
  "decision-request": ["name", "from", "to"],
  "test-notice": ["name"],
};

/** The password rule, said so the person can work it out. No value. */
export const PASSWORD_RULE_WORDS: Readonly<Record<"birth-day-month-last4",
  Pair>> = {
  "birth-day-month-last4": {
    en: "the day and month of your birth as four digits, then the last " +
      "four digits of this phone number.",
    ar: "يوم ميلادك وشهره بأربعة أرقام، ثم آخر أربعة أرقام من رقم هذا " +
      "الهاتف." },
};

export const fillBody = (t: string, v: Readonly<Record<string, string>>)
  : string => t.replace(/\{(\w+)\}/g, (all, k: string) => v[k] ?? all);
