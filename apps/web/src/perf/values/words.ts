// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Lang } from "../../i18n/types";
import type { Pair } from "../switches/words";

export const pick = (p: Pair, lang: Lang): string => p[lang];

/** The words of the core values screens: the list, the manage screen
 * (HR and the General manager) and the values report. */
export const W = {
  title: { en: "Core values", ar: "القيم الأساسية" },
  lede: { en: "The company's values and the behaviours that show each " +
    "one. Recognition, feedback and appraisals can refer to them.",
  ar: "قيم الشركة والسلوكيات التي تُظهر كل " +
    "قيمة. يمكن للتقدير " +
    "والتغذية الراجعة والتقييمات الإشارة " +
      "إليها." },
  manage: { en: "Manage values", ar: "إدارة القيم" },
  report: { en: "Values report", ar: "تقرير القيم" },
  reportLede: { en: "How many feedback entries name each value in a " +
    "period, by team.",
  ar: "عدد إدخالات التغذية الراجعة التي تذكر " +
    "كل قيمة خلال فترة، " +
    "حسب الفريق." },
  empty: { en: "No values yet.", ar: "لا توجد قيم بعد." },
  emptyWhy: { en: "HR or the General manager adds the company's values " +
    "in Setup.",
  ar: "تضيف الموارد البشرية أو المدير العام " +
    "قيم الشركة من الإعداد." },
  behaviours: { en: "Behaviours", ar: "السلوكيات" },
  noBehaviours: { en: "No behaviours listed.",
    ar: "لا توجد سلوكيات مدرجة." },
  description: { en: "Description", ar: "الوصف" },
  nameEn: { en: "Name in English", ar: "الاسم بالإنجليزية" },
  nameAr: { en: "Name in Arabic", ar: "الاسم بالعربية" },
  descEn: { en: "Description in English", ar: "الوصف " +
    "بالإنجليزية" },
  descAr: { en: "Description in Arabic", ar: "الوصف بالعربية" },
  behEn: { en: "Behaviour in English", ar: "السلوك " +
    "بالإنجليزية" },
  behAr: { en: "Behaviour in Arabic", ar: "السلوك بالعربية" },
  addBehaviour: { en: "Add a behaviour", ar: "إضافة سلوك" },
  removeBehaviour: { en: "Remove behaviour", ar: "حذف السلوك" },
  add: { en: "Add a value", ar: "إضافة قيمة" },
  edit: { en: "Edit", ar: "تعديل" },
  remove: { en: "Remove", ar: "حذف" },
  save: { en: "Save value", ar: "حفظ القيمة" },
  cancel: { en: "Cancel", ar: "إلغاء" },
  formAdd: { en: "New value", ar: "قيمة جديدة" },
  formEdit: { en: "Edit value", ar: "تعديل القيمة" },
  nameNeeded: { en: "Enter the name in English and in Arabic.",
    ar: "أدخل الاسم بالإنجليزية وبالعربية." },
  removeNote: { en: "Feedback that uses a removed value keeps it. The " +
    "report shows it as a removed value.",
  ar: "تحتفظ التغذية الراجعة التي تستخدم " +
    "قيمة محذوفة بها. يعرضها " +
    "التقرير كقيمة محذوفة." },
  demoNote: { en: "These are demo values, labelled as placeholders. " +
    "Replace them with the company's own.",
  ar: "هذه قيم تجريبية موسومة كعناصر نائبة. " +
    "استبدلها بقيم الشركة الخاصة." },
  readOnly: { en: "Only HR and the General manager can change the values.",
    ar: "الموارد البشرية والمدير العام فقط " +
      "يمكنهم تغيير القيم." },
  from: { en: "From", ar: "من" },
  to: { en: "To", ar: "إلى" },
  badPeriod: { en: "The end date is before the start date.",
    ar: "تاريخ الانتهاء قبل تاريخ البداية." },
  value: { en: "Value", ar: "القيمة" },
  count: { en: "Feedback entries", ar: "إدخالات التغذية " +
    "الراجعة" },
  byTeam: { en: "By team", ar: "حسب الفريق" },
  company: { en: "Whole company", ar: "الشركة كلها" },
  team: { en: "Your team", ar: "فريقك" },
  removedValue: { en: "Removed value", ar: "قيمة محذوفة" },
  noManager: { en: "Entries about people with no line manager count in " +
    "the total only.",
  ar: "الإدخالات المتعلقة بأشخاص بلا مدير " +
    "مباشر تُحسب في المجموع فقط." },
  none: { en: "Nothing in this period.",
    ar: "لا شيء في هذه الفترة." },
  why: { en: "Why this figure", ar: "لماذا هذا الرقم؟" },
  whyText: { en: "Each entry dated in the period counts once for each " +
    "value it names. Teams group entries by the recipient's line manager.",
  ar: "يُحسب كل إدخال بتاريخ ضمن الفترة مرة " +
    "واحدة لكل قيمة يذكرها. " +
    "تجمع الفرق الإدخالات حسب المدير " +
      "المباشر للمستلم." },
};

/** The demo values' description, marked as a placeholder. */
export const DEMO_WORD = { en: "Demo value, replace with the company's own",
  ar: "قيمة تجريبية، استبدلها بقيم الشركة " +
    "الخاصة" };
