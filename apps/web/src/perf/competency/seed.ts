// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Competency, ExpectedRule } from "./state";

/** Four DEMO competencies: fictional, to be replaced by the company's
 * own. Every description says so in English. */
const DEMO = "Demo competency, replace with the company's own. ";

/** The rules for a competency: grade bands to a level, for every job
 * family. `extra` adds rules that name a family (see Technical depth). */
function bands(levels: readonly [number, number, 1 | 2 | 3 | 4][],
  extra: ExpectedRule[] = []): ExpectedRule[] {
  return [...levels.map(([gradeFrom, gradeTo, level]) =>
    ({ gradeFrom, gradeTo, level, familyId: null })), ...extra];
}

export const SEED_COMPETENCIES: Competency[] = [
  { id: "cmp-together",
    name: { en: "Working together", ar: "العمل مع الآخرين" },
    description: { en: DEMO + "Works with colleagues to reach shared " +
      "goals.", ar: "كفاءة تجريبية، استبدلها " +
        "بكفاءات الشركة. " +
      "يعمل مع الزملاء لتحقيق أهداف مشتركة." },
    levels: [
      { level: 1, label: { en: "Aware", ar: "مدرك" },
        behaviours: [
          { en: "Shares information when asked.",
            ar: "يشارك المعلومات عند الطلب." },
          { en: "Asks for help when stuck.",
            ar: "يطلب المساعدة عند التعثر." }] },
      { level: 2, label: { en: "Developing", ar: "في طور النمو" },
        behaviours: [
          { en: "Shares progress with the team each week.",
            ar: "يشارك تقدمه مع الفريق كل أسبوع." },
          { en: "Offers help to colleagues without being asked.",
            ar: "يعرض المساعدة على الزملاء دون " +
              "طلب." }] },
      { level: 3, label: { en: "Proficient", ar: "ماهر" },
        behaviours: [
          { en: "Brings different views into a decision.",
            ar: "يجلب وجهات نظر مختلفة إلى " +
              "القرار." },
          { en: "Resolves disagreements in the open.",
            ar: "يحل الخلافات بشفافية." }] },
      { level: 4, label: { en: "Role model", ar: "قدوة" },
        behaviours: [
          { en: "Builds teams that work across departments.",
            ar: "يبني فرقًا تعمل عبر الأقسام." },
          { en: "Coaches others to collaborate well.",
            ar: "يدرب الآخرين على التعاون " +
              "الجيد." }] },
    ],
    expected: bands([[1, 3, 1], [4, 6, 2], [7, 8, 3], [9, 10, 4]]) },
  { id: "cmp-customer",
    name: { en: "Customer focus", ar: "التركيز على العميل" },
    description: { en: DEMO + "Keeps the customer's need in view.",
      ar: "كفاءة تجريبية، استبدلها بكفاءات " +
        "الشركة. " +
      "يضع حاجة العميل نصب عينيه." },
    levels: [
      { level: 1, label: { en: "Aware", ar: "مدرك" },
        behaviours: [
          { en: "Answers customer questions on time.",
            ar: "يجيب على أسئلة العملاء في الوقت " +
              "المناسب." },
          { en: "Knows who the customers are.",
            ar: "يعرف من هم العملاء." }] },
      { level: 2, label: { en: "Developing", ar: "في طور النمو" },
        behaviours: [
          { en: "Checks that a request was solved.",
            ar: "يتحقق من حل الطلب." },
          { en: "Explains a delay in plain words.",
            ar: "يشرح التأخير بكلمات واضحة." }] },
      { level: 3, label: { en: "Proficient", ar: "ماهر" },
        behaviours: [
          { en: "Finds the cause of a repeat complaint.",
            ar: "يجد سبب الشكوى المتكررة." },
          { en: "Adjusts a process after customer feedback.",
            ar: "يعدل إجراءً بعد ملاحظات " +
              "العملاء." }] },
      { level: 4, label: { en: "Role model", ar: "قدوة" },
        behaviours: [
          { en: "Sets service standards for other teams.",
            ar: "يضع معايير الخدمة للفرق الأخرى." },
          { en: "Uses customer data to guide the plan.",
            ar: "يستخدم بيانات العملاء لتوجيه " +
              "الخطة." }] },
    ],
    expected: bands([[1, 3, 1], [4, 6, 2], [7, 8, 3], [9, 10, 4]]) },
  { id: "cmp-ownership",
    name: { en: "Ownership", ar: "تحمل المسؤولية" },
    description: { en: DEMO + "Takes responsibility for outcomes.",
      ar: "كفاءة تجريبية، استبدلها بكفاءات " +
        "الشركة. " +
      "يتحمل مسؤولية النتائج." },
    levels: [
      { level: 1, label: { en: "Aware", ar: "مدرك" },
        behaviours: [
          { en: "Finishes the tasks given.",
            ar: "ينهي المهام الموكلة إليه." },
          { en: "Tells the manager when a task slips.",
            ar: "يخبر المدير عند تأخر مهمة." }] },
      { level: 2, label: { en: "Developing", ar: "في طور النمو" },
        behaviours: [
          { en: "Plans own work for the week.",
            ar: "يخطط لعمله للأسبوع." },
          { en: "Fixes own errors before they reach others.",
            ar: "يصحح أخطاءه قبل أن تصل إلى " +
              "غيره." }] },
      { level: 3, label: { en: "Proficient", ar: "ماهر" },
        behaviours: [
          { en: "Owns a result from start to finish.",
            ar: "يتولى نتيجة من البداية إلى " +
              "النهاية." },
          { en: "Raises risks before they become problems.",
            ar: "يرفع المخاطر قبل أن تصبح " +
              "مشكلات." }] },
      { level: 4, label: { en: "Role model", ar: "قدوة" },
        behaviours: [
          { en: "Makes sure others can own their work.",
            ar: "يضمن أن يتحمل الآخرون مسؤولية " +
              "عملهم." },
          { en: "Changes a team habit that hides problems.",
            ar: "يغير عادة في الفريق تخفي " +
              "المشكلات." }] },
    ],
    expected: bands([[1, 3, 1], [4, 6, 2], [7, 8, 3], [9, 10, 4]]) },
  { id: "cmp-technical",
    name: { en: "Technical depth", ar: "العمق الفني" },
    description: { en: DEMO + "Knows the tools and methods of the job.",
      ar: "كفاءة تجريبية، استبدلها بكفاءات " +
        "الشركة. " +
      "يعرف أدوات الوظيفة وأساليبها." },
    levels: [
      { level: 1, label: { en: "Aware", ar: "مدرك" },
        behaviours: [
          { en: "Uses the standard tools of the role.",
            ar: "يستخدم الأدوات المعيارية للدور." },
          { en: "Follows the written method.",
            ar: "يتبع الطريقة المكتوبة." }] },
      { level: 2, label: { en: "Developing", ar: "في طور النمو" },
        behaviours: [
          { en: "Solves routine problems alone.",
            ar: "يحل المشكلات الروتينية بمفرده." },
          { en: "Explains a method to a new joiner.",
            ar: "يشرح طريقة العمل لموظف جديد." }] },
      { level: 3, label: { en: "Proficient", ar: "ماهر" },
        behaviours: [
          { en: "Improves a method and records the change.",
            ar: "يحسن طريقة ويسجل التغيير." },
          { en: "Handles unusual cases in the area.",
            ar: "يتعامل مع الحالات غير المعتادة " +
              "في مجاله." }] },
      { level: 4, label: { en: "Role model", ar: "قدوة" },
        behaviours: [
          { en: "Sets the method the whole function uses.",
            ar: "يضع الطريقة التي تستخدمها " +
              "الإدارة كلها." },
          { en: "Trains others to reach level 3.",
            ar: "يدرب الآخرين للوصول إلى المستوى " +
              "3." }] },
    ],
    expected: bands([[1, 3, 1], [4, 6, 2]], [
      { gradeFrom: 7, gradeTo: 10, level: 3, familyId: null },
      { gradeFrom: 7, gradeTo: 10, level: 4, familyId: "dept-it" },
    ]) },
];
