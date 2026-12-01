// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Lang } from "../i18n/types";
import type { FeatureId } from "./mirror";

export interface Pair { en: string; ar: string }

export const pick = (p: Pair, lang: Lang): string => p[lang];

/** Fill the {by} and {date} holes of a line. */
export const fill = (text: string, v: Record<string, string>): string =>
  text.replace(/\{(\w+)\}/g, (m, k: string) => v[k] ?? m);

/** The six features, in the order the page lists them. */
export const FEATURE: Record<FeatureId, { title: Pair; what: Pair }> = {
  projects: {
    title: { en: "Project management", ar: "إدارة المشاريع" },
    what: { en: "Projects with phases and tasks, people planned on them, " +
      "a week grid and a status page. Records hours; posts and pays " +
      "nothing.",
    ar: "مشاريع بمراحل ومهام وأشخاص مخططين عليها وشبكة أسبوعية وصفحة " +
      "حالة. تسجّل الساعات ولا ترحّل قيوداً ولا تدفع شيئاً." },
  },
  forecast: {
    title: { en: "Revenue forecast", ar: "توقعات الإيرادات" },
    what: { en: "A read-only forecast by month from the sales pipeline " +
      "and project hours: best, expected and worst.",
    ar: "توقع للقراءة فقط حسب الشهر من خط المبيعات وساعات المشاريع: " +
      "الأفضل والمتوقع والأسوأ." },
  },
  preboarding: {
    title: { en: "Pre-boarding", ar: "ما قبل الالتحاق" },
    what: { en: "Joiners upload papers and fill in details before day one.",
      ar: "ينشر المنضمون الأوراق ويملؤون البيانات قبل اليوم الأول." },
  },
  candidate: {
    title: { en: "Candidate portal", ar: "بوابة المرشح" },
    what: { en: "Candidates see their status, interview times and offers " +
      "through a private link.",
    ar: "يرى المرشحون حالتهم ومواعيد المقابلات والعروض عبر رابط خاص." },
  },
  benefits: {
    title: { en: "Benefits and perks", ar: "المزايا والمنافع" },
    what: { en: "A catalogue of benefits, who is eligible, and a company " +
      "report.",
    ar: "كتالوج المزايا والمؤهلين لها وتقرير الشركة." },
  },
  "demo-connectors": {
    title: { en: "Demo connectors", ar: "الموصّلات التجريبية" },
    what: { en: "Two labelled demo connectors with fictional data: a sales " +
      "system and an issue tracker, each with a run log. Nothing leaves " +
      "the app.",
    ar: "موصّلان تجريبيان موسومان ببيانات وهمية: نظام مبيعات ومتتبّع " +
      "مسائل، ولكل منهما سجل تشغيل. لا يخرج شيء من التطبيق." },
  },
};

export const W = {
  title: { en: "Feature switches", ar: "مفاتيح الميزات" },
  keywords: { en: "feature switch on off projects forecast demo " +
    "connectors pre-boarding candidate portal benefits perks setup",
  ar: "مفاتيح الميزات تشغيل إيقاف المشاريع التوقعات الموصّلات" },
  lede: { en: "Each feature is off until HR or the General manager " +
    "switches it on. Switching one off hides its pages and keeps " +
    "everything entered.",
  ar: "كل ميزة متوقفة حتى تشغّلها الموارد البشرية أو المدير العام. " +
    "إيقاف الميزة يخفي صفحاتها ويُبقي ما أُدخل." },
  on: { en: "On", ar: "مفعّلة" },
  off: { en: "Off", ar: "متوقفة" },
  readOnly: { en: "Only HR and the General manager can change these.",
    ar: "الموارد البشرية والمدير العام فقط يمكنهم التغيير." },
  lastBy: { en: "Last change: {by}, {date}.",
    ar: "آخر تغيير: {by}، {date}." },
  never: { en: "Not changed yet.", ar: "لم تتغير بعد." },
  undo: { en: "Undo last change", ar: "التراجع عن آخر تغيير" },
} as const satisfies Record<string, Pair>;
