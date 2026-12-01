// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Lang } from "../i18n/types";
import type { Decider, Pair } from "./model";

export const pick = (p: Pair, lang: Lang): string => p[lang];

/** Fill `{name}` marks in a line. */
export const fill = (text: string, v: Record<string, string | number>)
  : string => text.replace(/\{(\w+)\}/g, (_, k: string) =>
  String(v[k] ?? ""));

/** The five default stages, as a custom set starts from them. */
export const DEFAULT_STAGE: Record<string, Pair> = {
  applied: { en: "Applied", ar: "متقدّم" },
  screening: { en: "Screening", ar: "فرز" },
  interview: { en: "Interview", ar: "مقابلة" },
  offer: { en: "Offer", ar: "عرض" },
  hired: { en: "Hired", ar: "تعيين" },
};

export const DECIDER: Record<Decider, Pair> = {
  "hr": { en: "HR", ar: "الموارد البشرية" },
  "hiring manager": { en: "Hiring manager", ar: "مدير التوظيف" },
  "general manager": { en: "General manager", ar: "المدير العام" },
};

export const W = {
  title: { en: "Hiring stages", ar: "مراحل التوظيف" },
  lede: { en: "The stages a candidate moves through for each role, in " +
    "order. Each stage has its scorecard and says who decides.",
  ar: "المراحل التي يمر بها المرشح لكل وظيفة، بالترتيب. لكل مرحلة بطاقة " +
    "تقييم وتحدد من يقرر." },
  readOnly: { en: "Only HR changes these stages. The General manager can " +
    "read them.",
  ar: "لا تغيّر هذه المراحل إلا الموارد البشرية. يمكن للمدير العام قراءتها." },
  roles: { en: "Pick a role to see or change its stages.",
    ar: "اختر وظيفة لعرض مراحلها أو تغييرها." },
  allRoles: { en: "All roles", ar: "كل الوظائف" },
  defaultLine: { en: "Default pipeline: Applied, Screening, Interview, " +
    "Offer, Hired.",
  ar: "خط التوظيف الافتراضي: متقدّم، فرز، مقابلة، عرض، تعيين." },
  customLine: { en: "Custom stages: {n}.", ar: "مراحل مخصصة: {n}." },
  start: { en: "Start a custom set", ar: "ابدأ مجموعة مخصصة" },
  startLede: { en: "Starts from the five default stages. You can then " +
    "rename, reorder, add or remove them.",
  ar: "تبدأ من المراحل الخمس الافتراضية. يمكنك بعدها تسميتها وترتيبها " +
    "وإضافتها أو حذفها." },
  owner: { en: "Owner", ar: "المسؤول" },
  decides: { en: "Who decides", ar: "من يقرر" },
  scorecard: { en: "Scorecard", ar: "بطاقة التقييم" },
  noScorecard: { en: "No scorecard yet.", ar: "لا توجد بطاقة تقييم بعد." },
  scoreList: { en: "Scorecard: {items}.", ar: "بطاقة التقييم: {items}." },
  nameEn: { en: "Name in English", ar: "الاسم بالإنجليزية" },
  nameAr: { en: "Name in Arabic", ar: "الاسم بالعربية" },
  up: { en: "Move up", ar: "انقل لأعلى" },
  down: { en: "Move down", ar: "انقل لأسفل" },
  edit: { en: "Edit", ar: "تعديل" },
  save: { en: "Save", ar: "حفظ" },
  remove: { en: "Remove", ar: "حذف" },
  addTitle: { en: "Add a stage", ar: "أضف مرحلة" },
  addGo: { en: "Add stage", ar: "أضف المرحلة" },
  saved: { en: "Saved.", ar: "تم الحفظ." },
  whyBlank: { en: "Give the stage a name in English and Arabic.",
    ar: "أعطِ المرحلة اسماً بالإنجليزية والعربية." },
  whyLong: { en: "A name can be up to 40 characters.",
    ar: "يمكن أن يصل الاسم إلى 40 حرفاً." },
  whyDup: { en: "A stage with this name is already in the set.",
    ar: "توجد مرحلة بهذا الاسم في المجموعة." },
  whyInUse: { en: "{n} candidates are in this stage. Move them first.",
    ar: "{n} مرشحين في هذه المرحلة. انقلهم أولاً." },
  whyLast: { en: "A set needs at least one stage.",
    ar: "تحتاج المجموعة إلى مرحلة واحدة على الأقل." },
  whyMax: { en: "A set can have up to 12 stages.",
    ar: "يمكن أن تحتوي المجموعة على 12 مرحلة كحد أقصى." },
  log: { en: "Change log", ar: "سجل التغييرات" },
  none: { en: "No changes yet.", ar: "لا توجد تغييرات بعد." },
  undo: { en: "Undo", ar: "تراجع" },
  nobody: { en: "Nobody", ar: "لا أحد" },
  moveNext: { en: "Move to {stage}", ar: "انقل إلى {stage}" },
  moveBack: { en: "Move back to {stage}", ar: "ارجع إلى {stage}" },
  colFor: { en: "{n} in this stage", ar: "{n} في هذه المرحلة" },
  notYours: { en: "This role is not yours to change.",
    ar: "هذه الوظيفة ليست مما تغيّره." },
  missingRole: { en: "No role has that name.",
    ar: "لا توجد وظيفة بهذا الاسم." },
  opStart: { en: "started a custom set", ar: "بدأ مجموعة مخصصة" },
  opAdd: { en: "added a stage", ar: "أضاف مرحلة" },
  opRename: { en: "renamed a stage", ar: "سمّى مرحلة من جديد" },
  opOwner: { en: "changed an owner or decider", ar: "غيّر مسؤولاً أو من يقرر" },
  opScore: { en: "changed a scorecard", ar: "غيّر بطاقة تقييم" },
  opMove: { en: "moved a stage", ar: "نقل مرحلة" },
  opRemove: { en: "removed a stage", ar: "حذف مرحلة" },
  opPlace: { en: "moved a candidate", ar: "نقل مرشحاً" },
  undone: { en: "taken back", ar: "تم التراجع عنه" },
} as const satisfies Record<string, Pair>;
