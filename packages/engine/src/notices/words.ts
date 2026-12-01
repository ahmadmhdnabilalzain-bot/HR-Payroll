// NEEDS NATIVE REVIEW: the Arabic texts below are authored by Claude.
import type { NcKind } from "./types";

/**
 * What a message says, per kind, in each language, and the parameters a
 * kind may take. A parameter is a name, a month, a date or a leave
 * advance's own id: never an amount. `{link}` is filled by the connector.
 */
interface Pair { en: string; ar: string }

export const NC_BODY: Readonly<Record<NcKind, Pair>> = {
  "payslip-ready": {
    en: "Hello {name}. Your payslip for {month} is ready. Open it in the " +
      "app after you sign in: {link}",
    ar: "مرحبًا {name}. كشف راتبك لشهر {month} جاهز. افتحه في التطبيق بعد " +
      "تسجيل الدخول: {link}" },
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
    en: "Leave: {name} asks for leave from {from} to {to}. Decide it in " +
      "the app.",
    ar: "إجازة: {name} يطلب إجازة من {from} إلى {to}. قرّر في التطبيق." },
  "leave-reminder": {
    en: "Hello {name}. Reminder: your leave runs from {from} to {to}.",
    ar: "مرحبًا {name}. تذكير: إجازتك من {from} إلى {to}." },
  "signoff-request": {
    en: "Leave advance {ref} is waiting for your sign-off. Reply 1 to " +
      "sign off or 2 to decline.",
    ar: "طلب الراتب المقدم للإجازة {ref} بانتظار توقيعك. أجب 1 للتوقيع " +
      "أو 2 للرفض." },
  "signoff-reminder": {
    en: "Reminder: leave advance {ref} is still waiting for your sign-off. " +
      "Reply 1 to sign off or 2 to decline.",
    ar: "تذكير: طلب الراتب المقدم للإجازة {ref} ما زال بانتظار توقيعك. " +
      "أجب 1 للتوقيع أو 2 للرفض." },
  "test-notice": {
    en: "Hello {name}. This is a test notice from the demo. Nothing was " +
      "sent to anyone.",
    ar: "مرحبًا {name}. هذا إشعار تجريبي من العرض. لم يُرسل شيء إلى أحد." },
};

/** The parameters each kind takes, all required, none an amount. */
export const NC_PARAMS: Readonly<Record<NcKind, readonly string[]>> = {
  "payslip-ready": ["name", "month"],
  "pay-paid": ["name", "month"],
  "leave-booked": ["name", "from", "to"],
  "leave-declined": ["name", "from", "to"],
  "decision-request": ["name", "from", "to"],
  "leave-reminder": ["name", "from", "to"],
  "signoff-request": ["name", "ref"],
  "signoff-reminder": ["name", "ref"],
  "test-notice": ["name"],
};

/** The app link text of a payslip: a route that needs sign-in first. */
export const linkFor = (ref: string): string => `app:/payslip/${ref}`;

export const fillText = (t: string, v: Readonly<Record<string, string>>)
  : string => t.replace(/\{(\w+)\}/g, (all, k: string) => v[k] ?? all);
