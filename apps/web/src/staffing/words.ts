// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude.
import type { Lang } from "../i18n/types";

type Say = Record<Lang, string>;
const w = (en: string, ar: string): Say => ({ en, ar });

/** The words of the staffing pages, English and Arabic side by side
 * (same {placeholders}). */
export const WORDS = {
  title: w("Staffing", "التوظيف بالحد الأدنى"),
  lede: w("Days when fewer people are at work than the minimum you set, " +
    "worked out from the roster and booked leave.",
  "الأيام التي يقل فيها عدد العاملين عن الحد الأدنى الذي حددته، " +
    "محسوبة من الجدول والإجازات المحجوزة."),
  offTitle: w("Staffing checks are off", "فحوص التوظيف متوقفة"),
  offBody: w("Switch them on in Setup, then set a minimum for each " +
    "department.", "شغّلها من الإعدادات، ثم حدد حدًا أدنى لكل قسم."),
  offLink: w("Open staffing setup", "افتح إعدادات التوظيف"),
  month: w("Month", "الشهر"),
  prev: w("Previous month", "الشهر السابق"),
  next: w("Next month", "الشهر التالي"),
  none: w("Every day in {month} is at or above its minimum.",
    "كل يوم في {month} عند الحد الأدنى أو فوقه."),
  count: w("{count} days below the minimum in {month}",
    "{count} أيام أقل من الحد الأدنى في {month}"),
  line: w("{dept}: {available} of {minimum} at work, short by {short}",
    "{dept}: {available} من {minimum} في العمل، والنقص {short}"),
  lineRole: w("{dept}, {role}: {available} of {minimum} at work, " +
    "short by {short}", "{dept}، {role}: {available} من {minimum} في " +
    "العمل، والنقص {short}"),
  why: w("Why this day", "لماذا هذا اليوم"),
  rules: w("Rules used", "القواعد المستخدمة"),
  ruleDept: w("At least {minimum} at work in {dept}.",
    "على الأقل {minimum} في العمل في {dept}."),
  ruleRole: w("At least {minimum} {role} at work in {dept}.",
    "على الأقل {minimum} بدور {role} في العمل في {dept}."),
  ruleSaved: w("Version {n} of the minimums, saved on {on}.",
    "الإصدار {n} من الحدود الدنيا، حُفظ في {on}."),
  sum: w("{rostered} rostered, {off} on leave, {available} at work.",
    "{rostered} في الجدول، {off} في إجازة، {available} في العمل."),
  onLeave: w("On leave", "في إجازة"),
  rostered: w("Rostered", "في الجدول"),
  nobody: w("Nobody.", "لا أحد."),
  never: w("A flag is a warning for people to look at. It never stops " +
    "a request or changes pay.", "العلامة تنبيه للمراجعة. لا توقف طلبًا " +
    "ولا تغيّر الراتب."),
  close: w("Close", "إغلاق"),
  outside: w("Staffing is for HR, the general manager and managers.",
    "هذه الصفحة للموارد البشرية والمدير العام والمديرين."),
  ownDept: w("Showing your own department only.",
    "يظهر قسمك فقط."),
  setTitle: w("Staffing minimums", "الحد الأدنى للتوظيف"),
  setLede: w("How many people must be at work. A change is saved as a " +
    "new version; earlier versions are kept.", "كم شخصًا يجب أن يكون في " +
    "العمل. يُحفظ كل تغيير كإصدار جديد وتبقى الإصدارات السابقة."),
  switchOn: w("Check staffing minimums", "افحص الحد الأدنى للتوظيف"),
  switchHelp: w("While off, no day is flagged and nothing else in the app " +
    "changes.", "أثناء الإيقاف لا يُعلَّم أي يوم ولا يتغير شيء آخر في " +
    "التطبيق."),
  dept: w("Department", "القسم"),
  role: w("Role", "الدور"),
  anyRole: w("Whole department", "القسم كله"),
  min: w("Minimum at work", "الحد الأدنى في العمل"),
  add: w("Add a minimum", "أضف حدًا أدنى"),
  remove: w("Remove", "احذف"),
  save: w("Save version", "احفظ الإصدار"),
  saved: w("Saved.", "تم الحفظ."),
  noVersion: w("The first save makes version 1.", "أول حفظ ينشئ الإصدار 1."),
  version: w("Version {n} saved on {on}.", "الإصدار {n} حُفظ في {on}."),
  rowsNone: w("The minimums you add are listed here.",
    "تُدرج هنا الحدود الدنيا التي تضيفها."),
  deptsHead: w("Departments", "الأقسام"),
  deptNoMin: w("{dept}: {n} on the roster, no minimum set",
    "{dept}: {n} في الجدول، لم يُحدد حد أدنى"),
  deptMin: w("{dept}: {n} on the roster, at least {minimum} at work",
    "{dept}: {n} في الجدول، على الأقل {minimum} في العمل"),
  openScreen: w("Open the staffing screen", "افتح شاشة التوظيف"),
  warnHead: w("This leave would leave {dept} short on {count} days.",
    "هذه الإجازة ستترك {dept} ناقصًا في {count} أيام."),
} as const satisfies Record<string, Say>;

export type WordKey = keyof typeof WORDS;

/** One word in a language, its {placeholders} filled. */
export function say(lang: Lang, key: WordKey,
  vars: Record<string, string | number> = {}): string {
  return WORDS[key][lang].replace(/\{(\w+)\}/g, (all, name: string) =>
    vars[name] === undefined ? all : String(vars[name]));
}
