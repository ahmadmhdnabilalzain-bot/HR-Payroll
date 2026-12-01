// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Lang } from "../../i18n/types";
import type { PerfId } from "./mirror";

export interface Pair { en: string; ar: string }

export const pick = (p: Pair, lang: Lang): string => p[lang];

/** The four extras, in the order the page lists them. `href` is the
 * feature's first page; the Open link goes there when it is on. */
export const FEATURE: Record<PerfId, { title: Pair; what: Pair;
  href: string }> = {
  pip: {
    title: { en: "Performance improvement plans",
      ar: "خطط تحسين الأداء" },
    what: { en: "A written plan for one employee: reason, goals with " +
      "measures and dates, review meetings, their written reply and a " +
      "sign-off chain. Visible to the person, their manager and HR.",
    ar: "خطة مكتوبة لموظف واحد: السبب " +
      "والأهداف مع المقاييس والتواريخ " +
      "واجتماعات المراجعة وردّ الموظف " +
        "الكتابي وسلسلة الاعتماد. تظهر " +
      "للموظف ومديره والموارد البشرية." },
    href: "#/perf-pip" },
  feedback: {
    title: { en: "Continuous feedback", ar: "التغذية الراجعة " +
      "المستمرة" },
    what: { en: "Praise and suggestions between colleagues outside review " +
      "cycles, private or shared with the manager. Concerns about misuse " +
      "go to HR.",
    ar: "تقدير واقتراحات بين الزملاء خارج " +
      "دورات التقييم، خاصة أو مشاركة " +
      "مع المدير. الشكاوى حول إساءة " +
        "الاستخدام تُرفع إلى الموارد البشرية." },
    href: "#/perf-feedback" },
  competency: {
    title: { en: "Competency framework", ar: "إطار الكفاءات" },
    what: { en: "Competencies with levels and behaviours, mapped to job " +
      "families and grades, with self and manager assessment and gap " +
      "views for each person and team.",
    ar: "كفاءات بمستويات وسلوكيات مرتبطة " +
      "بالعائلات الوظيفية والدرجات، " +
      "مع تقييم ذاتي وتقييم من المدير وعرض " +
        "للفجوات لكل موظف وفريق." },
    href: "#/perf-competency" },
  values: {
    title: { en: "Core values", ar: "القيم الأساسية" },
    what: { en: "The company's values with their behaviours. Recognition, " +
      "feedback and appraisal sections can refer to them, with a values " +
      "report.",
    ar: "قيم الشركة مع سلوكياتها. يمكن " +
      "للتقدير والتغذية الراجعة وأقسام " +
      "التقييم الإشارة إليها، مع تقرير " +
        "للقيم." },
    href: "#/perf-values" },
};

export const W = {
  title: { en: "Performance extras", ar: "إضافات الأداء" },
  lede: { en: "Four optional features. Each is off until HR or the " +
    "General manager switches it on. Switching one off hides its pages " +
    "and keeps everything entered.",
  ar: "أربع ميزات اختيارية. كل ميزة متوقفة " +
    "حتى تشغّلها الموارد البشرية " +
    "أو المدير العام. إيقافها يخفي صفحاتها " +
      "ويُبقي ما أُدخل." },
  on: { en: "On", ar: "مفعّلة" },
  off: { en: "Off", ar: "متوقفة" },
  turnOn: { en: "Switch on", ar: "تشغيل" },
  turnOff: { en: "Switch off", ar: "إيقاف" },
  open: { en: "Open", ar: "فتح" },
  readOnly: { en: "Only HR and the General manager can change these.",
    ar: "الموارد البشرية والمدير العام فقط " +
      "يمكنهم التغيير." },
  log: { en: "Changes", ar: "التغييرات" },
  none: { en: "No changes yet.", ar: "لا توجد تغييرات بعد." },
  undo: { en: "Undo", ar: "تراجع" },
  undone: { en: "taken back", ar: "تم التراجع عنه" },
  switchedOn: { en: "switched on", ar: "تم تشغيلها" },
  switchedOff: { en: "switched off", ar: "تم إيقافها" },
  notOn: { en: "Not on for your company", ar: "غير مفعّلة " +
    "لشركتك" },
};
