// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Lang } from "../../i18n/types";
import { pick, type Pair } from "../switches/words";

export { pick };
export type { Pair };

/** Fill `{name}` marks in a line, in the language asked for. */
export function fill(p: Pair, lang: Lang,
  vars: Record<string, string | number>): string {
  return Object.keys(vars).reduce((t, k) =>
    t.split(`{${k}}`).join(String(vars[k])), pick(p, lang));
}

export const W = {
  title: { en: "Competency framework", ar: "إطار الكفاءات" },
  tabFramework: { en: "Framework", ar: "الإطار" },
  tabAssess: { en: "Assess", ar: "التقييم" },
  tabGaps: { en: "Gaps", ar: "الفجوات" },
  ledeFramework: { en: "Competencies with four levels each. HR and the " +
    "General manager write the behaviours and set the level each grade " +
    "expects.",
  ar: "كفاءات بأربعة مستويات لكل منها. تكتب " +
    "الموارد البشرية والمدير " +
    "العام السلوكيات وتحدد المستوى الذي " +
      "تتوقعه كل درجة." },
  ledeAssess: { en: "Each person's self assessment and their manager's " +
    "assessment: one level from 1 to 4 for each competency, with the " +
    "date and who recorded it.",
  ar: "التقييم الذاتي للموظف وتقييم مديره: " +
    "مستوى من 1 إلى 4 لكل كفاءة، " +
    "مع التاريخ واسم من سجّله." },
  ledeGaps: { en: "How far each person is from the level expected for " +
    "their grade, by competency, and how many in the team have a gap.",
  ar: "مدى بُعد كل موظف عن المستوى المتوقع " +
    "لدرجته، لكل كفاءة، وكم عدد " +
    "أفراد الفريق الذين لديهم فجوة." },
  why: { en: "Why this figure", ar: "لماذا هذا الرقم" },
  whyText: { en: "The gap is the expected level for the person's grade, " +
    "minus their manager's level when there is one, otherwise minus " +
    "their self level. A positive gap means below the expected level.",
  ar: "الفجوة هي المستوى المتوقع لدرجة " +
    "الموظف، مطروحًا منه مستوى مديره " +
    "إن وُجد، وإلا فمستواه الذاتي. الفجوة " +
      "الموجبة تعني أقل من المتوقع." },
  demo: { en: "Demo competencies. Replace them with the company's own.",
    ar: "كفاءات تجريبية. استبدلها بكفاءات " +
      "الشركة." },
  readOnly: { en: "Only HR and the General manager can change the " +
    "framework.",
  ar: "الموارد البشرية والمدير العام فقط " +
    "يمكنهم تغيير الإطار." },
  add: { en: "Add competency", ar: "إضافة كفاءة" },
  none: { en: "No competencies yet.", ar: "لا توجد كفاءات " +
    "بعد." },
  noneWhy: { en: "Add one to start the framework.",
    ar: "أضف كفاءة لبدء الإطار." },
  open: { en: "Open", ar: "فتح" },
  levels: { en: "Levels and behaviours", ar: "المستويات " +
    "والسلوكيات" },
  level: { en: "Level {n}", ar: "المستوى {n}" },
  levelCount: { en: "{n} levels", ar: "{n} مستويات" },
  expected: { en: "Expected levels by grade",
    ar: "المستويات المتوقعة حسب الدرجة" },
  rule: { en: "Grades {from} to {to}: level {level}",
    ar: "الدرجات من {from} إلى {to}: المستوى {level}" },
  ruleFamily: { en: "{family}: grades {from} to {to}, level {level}",
    ar: "{family}: الدرجات من {from} إلى {to}، المستوى " +
      "{level}" },
  noRules: { en: "No expected levels yet.",
    ar: "لا توجد مستويات متوقعة بعد." },
  anyFamily: { en: "Every job family", ar: "كل العائلات " +
    "الوظيفية" },
  family: { en: "Job family", ar: "العائلة الوظيفية" },
  edit: { en: "Edit", ar: "تعديل" },
  save: { en: "Save", ar: "حفظ" },
  cancel: { en: "Cancel", ar: "إلغاء" },
  saved: { en: "Saved.", ar: "تم الحفظ." },
  removed: { en: "Removed.", ar: "تم الحذف." },
  remove: { en: "Remove competency", ar: "حذف الكفاءة" },
  removeRule: { en: "Remove rule", ar: "حذف القاعدة" },
  addRule: { en: "Add rule", ar: "إضافة قاعدة" },
  nameEn: { en: "Name in English", ar: "الاسم بالإنجليزية" },
  nameAr: { en: "Name in Arabic", ar: "الاسم بالعربية" },
  descEn: { en: "Description in English", ar: "الوصف " +
    "بالإنجليزية" },
  descAr: { en: "Description in Arabic", ar: "الوصف بالعربية" },
  labelEn: { en: "Level {n} label in English",
    ar: "عنوان المستوى {n} بالإنجليزية" },
  labelAr: { en: "Level {n} label in Arabic",
    ar: "عنوان المستوى {n} بالعربية" },
  behavEn: { en: "Level {n} behaviours in English, one per line",
    ar: "سلوكيات المستوى {n} بالإنجليزية، سطر " +
      "لكل سلوك" },
  behavAr: { en: "Level {n} behaviours in Arabic, one per line",
    ar: "سلوكيات المستوى {n} بالعربية، سطر لكل " +
      "سلوك" },
  from: { en: "From grade", ar: "من درجة" },
  to: { en: "To grade", ar: "إلى درجة" },
  levelOf: { en: "Expected level", ar: "المستوى المتوقع" },
  fieldsWrong: { en: "Check the fields: every level needs a label, and " +
    "each behaviour needs a line in both languages.",
  ar: "راجع الحقول: كل مستوى يحتاج عنوانًا، " +
    "وكل سلوك يحتاج سطرًا " +
    "باللغتين." },
  ref: { en: "Used by assessments, so it cannot be removed.",
    ar: "مستخدمة في التقييمات، لذلك لا يمكن " +
      "حذفها." },
  refuse: { en: "This change is not allowed.",
    ar: "هذا التغيير غير مسموح به." },
  refuseWho: { en: "Only HR and the General manager can change the " +
    "framework.",
  ar: "الموارد البشرية والمدير العام فقط " +
    "يمكنهم تغيير الإطار." },
  refuseRule: { en: "A rule needs grades from one to the other, and a " +
    "level from 1 to 4.",
  ar: "تحتاج القاعدة إلى درجات من الأدنى إلى " +
    "الأعلى ومستوى من 1 إلى 4." },
  self: { en: "Self", ar: "ذاتي" },
  manager: { en: "Manager", ar: "المدير" },
  expectedWord: { en: "Expected", ar: "المتوقع" },
  recordBtn: { en: "Record", ar: "تسجيل" },
  recorded: { en: "Recorded.", ar: "تم التسجيل." },
  recordedBy: { en: "{who}, {date}", ar: "{who}، {date}" },
  notYet: { en: "Not yet", ar: "ليس بعد" },
  pick: { en: "Level", ar: "المستوى" },
  yourTeam: { en: "Your team", ar: "فريقك" },
  you: { en: "You", ar: "أنت" },
  youOnly: { en: "You can record your own self assessment. Your manager " +
    "records the manager assessment.",
  ar: "يمكنك تسجيل تقييمك الذاتي. يسجّل " +
    "مديرك تقييم المدير." },
  managerOnly: { en: "You can assess your direct reports and yourself.",
    ar: "يمكنك تقييم أفراد فريقك المباشر " +
      "وتقييم نفسك." },
  noTeam: { en: "No direct reports to assess.",
    ar: "لا يوجد أفراد في فريقك المباشر " +
      "للتقييم." },
  outside: { en: "Not for your seat.", ar: "غير متاح لمقعدك." },
  gap: { en: "Gap", ar: "الفجوة" },
  gapOf: { en: "Gap {n}", ar: "الفجوة {n}" },
  below: { en: "Below", ar: "أقل" },
  met: { en: "Met", ar: "مستوفاة" },
  noFigure: { en: "No figure", ar: "لا رقم" },
  team: { en: "Team", ar: "الفريق" },
  everyone: { en: "Everyone", ar: "الجميع" },
  byCompetency: { en: "By competency", ar: "حسب الكفاءة" },
  byPerson: { en: "By person", ar: "حسب الشخص" },
  people: { en: "People", ar: "الأشخاص" },
  withGap: { en: "With a gap", ar: "لديهم فجوة" },
  avgGap: { en: "Average gap", ar: "متوسط الفجوة" },
  figures: { en: "With a figure", ar: "لديهم رقم" },
  person: { en: "Person", ar: "الشخص" },
  competency: { en: "Competency", ar: "الكفاءة" },
  none0: { en: "None", ar: "لا أحد" },
  noPeople: { en: "Nobody in this view.", ar: "لا أحد في هذا " +
    "العرض." },
  gapsNote: { en: "Averages count only people with a figure.",
    ar: "المتوسطات تحسب الأشخاص الذين لديهم " +
      "رقم فقط." },
  roleGrade: { en: "Grade {n}", ar: "الدرجة {n}" },
  gate: { en: "Competency framework is not on for your company yet.",
    ar: "إطار الكفاءات غير مفعّل لشركتك بعد." },
};

/** The Arabic and English wording of a refusal, by its reason. */
export const REFUSAL: Record<string, Pair> = {
  who: W.refuseWho, rule: W.refuseRule, fields: W.fieldsWrong,
  used: W.ref, self: W.youOnly, reports: W.managerOnly,
  level: W.refuse, competency: W.refuse, date: W.refuse,
  missing: W.refuse,
};
