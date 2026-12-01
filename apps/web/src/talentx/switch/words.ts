// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Lang } from "../../i18n/types";
import type { TalentId } from "./mirror";

export interface Pair { en: string; ar: string }

export const pick = (p: Pair, lang: Lang): string => p[lang];

/** The four extras, in the order the page lists them. */
export const FEATURE: Record<TalentId, { title: Pair; what: Pair;
  href: string }> = {
  assess: {
    title: { en: "Interviews and assessments",
      ar: "المقابلات والتقييمات" },
    what: { en: "Meeting links per interview slot, scorecards and skill " +
      "question sets with an automatic score, shown on the candidate.",
    ar: "روابط الاجتماعات لكل موعد مقابلة وبطاقات التقييم ومجموعات " +
      "أسئلة المهارات بدرجة تلقائية تظهر على المرشح." },
    href: "#/talent-assess" },
  verify: {
    title: { en: "Background checks", ar: "التحقق من الخلفية" },
    what: { en: "A case record per candidate with a document checklist " +
      "and a labelled demo provider.",
    ar: "ملف حالة لكل مرشح مع قائمة مستندات ومزوّد تجريبي معرَّف." },
    href: "#/talent-verify" },
  succession: {
    title: { en: "Succession and talent pools",
      ar: "التعاقب ومجموعات المواهب" },
    what: { en: "Critical roles, successors with readiness, bench " +
      "strength and reports. HR and the General manager only.",
    ar: "الأدوار الحرجة والخلفاء ودرجة الجاهزية وقوة البدلاء والتقارير. " +
      "للموارد البشرية والمدير العام فقط." },
    href: "#/talent-succession" },
  devplan: {
    title: { en: "Development plans", ar: "خطط التطوير" },
    what: { en: "A plan per person with goals, skills to grow, dated " +
      "actions, check-ins and a sign-off by the manager and the employee.",
    ar: "خطة لكل موظف تتضمن الأهداف والمهارات والإجراءات المؤرخة " +
      "ومتابعات التقدم وتوقيع المدير والموظف." },
    href: "#/talent-devplan" },
  succext: {
    title: { en: "Succession and pool extras",
      ar: "إضافات التعاقب ومجموعات المواهب" },
    what: { en: "Impact of loss, development actions with due dates, " +
      "readiness bands, bench by department, nine-box placement, pool " +
      "review dates and requisition matches. Needs succession on. HR " +
      "and the General manager only.",
    ar: "أثر الفقد، وإجراءات التطوير بمواعيد الإنجاز، وفئات الجاهزية، " +
      "وقوة البدلاء حسب الإدارة، وموضع شبكة الأداء والإمكانات، ومواعيد " +
      "مراجعة المجموعات، ومطابقة الشواغر. تحتاج تفعيل التعاقب. " +
      "للموارد البشرية والمدير العام فقط." },
    href: "#/talent-succession/map" },
  payprop: {
    title: { en: "Performance pay proposals",
      ar: "مقترحات الأجر المرتبط بالأداء" },
    what: { en: "Proposed revisions from appraisal ratings, a budget " +
      "pool and a sign-off chain. Never changes pay by itself.",
    ar: "مقترحات تعديل من تقييمات الأداء مع ميزانية وسلسلة اعتماد. لا " +
      "يغيّر الراتب بنفسه." },
    href: "#/talent-payprop" },
};

export const W = {
  title: { en: "Talent extras", ar: "إضافات المواهب" },
  lede: { en: "Four optional features. Each is off until HR or the " +
    "General manager switches it on. Switching one off hides its pages " +
    "and keeps everything entered.",
  ar: "أربع ميزات اختيارية. كل ميزة متوقفة حتى تشغّلها الموارد البشرية " +
    "أو المدير العام. إيقافها يخفي صفحاتها ويُبقي ما أُدخل." },
  on: { en: "On", ar: "مفعّلة" },
  off: { en: "Off", ar: "متوقفة" },
  turnOn: { en: "Switch on", ar: "تشغيل" },
  turnOff: { en: "Switch off", ar: "إيقاف" },
  open: { en: "Open", ar: "فتح" },
  readOnly: { en: "Only HR and the General manager can change these.",
    ar: "الموارد البشرية والمدير العام فقط يمكنهم التغيير." },
  log: { en: "Changes", ar: "التغييرات" },
  none: { en: "No changes yet.", ar: "لا توجد تغييرات بعد." },
  undo: { en: "Undo", ar: "تراجع" },
  undone: { en: "undone", ar: "تم التراجع" },
  switchedOn: { en: "switched on", ar: "تم تشغيلها" },
  switchedOff: { en: "switched off", ar: "تم إيقافها" },
} as const satisfies Record<string, Pair>;
