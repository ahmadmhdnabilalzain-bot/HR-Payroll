// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Lang } from "../i18n/types";
import type { HirePlusId } from "./mirror";

export interface Pair { en: string; ar: string }

export const pick = (p: Pair, lang: Lang): string => p[lang];

/** The six extras, in the order the page lists them. `href` is the
 * screen the feature opens (it exists only while the switch is on). */
export const FEATURE: Record<HirePlusId, { title: Pair; what: Pair;
  href: string }> = {
  stages: {
    title: { en: "Custom hiring stages", ar: "مراحل توظيف مخصصة" },
    what: { en: "Stages and their order per requisition template, each " +
      "with its scorecard and who decides.",
    ar: "مراحل وترتيبها لكل قالب طلب، ولكل مرحلة بطاقة تقييم ومن يقرر." },
    href: "#/hire-stages" },
  internal: {
    title: { en: "Internal job board", ar: "لوحة الوظائف الداخلية" },
    what: { en: "Open positions shown to current staff first, and an " +
      "'I am interested' application tracked on the pipeline.",
    ar: "الوظائف المفتوحة للموظفين الحاليين أولاً، وطلب 'أنا مهتم' يتابَع " +
      "في خط التوظيف." },
    href: "#/internal-jobs" },
  boards: {
    title: { en: "Job boards (Demo connectors)",
      ar: "لوحات الوظائف (موصلات تجريبية)" },
    what: { en: "One posting screen for four labelled Demo connectors: " +
      "publish, update, close and applications into the pipeline.",
    ar: "شاشة نشر واحدة لأربعة موصلات تجريبية معرّفة: النشر والتحديث " +
      "والإغلاق والطلبات إلى خط التوظيف." },
    href: "#/job-boards" },
  video: {
    title: { en: "Video interview links", ar: "روابط مقابلات الفيديو" },
    what: { en: "A meeting link per interview slot from a Demo meeting " +
      "connector, shown to the candidate and the panel.",
    ar: "رابط اجتماع لكل موعد مقابلة من موصل اجتماعات تجريبي، يظهر للمرشح " +
      "ولجنة المقابلة." },
    href: "#/people/recruiting/slots" },
  tags: {
    title: { en: "Candidate tags and saved searches",
      ar: "وسوم المرشحين والبحوث المحفوظة" },
    what: { en: "Tags on candidates to group and search, and searches " +
      "you can save and open again.",
    ar: "وسوم على المرشحين للتجميع والبحث، وبحوث يمكن حفظها وفتحها لاحقاً." },
    href: "#/people/recruiting/tags" },
  verifylink: {
    title: { en: "Background check provider link",
      ar: "ربط مزوّد التحقق من الخلفية" },
    what: { en: "Order a check for a candidate or a new joiner from a " +
      "labelled Demo provider, after consent. HR only sees the results.",
    ar: "اطلب تحققاً لمرشح أو موظف جديد من مزوّد تجريبي معرّف، بعد الموافقة. " +
      "لا يرى النتائج إلا الموارد البشرية." },
    href: "#/verify-orders" },
};

export const W = {
  title: { en: "Hiring extras", ar: "إضافات التوظيف" },
  lede: { en: "Six optional hiring features. All are off until HR or the " +
    "General manager turns one on. Turning one off hides its screens; " +
    "the data it kept stays in the company's records.",
  ar: "ستة ميزات توظيف اختيارية. كلها مغلقة حتى تشغّل الموارد البشرية " +
    "أو المدير العام واحدة منها. إيقاف الميزة يخفي شاشاتها، وتبقى البيانات " +
    "التي حفظتها في سجلات الشركة." },
  readOnly: { en: "Only HR and the General manager can change these.",
    ar: "لا يغيّر هذه الإعدادات إلا الموارد البشرية والمدير العام." },
  on: { en: "On", ar: "مفعّلة" },
  off: { en: "Off", ar: "متوقفة" },
  turnOn: { en: "Turn on", ar: "تشغيل" },
  turnOff: { en: "Turn off", ar: "إيقاف" },
  open: { en: "Open", ar: "فتح" },
  log: { en: "Change log", ar: "سجل التغييرات" },
  none: { en: "No changes yet.", ar: "لا توجد تغييرات بعد." },
  switchedOn: { en: "switched on", ar: "تم تشغيلها" },
  switchedOff: { en: "switched off", ar: "تم إيقافها" },
  undo: { en: "Undo", ar: "تراجع" },
  undone: { en: "taken back", ar: "تم التراجع عنها" },
  notOn: { en: "This feature is off for your company.",
    ar: "هذه الميزة متوقفة لشركتك." },
} as const satisfies Record<string, Pair>;
