// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import { useLocale } from "../../i18n/LocaleProvider";
import type { Lang } from "../../i18n/types";
import type { Pair } from "../switch/words";

/** Every string of the development plan pages, in both languages. */
export const W = {
  title: { en: "Development plans", ar: "خطط التطوير" },
  lede: { en: "One plan per person: goals, skills to grow, dated " +
    "actions, check-ins and a sign-off by the line manager and by the " +
    "employee. HR and the General manager see all plans; a line manager " +
    "sees their reports' plans; an employee sees their own.",
  ar: "خطة واحدة لكل موظف: الأهداف والمهارات المراد تنميتها والإجراءات " +
    "المؤرخة ومتابعات التقدم وتوقيع المدير المباشر والموظف. ترى الموارد " +
    "البشرية والمدير العام كل الخطط، ويرى المدير المباشر خطط مرؤوسيه، " +
    "ويرى الموظف خطته وحدها." },
  plans: { en: "Plans", ar: "الخطط" },
  noPlans: { en: "No plan is open for anyone you can see yet.",
    ar: "لا توجد خطة مفتوحة لأي موظف تراه حتى الآن." },
  openTitle: { en: "Open a plan", ar: "فتح خطة" },
  openLede: { en: "People without a plan. Opening one writes the plan " +
    "with nothing in it yet.",
  ar: "موظفون بلا خطة. فتح الخطة ينشئ خطة فارغة." },
  open: { en: "Open a plan", ar: "فتح خطة" },
  opened: { en: "Plan opened.", ar: "تم فتح الخطة." },
  nextDue: { en: "Next due: {title}, {date}",
    ar: "الاستحقاق التالي: {title}، {date}" },
  noDue: { en: "No open action", ar: "لا إجراء مفتوح" },
  planLink: { en: "Development plan", ar: "خطة التطوير" },
  planOf: { en: "Development plan of {name}", ar: "خطة التطوير لـ {name}" },
  back: { en: "Development plans", ar: "خطط التطوير" },
  noPlanFor: { en: "No plan is open for this person yet.",
    ar: "لم تُفتح خطة لهذا الموظف بعد." },
  // Stages
  st_draft: { en: "Draft", ar: "مسودة" },
  st_awaiting_employee: { en: "Waiting for the employee's sign-off",
    ar: "بانتظار توقيع الموظف" },
  st_awaiting_manager: { en: "Waiting for the manager's sign-off",
    ar: "بانتظار توقيع المدير المباشر" },
  st_signed: { en: "Signed by both", ar: "موقّعة من الطرفين" },
  st_in_progress: { en: "In progress", ar: "قيد التنفيذ" },
  // Agreement
  agreement: { en: "Agreement", ar: "الاتفاق" },
  signManager: { en: "Line manager", ar: "المدير المباشر" },
  signEmployee: { en: "Employee", ar: "الموظف" },
  signedBy: { en: "Signed by {name} on {date}",
    ar: "وقّعه {name} بتاريخ {date}" },
  notSigned: { en: "Not signed yet.", ar: "لم يوقَّع بعد." },
  signOff: { en: "Sign off", ar: "توقيع" },
  signed: { en: "Signed off.", ar: "تم التوقيع." },
  lockedNote: { en: "Both have signed off, so the agreement is final. " +
    "Later changes are recorded as new steps and check-ins.",
  ar: "وقّع الطرفان، لذا الاتفاق نهائي. تُسجَّل التغييرات اللاحقة كخطوات " +
    "ومتابعات جديدة." },
  // Goals
  goals: { en: "Goals", ar: "الأهداف" },
  noGoals: { en: "No goal yet.", ar: "لا يوجد هدف بعد." },
  goalTitle: { en: "Goal", ar: "الهدف" },
  measure: { en: "How it is measured", ar: "طريقة القياس" },
  target: { en: "Target date", ar: "تاريخ الهدف" },
  status: { en: "Status", ar: "الحالة" },
  addGoal: { en: "Add goal", ar: "إضافة هدف" },
  goalAdded: { en: "Goal added.", ar: "تمت إضافة الهدف." },
  g_not_started: { en: "Not started", ar: "لم يبدأ" },
  g_on_track: { en: "On track", ar: "على المسار" },
  g_behind: { en: "Behind", ar: "متأخر" },
  g_done: { en: "Done", ar: "تم" },
  // Skills
  skills: { en: "Skills to grow", ar: "المهارات المراد تنميتها" },
  noSkills: { en: "No skill chosen yet.", ar: "لم تُختر مهارة بعد." },
  skill: { en: "Skill", ar: "المهارة" },
  targetLevel: { en: "Target level", ar: "المستوى المستهدف" },
  level: { en: "Level {n}", ar: "المستوى {n}" },
  addSkill: { en: "Add skill", ar: "إضافة مهارة" },
  skillAdded: { en: "Skill added.", ar: "تمت إضافة المهارة." },
  // Actions
  actions: { en: "Actions", ar: "الإجراءات" },
  noActions: { en: "No action yet.", ar: "لا يوجد إجراء بعد." },
  actType: { en: "Type", ar: "النوع" },
  actTitle: { en: "Action", ar: "الإجراء" },
  provider: { en: "Mentor or provider", ar: "المرشد أو المزوّد" },
  start: { en: "Start", ar: "البداية" },
  due: { en: "Due", ar: "الاستحقاق" },
  addAction: { en: "Add action", ar: "إضافة إجراء" },
  actionAdded: { en: "Action added.", ar: "تمت إضافة الإجراء." },
  t_course: { en: "Course", ar: "دورة" },
  t_mentoring: { en: "Mentoring", ar: "إرشاد" },
  t_stretch: { en: "Stretch assignment", ar: "مهمة تحدٍّ" },
  a_planned: { en: "Planned", ar: "مخطط" },
  a_under_way: { en: "Under way", ar: "جارٍ" },
  a_done: { en: "Done", ar: "تم" },
  // Check-ins
  checkins: { en: "Check-ins", ar: "المتابعات" },
  checkHint: { en: "Check-ins are recorded once both have signed off.",
    ar: "تُسجَّل المتابعات بعد توقيع الطرفين." },
  noChecks: { en: "No check-in yet.", ar: "لا توجد متابعة بعد." },
  note: { en: "Note", ar: "ملاحظة" },
  checkStatus: { en: "Progress", ar: "التقدم" },
  checkDate: { en: "Date", ar: "التاريخ" },
  checkBy: { en: "Recorded by", ar: "سُجّلت بواسطة" },
  forGoal: { en: "About goal", ar: "بخصوص الهدف" },
  anyGoal: { en: "The whole plan", ar: "الخطة كلها" },
  addCheck: { en: "Record check-in", ar: "تسجيل متابعة" },
  checkAdded: { en: "Check-in recorded.", ar: "تم تسجيل المتابعة." },
  c_on_track: { en: "On track", ar: "على المسار" },
  c_behind: { en: "Behind", ar: "متأخر" },
  c_done: { en: "Done", ar: "تم" },
  by: { en: "{name}, {date}", ar: "{name}، {date}" },
  // Steps and undo
  steps: { en: "Recent steps", ar: "آخر الخطوات" },
  noSteps: { en: "No step has been taken yet.",
    ar: "لم تُتخذ أي خطوة بعد." },
  undo: { en: "Undo", ar: "تراجع" },
  undone: { en: "taken back", ar: "تم التراجع" },
  undoneToast: { en: "Step taken back.", ar: "تم التراجع عن الخطوة." },
  stepBy: { en: "{what} by {name} on {date}",
    ar: "{what} بواسطة {name} بتاريخ {date}" },
  s_open: { en: "Plan opened", ar: "فتح الخطة" },
  s_goal: { en: "Goal added", ar: "إضافة هدف" },
  s_goal_status: { en: "Goal status changed", ar: "تغيير حالة هدف" },
  s_action: { en: "Action added", ar: "إضافة إجراء" },
  s_action_status: { en: "Action status changed", ar: "تغيير حالة إجراء" },
  s_skill: { en: "Skill added", ar: "إضافة مهارة" },
  s_checkin: { en: "Check-in recorded", ar: "تسجيل متابعة" },
  s_sign: { en: "Sign-off", ar: "توقيع" },
  // Pages and PDF
  pdfTitle: { en: "Development plan", ar: "خطة التطوير" },
  role: { en: "Role", ar: "الدور" },
  pdfSigned: { en: "Signed off by both", ar: "موقّعة من الطرفين" },
  pdfNotSigned: { en: "Not yet signed by the {who}.",
    ar: "لم يوقّعها {who} بعد." },
  pdfLede: { en: "Goals, skills, actions, check-ins and both sign-offs. " +
    "No pay is shown.",
  ar: "الأهداف والمهارات والإجراءات والمتابعات وتوقيع الطرفين. لا يظهر " +
    "أي راتب." },
  refused: { en: "That step is not open to you now.",
    ar: "هذه الخطوة غير متاحة لك الآن." },
  needFields: { en: "Fill in the fields marked as needed.",
    ar: "أكمل الحقول المطلوبة." },
  gateTitle: { en: "Development plans", ar: "خطط التطوير" },
  outsideLine: { en: "Only HR, the General manager, the line manager and " +
    "the employee see a plan.",
  ar: "لا يرى الخطة إلا الموارد البشرية والمدير العام والمدير المباشر " +
    "والموظف." },
  // Form labels
  pick: { en: "Choose", ar: "اختر" },
  pickPerson: { en: "Choose a person", ar: "اختر موظفًا" },
  person: { en: "Person", ar: "الموظف" },
  go: { en: "Open", ar: "فتح" },
  save: { en: "Save", ar: "حفظ" },
  // Form hints
  pdf: { en: "Download PDF", ar: "تنزيل PDF" },
  dateHint: { en: "yyyy-mm-dd", ar: "yyyy-mm-dd" },
} as const satisfies Record<string, Pair>;

export type WKey = keyof typeof W;
type Vars = Record<string, string | number>;

const fill = (t: string, v: Vars): string => t.replace(/\{(\w+)\}/g,
  (all, k: string) => v[k] === undefined ? all : String(v[k]));

export type Say = (k: WKey, v?: Vars) => string;
export const sayIn = (lang: Lang): Say => (k, v = {}) =>
  fill(W[k][lang], v);

/** The module's words in the page's language. */
export function useSay(): Say {
  return sayIn(useLocale().lang);
}
