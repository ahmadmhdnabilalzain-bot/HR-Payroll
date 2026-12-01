// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Lang } from "../../i18n/types";

export interface Pair { en: string; ar: string }

export const pick = (p: Pair, lang: Lang): string => p[lang];

export const W = {
  title: { en: "Time switches", ar: "مفاتيح الوقت" },
  lede: { en: "Four optional time features. Each is off until HR or the " +
    "General manager switches it on. Switching one off hides its pages " +
    "and deletes nothing already recorded.",
  ar: "أربع ميزات وقت اختيارية. كل ميزة متوقفة حتى تشغّلها الموارد " +
    "البشرية أو المدير العام. إيقاف ميزة يخفي صفحاتها ولا يحذف شيئاً " +
    "سبق تسجيله." },
  on: { en: "On", ar: "مفعّلة" },
  off: { en: "Off", ar: "متوقفة" },
  turnOn: { en: "Switch on", ar: "تشغيل" },
  turnOff: { en: "Switch off", ar: "إيقاف" },
  readOnly: { en: "Only HR and the General manager can change these.",
    ar: "الموارد البشرية والمدير العام فقط يمكنهم التغيير." },
  boardNeeds: { en: "Switch on attendance streaks first.",
    ar: "شغّل سلاسل الحضور أولاً." },
  readers: {
    title: { en: "Live reader sync", ar: "مزامنة القارئ المباشرة" },
    what: { en: "Pulls punches from the reader into the attendance " +
      "register as the reader sends them.",
    ar: "تسحب البصمات من القارئ إلى سجل الحضور حين يرسلها القارئ." },
  },
  location: {
    title: { en: "Location trail", ar: "مسار الموقع" },
    what: { en: "Records work locations during the shift, only for people " +
      "who have given their consent.",
    ar: "يسجل مواقع العمل أثناء الوردية، فقط للأشخاص الذين أعطوا " +
      "موافقتهم." },
  },
  streaks: {
    title: { en: "Attendance streaks", ar: "سلاسل الحضور" },
    what: { en: "Shows each person their on-time streak and badges on " +
      "their attendance page.",
    ar: "يعرض لكل شخص سلسلة الحضور في الوقت وشاراته في صفحة حضوره." },
  },
  board: {
    title: { en: "Team board", ar: "لوحة الفريق" },
    what: { en: "Adds the team leaderboard. It needs attendance streaks on.",
    ar: "يضيف لوحة ترتيب الفريق. وتحتاج إلى تشغيل سلاسل الحضور." },
  },
  mileage: {
    title: { en: "Mileage claims", ar: "مطالبات المسافات" },
    what: { en: "Works out claim amounts from distance at the rate per " +
      "kilometre.",
    ar: "يحسب مبالغ المطالبات من المسافة بحسب السعر لكل كيلومتر." },
  },
} as const satisfies Record<string, Pair | Record<string, Pair>>;
