// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Lang } from "../i18n/types";

export interface Pair { en: string; ar: string }

/** Every new word of the video links, in English and Arabic, with the
 * same placeholders in both (checked by the unit tests). */
export const V = {
  head: { en: "Video meeting link", ar: "رابط اجتماع الفيديو" },
  create: { en: "Create link with Demo meeting connector",
    ar: "إنشاء رابط بموصل الاجتماعات التجريبي" },
  madeBy: { en: "Made by the Demo meeting connector. Nothing is joined " +
    "and no camera or microphone is used.",
  ar: "من موصل الاجتماعات التجريبي. لا يُنضم إلى أي اجتماع ولا تُستخدم " +
    "الكاميرا أو الميكروفون." },
  linkMade: { en: "Link made with the Demo meeting connector.",
    ar: "أُنشئ الرابط بموصل الاجتماعات التجريبي." },
  inviteLink: { en: "Video meeting link:", ar: "رابط اجتماع الفيديو:" },
  remHead: { en: "Reminders", ar: "التذكيرات" },
  remNote: { en: "Two reminders for this interview, 24 hours and 15 " +
    "minutes before it starts. They are recorded in the demo only; " +
    "nothing is sent.",
  ar: "تذكيران لهذه المقابلة، قبل 24 ساعة و15 دقيقة من موعدها. تُسجَّل " +
    "في العرض التجريبي فقط؛ لا يُرسل شيء." },
  schedule: { en: "Schedule reminders", ar: "جدولة التذكيرات" },
  unschedule: { en: "Take back the schedule",
    ar: "التراجع عن الجدولة" },
  sent: { en: "Record as sent in the demo",
    ar: "تسجيل كمُرسَل في العرض التجريبي" },
  day: { en: "24 hours before", ar: "قبل 24 ساعة" },
  quarter: { en: "15 minutes before", ar: "قبل 15 دقيقة" },
  line: { en: "{when}: {date} at {time}, {state}",
    ar: "{when}: {date} في {time}، {state}" },
  stScheduled: { en: "scheduled", ar: "مجدول" },
  stDue: { en: "due now", ar: "مستحق الآن" },
  stSent: { en: "recorded as sent", ar: "مسجّل كمُرسَل" },
  scheduled: { en: "Reminders scheduled.", ar: "جُدولت التذكيرات." },
  unscheduled: { en: "Schedule taken back.", ar: "أُلغيت الجدولة." },
  sentDone: { en: "Reminder recorded as sent in the demo.",
    ar: "سُجّل التذكير كمُرسل في العرض التجريبي." },
} as const satisfies Record<string, Pair>;

export type VKey = keyof typeof V;

/** The words in one language, with each {name} filled in. */
export function say(k: VKey, lang: Lang,
  vars: Record<string, string> = {}): string {
  return Object.entries(vars).reduce((text, [name, value]) =>
    text.split(`{${name}}`).join(value), V[k][lang]);
}
