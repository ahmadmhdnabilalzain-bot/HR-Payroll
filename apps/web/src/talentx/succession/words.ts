// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import { useLocale } from "../../i18n/LocaleProvider";
import type { Lang } from "../../i18n/types";
import type { Pair } from "../switch/words";

/** Every string of the succession pages, in both languages. */
export const W = {
  title: { en: "Succession planning", ar: "التخطيط للتعاقب" },
  lede: { en: "Mark the roles that would hurt most to lose, name who " +
    "could step in and how soon, and see where the bench is thin. " +
    "Only HR and the General manager see this; a successor never does.",
  ar: "حدّد الأدوار التي يصعب فقدانها، وسمِّ من يمكنه تولّيها ومتى، " +
    "وانظر أين البدلاء قليلون. لا يرى هذا إلا الموارد البشرية والمدير " +
    "العام، ولا يراه الخلفاء أبدًا." },
  roles: { en: "Critical roles", ar: "الأدوار الحرجة" },
  noRoles: { en: "No role is marked as critical yet.",
    ar: "لم يُحدَّد أي دور حرج بعد." },
  role: { en: "Role", ar: "الدور" },
  dept: { en: "Department", ar: "الإدارة" },
  risk: { en: "Risk of vacancy", ar: "خطر الشغور" },
  bench: { en: "Bench strength", ar: "قوة البدلاء" },
  holders: { en: "In the role now", ar: "يشغل الدور حاليًا" },
  successors: { en: "Successors", ar: "الخلفاء" },
  why: { en: "How is this worked out?", ar: "كيف يُحسب هذا؟" },
  open: { en: "Open", ar: "فتح" },
  markTitle: { en: "Mark a role as critical", ar: "تحديد دور حرج" },
  pickRole: { en: "Role", ar: "الدور" },
  reason: { en: "Why it is critical", ar: "سبب كونه حرجًا" },
  reasonAny: { en: "Reason", ar: "السبب" },
  mark: { en: "Mark as critical", ar: "تحديد كحرج" },
  marked: { en: "Role marked as critical.", ar: "تم تحديد الدور كحرج." },
  allMarked: { en: "Every role is already marked.",
    ar: "كل الأدوار محددة بالفعل." },
  lookup: { en: "Look up a person", ar: "البحث عن موظف" },
  person: { en: "Person", ar: "الموظف" },
  pickPerson: { en: "Choose a person", ar: "اختر موظفًا" },
  go: { en: "Show", ar: "عرض" },
  steps: { en: "Recent steps", ar: "آخر الخطوات" },
  noSteps: { en: "No step has been taken yet.",
    ar: "لم تُتخذ أي خطوة بعد." },
  undo: { en: "Undo", ar: "تراجع" },
  undone: { en: "taken back", ar: "تم التراجع" },
  undoneToast: { en: "Step taken back.", ar: "تم التراجع عن الخطوة." },
  by: { en: "{name}, {date}", ar: "{name}، {date}" },
  stepBy: { en: "{what} by {name} on {date}",
    ar: "{what} بواسطة {name} بتاريخ {date}" },
  // Readiness and risk and bench
  r_now: { en: "Ready now", ar: "جاهز الآن" },
  r_soon: { en: "Ready in 1 to 2 years", ar: "جاهز خلال سنة إلى سنتين" },
  r_later: { en: "Ready in 3+ years", ar: "جاهز بعد 3 سنوات أو أكثر" },
  r_emergency: { en: "Emergency cover only", ar: "تغطية طارئة فقط" },
  k_high: { en: "High", ar: "مرتفع" },
  k_medium: { en: "Medium", ar: "متوسط" },
  k_low: { en: "Low", ar: "منخفض" },
  b_gap: { en: "Gap", ar: "فجوة" },
  b_thin: { en: "Thin", ar: "ضعيف" },
  b_covered: { en: "Covered", ar: "مغطّى" },
  b_strong: { en: "Strong", ar: "قوي" },
  // Role page
  back: { en: "Critical roles", ar: "الأدوار الحرجة" },
  notCritical: { en: "This role is not marked as critical.",
    ar: "هذا الدور غير محدد كحرج." },
  critical: { en: "Why it is critical", ar: "سبب كونه حرجًا" },
  markedBy: { en: "Marked by {name} on {date}",
    ar: "حدّده {name} بتاريخ {date}" },
  edit: { en: "Change reason or risk", ar: "تغيير السبب أو الخطر" },
  save: { en: "Save", ar: "حفظ" },
  saved: { en: "Saved.", ar: "تم الحفظ." },
  unmark: { en: "Take off the critical list", ar: "إزالة من القائمة الحرجة" },
  unmarkWhy: { en: "Reason for taking it off",
    ar: "سبب الإزالة" },
  unmarked: { en: "Role taken off the list.",
    ar: "تمت إزالة الدور من القائمة." },
  noSucc: { en: "Nobody is named as a successor yet.",
    ar: "لم يُسمَّ أي خليفة بعد." },
  nominate: { en: "Name a successor", ar: "تسمية خليفة" },
  readiness: { en: "Readiness", ar: "الجاهزية" },
  note: { en: "Note", ar: "ملاحظة" },
  nominateBtn: { en: "Add successor", ar: "إضافة خليفة" },
  nominated: { en: "Successor added.", ar: "تمت إضافة الخليفة." },
  nominatedBy: { en: "Named by {name} on {date}",
    ar: "سمّاه {name} بتاريخ {date}" },
  rating: { en: "Latest appraisal: {word}",
    ar: "آخر تقييم أداء: {word}" },
  noRating: { en: "No appraisal rating yet",
    ar: "لا يوجد تقييم أداء بعد" },
  grade: { en: "Grade {code}", ar: "الدرجة {code}" },
  change: { en: "Update", ar: "تحديث" },
  withdraw: { en: "Withdraw", ar: "سحب" },
  withdrawWhy: { en: "Reason for withdrawing", ar: "سبب السحب" },
  withdrawn: { en: "Successor withdrawn.", ar: "تم سحب الخليفة." },
  noChange: { en: "Nothing to change.", ar: "لا يوجد ما يُغيَّر." },
  needReason: { en: "Write a reason first.", ar: "اكتب السبب أولًا." },
  refused: { en: "That step is not possible now.",
    ar: "هذه الخطوة غير ممكنة الآن." },
  // Pools
  poolsTitle: { en: "Talent pools", ar: "مجموعات المواهب" },
  poolsLede: { en: "Named groups of people to grow for future roles. " +
    "Add and remove members with a reason; every step can be undone.",
  ar: "مجموعات مسمّاة من الموظفين للتطوير لأدوار مستقبلية. أضف الأعضاء " +
    "وأزلهم مع ذكر السبب، ويمكن التراجع عن كل خطوة." },
  noPools: { en: "No talent pool yet.", ar: "لا توجد مجموعة مواهب بعد." },
  members: { en: "{n} members", ar: "{n} أعضاء" },
  newPool: { en: "Create a pool", ar: "إنشاء مجموعة" },
  poolName: { en: "Pool name", ar: "اسم المجموعة" },
  poolPurpose: { en: "What it is for", ar: "الغرض منها" },
  createPool: { en: "Create pool", ar: "إنشاء المجموعة" },
  poolMade: { en: "Pool created.", ar: "تم إنشاء المجموعة." },
  poolsBack: { en: "Talent pools", ar: "مجموعات المواهب" },
  noMembers: { en: "Nobody is in this pool.",
    ar: "لا أحد في هذه المجموعة." },
  addMember: { en: "Add a member", ar: "إضافة عضو" },
  addBtn: { en: "Add to pool", ar: "إضافة إلى المجموعة" },
  added: { en: "Member added.", ar: "تمت إضافة العضو." },
  addedBy: { en: "Added by {name} on {date}",
    ar: "أضافه {name} بتاريخ {date}" },
  remove: { en: "Remove", ar: "إزالة" },
  removeWhy: { en: "Reason for removing", ar: "سبب الإزالة" },
  removed: { en: "Member removed.", ar: "تمت إزالة العضو." },
  closePool: { en: "Close this pool", ar: "إغلاق هذه المجموعة" },
  poolClosed: { en: "Pool closed.", ar: "تم إغلاق المجموعة." },
  // Report
  repTitle: { en: "Succession report", ar: "تقرير التعاقب" },
  repLede: { en: "Every critical role with its bench, gaps first.",
    ar: "كل دور حرج مع بدلائه، والفجوات أولًا." },
  repPeriod: { en: "As of {date}", ar: "حتى {date}" },
  repNote: { en: "Gaps come first, then thin benches, then by risk. " +
    "Select a role to open it. The bench rule is explained from the " +
    "button above. No pay is shown.",
  ar: "الفجوات أولًا ثم البدلاء الضعفاء ثم حسب الخطر. اختر دورًا لفتحه. " +
    "قاعدة قوة البدلاء موضحة من الزر أعلاه. لا يظهر أي راتب." },
  repExplain: { en: "How bench strength is worked out",
    ar: "كيف تُحسب قوة البدلاء" },
  score: { en: "Score", ar: "الدرجة" },
  total: { en: "Total", ar: "المجموع" },
  // Person
  personTitle: { en: "Succession view of {name}",
    ar: "عرض التعاقب لـ {name}" },
  personLede: { en: "The roles this person is named as a successor " +
    "for, and the pools they are in. Visible to HR and the General " +
    "manager only, never to the person.",
  ar: "الأدوار التي سُمّي هذا الموظف خليفة لها والمجموعات التي ينتمي " +
    "إليها. تراها الموارد البشرية والمدير العام فقط، ولا يراها الموظف." },
  noRolesFor: { en: "Not named as a successor for any role.",
    ar: "لم يُسمَّ خليفة لأي دور." },
  noPoolsFor: { en: "Not in any pool.", ar: "ليس في أي مجموعة." },
  // Drawer
  dTitle: { en: "How bench strength is worked out",
    ar: "كيف تُحسب قوة البدلاء" },
  dLede: { en: "Only successors who are named count. Each adds points " +
    "by readiness; the strength follows the first rule that fits.",
  ar: "يُحتسب فقط الخلفاء المسمَّون. يضيف كل واحد نقاطًا حسب جاهزيته، " +
    "وتتبع القوة أول قاعدة تنطبق." },
  dCounts: { en: "Successors named", ar: "الخلفاء المسمَّون" },
  dPoints: { en: "{n} x {p} points = {t}", ar: "{n} × {p} نقاط = {t}" },
  dScore: { en: "Score: {n} points", ar: "الدرجة: {n} نقطة" },
  dRules: { en: "The rules", ar: "القواعد" },
  dGap: { en: "Gap: nobody is named.", ar: "فجوة: لا أحد مسمّى." },
  dThin: { en: "Thin: somebody is named, but nobody is ready now and " +
    "fewer than two are ready in 1 to 2 years (3+ years or emergency " +
    "cover only).",
  ar: "ضعيف: هناك من سُمّي لكن لا أحد جاهز الآن وأقل من اثنين جاهزان " +
    "خلال سنة إلى سنتين (3 سنوات أو أكثر أو تغطية طارئة فقط)." },
  dCovered: { en: "Covered: one is ready now, or two are ready in 1 " +
    "to 2 years.",
  ar: "مغطّى: واحد جاهز الآن، أو اثنان جاهزان خلال سنة إلى سنتين." },
  dStrong: { en: "Strong: two are ready now, or one is ready now and " +
    "one is ready in 1 to 2 years.",
  ar: "قوي: اثنان جاهزان الآن، أو واحد جاهز الآن وآخر خلال سنة إلى " +
    "سنتين." },
  dHit: { en: "This role: {level}", ar: "هذا الدور: {level}" },
  dClose: { en: "Close", ar: "إغلاق" },
  // Gate and seats
  gateTitle: { en: "Succession and talent pools",
    ar: "التعاقب ومجموعات المواهب" },
  // Audit-free labels of steps
  s_mark: { en: "Role marked critical", ar: "تحديد دور حرج" },
  s_edit: { en: "Critical role changed", ar: "تغيير دور حرج" },
  s_unmark: { en: "Role taken off the list", ar: "إزالة دور من القائمة" },
  s_nominate: { en: "Successor named", ar: "تسمية خليفة" },
  s_ready: { en: "Readiness changed", ar: "تغيير الجاهزية" },
  s_withdraw: { en: "Successor withdrawn", ar: "سحب خليفة" },
  s_pool: { en: "Pool created", ar: "إنشاء مجموعة" },
  s_pool_close: { en: "Pool closed", ar: "إغلاق مجموعة" },
  s_add: { en: "Member added", ar: "إضافة عضو" },
  s_drop: { en: "Member removed", ar: "إزالة عضو" },
  // Appraisal words (the 1 to 5 scale)
  a1: { en: "Needs improvement", ar: "يحتاج إلى تحسين" },
  a2: { en: "Partly meets expectations", ar: "يحقق التوقعات جزئيًا" },
  a3: { en: "Meets expectations", ar: "يحقق التوقعات" },
  a4: { en: "Exceeds expectations", ar: "يتجاوز التوقعات" },
  a5: { en: "Outstanding", ar: "متميز" },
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
