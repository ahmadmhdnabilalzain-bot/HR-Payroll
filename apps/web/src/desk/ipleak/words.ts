import { useLocale } from "../../i18n/LocaleProvider";

/**
 * Every word of the leaver checklist, English and Arabic, with the same
 * {placeholders}. Company systems only: the words never promise to read
 * a personal account, and the log step is a person's mark. Decisions
 * are "mark done" and "book", never "approved".
 */
// NEEDS NATIVE REVIEW: the Arabic is authored by Claude.
export const EN: Record<string, string> = {
  "page.title": "Leaver checklist for company information",
  "page.lede": "For each leaver: the company's own systems to close, " +
    "the logs to check, what to return and hand over, and credentials " +
    "to rotate. A person marks each step.",
  "state.open": "{n} steps open",
  "state.done": "Every step done",
  "warn": "Company systems only. Nothing here reads a personal " +
    "account, personal email, messages, files or browsing, and the " +
    "product reads no logs: the log step is a manual mark by IT or HR, " +
    "with a date.",
  "it.note": "You see the system steps only. The contract and the " +
    "handover are HR's.",
  "strip.leavers": "Leaving or recently left",
  "strip.open": "Steps open",
  "strip.late": "Steps past due",
  "strip.clear": "Leavers with every step done",
  "btn.why": "Why these figures",
  "btn.dates": "Why these dates for {name}",
  "btn.mark": "Mark done: {step}",
  "btn.checked": "Mark {system} log checked",
  "btn.all": "Mark all {n} access steps done",
  "btn.handover": "Book the handover task",
  "toast.done": "Marked done.",
  "toast.checked": "Marked checked.",
  "toast.all": "{n} marked done.",
  "toast.handover": "Handover task booked.",
  "group.contract": "Contract",
  "group.handover": "Handover",
  "group.revoke": "Access to close",
  "group.devices": "Devices and documents",
  "group.rotate": "Credentials",
  "group.logcheck": "Company systems to check (last {days} days)",
  "step.revoke": "Close access to {system}",
  "step.logcheck": "Check the access log of {system}",
  "step.devices": "Return company devices and documents",
  "step.handover": "Hand over files to a named owner",
  "step.contract": "Remind the leaver of the confidentiality terms in " +
    "the contract",
  "step.rotate": "Rotate the shared credentials the person knew",
  "step.due": "Due {on}",
  "step.late": "Past due {on}",
  "step.doneOn": "Done {on}",
  "step.viaAccess": "Closed in the access review",
  "step.owner": "Owner: {who}",
  "owner.IT": "IT",
  "owner.HR": "HR",
  "owner.Line manager": "Line manager",
  "meta.last": "{role}. Last working day {on}.",
  "meta.left": "{role}. Left on {on}.",
  "equip": "Equipment IT still shows as held: {list}.",
  "link.resign": "Open the resignation record",
  "link.file": "Open the employee file",
  "handover.booked": "Handover task booked",
  "task.title": "Take over the files of {name}",
  "task.note": "Company files only. Agree the handover list and move " +
    "the shared files to a named owner.",
  "list.label": "Leavers",
  "empty.title": "No one is leaving",
  "empty.why": "No one is leaving or has left in the last {days} days.",
  "basis": "Read from: the leaving list, the staff file, the " +
    "resignation records and IT's record of equipment. The systems are " +
    "the company's own entry: company-owned systems only. Marking a " +
    "step records that a person did it, with the date; this page " +
    "closes nothing, reads no log and monitors no one. The data " +
    "kept here is the leaver's name, role and last day, and who marked " +
    "which step and when.",
  "state.pill.open": "{n} open",
  "state.pill.late": "{n} past due",
  "state.pill.done": "All done",
  "explain.title": "Why these figures",
  "explain.lede": "The inputs, the rule and the arithmetic, line by line.",
  "explain.who": "Who is listed: everyone on the leaving list, anyone " +
    "the staff file shows as left in the last {days} days, and anyone " +
    "with a resignation record that is not withdrawn or declined.",
  "explain.one": "{name}: {done} of {total} steps done, {open} open, " +
    "{late} past due.",
  "explain.open": "Steps open: {sum}, the sum of the open steps above.",
  "explain.late": "Steps past due: {sum}. A step is past due when it " +
    "is open and its due date is before {today}.",
  "explain.clear": "Leavers with every step done: {n} of {leavers}.",
  "explain.basis": "As we read it: a checklist of steps a person marks. " +
    "It is not a finding about anyone.",
  "kind.contract": "Confidentiality reminder",
  "kind.handover": "Handover of files",
  "kind.revoke": "Close access",
  "kind.devices": "Return devices and documents",
  "kind.rotate": "Rotate credentials",
  "kind.logcheck": "Check the access logs",
  "dates.title": "Why these dates for {name}",
  "dates.rule": "Each due date is the last working day plus the days " +
    "set for the step.",
  "dates.line": "{step}: {last} {sign} {n} days = {due}",
  "dates.late": "A step is past due when it is open and its due date " +
    "is before {today}.",
  "sys.mail": "Company email and calendar",
  "sys.files": "Shared drive and documents",
  "sys.vpn": "Remote access (VPN)",
  "sys.apps": "Business applications, including this one",
  "sys.customers": "Customer records",
  "sys.badge": "Door badge and car park",
  "sys.cards": "Company cards and fuel card",
};

export const AR: Record<string, string> = {
  "page.title": "قائمة مراجعة المغادرين لحماية معلومات الشركة",
  "page.lede": "لكل مغادر: أنظمة الشركة التي تُغلق، والسجلات التي " +
    "تُفحص، وما يُعاد ويُسلَّم، وكلمات المرور التي تُغيَّر. يسجّل " +
    "شخص كل خطوة.",
  "state.open": "{n} خطوات مفتوحة",
  "state.done": "اكتملت كل الخطوات",
  "warn": "أنظمة الشركة فقط. لا شيء هنا يقرأ حساباً شخصياً أو " +
    "بريداً شخصياً أو رسائل أو ملفات أو تصفحاً، والمنتج لا يقرأ " +
    "السجلات: خطوة السجل علامة يدوية من تقنية المعلومات أو الموارد " +
    "البشرية مع التاريخ.",
  "it.note": "ترى خطوات الأنظمة فقط. العقد والتسليم من شأن الموارد " +
    "البشرية.",
  "strip.leavers": "مغادرون أو غادروا حديثاً",
  "strip.open": "خطوات مفتوحة",
  "strip.late": "خطوات تجاوزت موعدها",
  "strip.clear": "مغادرون اكتملت خطواتهم",
  "btn.why": "لماذا هذه الأرقام",
  "btn.dates": "لماذا هذه المواعيد لـ {name}",
  "btn.mark": "سجّل الإنجاز: {step}",
  "btn.checked": "سجّل فحص سجل {system}",
  "btn.all": "سجّل إنجاز كل خطوات الصلاحيات ({n})",
  "btn.handover": "احجز مهمة التسليم",
  "toast.done": "سُجّل الإنجاز.",
  "toast.checked": "سُجّل الفحص.",
  "toast.all": "سُجّل إنجاز {n}.",
  "toast.handover": "حُجزت مهمة التسليم.",
  "group.contract": "العقد",
  "group.handover": "التسليم",
  "group.revoke": "صلاحيات تُغلق",
  "group.devices": "الأجهزة والمستندات",
  "group.rotate": "بيانات الدخول",
  "group.logcheck": "أنظمة الشركة التي تُفحص (آخر {days} يوماً)",
  "step.revoke": "أغلق الوصول إلى {system}",
  "step.logcheck": "افحص سجل الوصول في {system}",
  "step.devices": "أعد أجهزة الشركة ومستنداتها",
  "step.handover": "سلّم الملفات إلى مسؤول محدد بالاسم",
  "step.contract": "ذكّر المغادر ببنود السرية في العقد",
  "step.rotate": "غيّر بيانات الدخول المشتركة التي كان يعرفها",
  "step.due": "الموعد {on}",
  "step.late": "تجاوز الموعد {on}",
  "step.doneOn": "أُنجز {on}",
  "step.viaAccess": "أُغلق في مراجعة الصلاحيات",
  "step.owner": "المسؤول: {who}",
  "owner.IT": "تقنية المعلومات",
  "owner.HR": "الموارد البشرية",
  "owner.Line manager": "المدير المباشر",
  "meta.last": "{role}. آخر يوم عمل {on}.",
  "meta.left": "{role}. غادر في {on}.",
  "equip": "معدات ما زالت مسجلة لدى تقنية المعلومات: {list}.",
  "link.resign": "افتح سجل الاستقالة",
  "link.file": "افتح ملف الموظف",
  "handover.booked": "حُجزت مهمة التسليم",
  "task.title": "استلم ملفات {name}",
  "task.note": "ملفات الشركة فقط. اتفقوا على قائمة التسليم وانقلوا " +
    "الملفات المشتركة إلى مسؤول محدد بالاسم.",
  "list.label": "المغادرون",
  "empty.title": "لا أحد يغادر",
  "empty.why": "لا أحد يغادر ولم يغادر أحد خلال آخر {days} يوماً.",
  "basis": "المصدر: قائمة المغادرين وملف الموظفين وسجلات الاستقالة " +
    "وسجل معدات تقنية المعلومات. الأنظمة من إدخال الشركة: أنظمة " +
    "تملكها الشركة فقط. تسجيل الخطوة يحفظ أن شخصاً أنجزها مع التاريخ؛ " +
    "هذه الصفحة لا تغلق شيئاً ولا تقرأ سجلاً ولا تراقب أحداً. المحفوظ " +
    "هنا اسم المغادر ووظيفته وآخر يوم له ومن سجّل أي خطوة ومتى.",
  "state.pill.open": "{n} مفتوحة",
  "state.pill.late": "{n} تجاوزت موعدها",
  "state.pill.done": "اكتمل كل شيء",
  "explain.title": "لماذا هذه الأرقام",
  "explain.lede": "المدخلات والقاعدة والحساب سطراً بسطر.",
  "explain.who": "من يظهر: كل من في قائمة المغادرين، ومن يظهر في ملف " +
    "الموظفين أنه غادر خلال آخر {days} يوماً، ومن له سجل استقالة غير " +
    "مسحوب ولا مرفوض.",
  "explain.one": "{name}: أُنجزت {done} من {total} خطوة، {open} مفتوحة، " +
    "{late} تجاوزت موعدها.",
  "explain.open": "الخطوات المفتوحة: {sum}، مجموع المفتوحة أعلاه.",
  "explain.late": "الخطوات المتجاوزة للموعد: {sum}. تتجاوز الخطوة " +
    "موعدها إذا كانت مفتوحة وموعدها قبل {today}.",
  "explain.clear": "مغادرون اكتملت خطواتهم: {n} من {leavers}.",
  "explain.basis": "كما نقرأها: قائمة خطوات يسجّلها شخص. وهي ليست " +
    "حكماً على أحد.",
  "kind.contract": "تذكير بالسرية",
  "kind.handover": "تسليم الملفات",
  "kind.revoke": "إغلاق الصلاحيات",
  "kind.devices": "إعادة الأجهزة والمستندات",
  "kind.rotate": "تغيير بيانات الدخول",
  "kind.logcheck": "فحص سجلات الوصول",
  "dates.title": "لماذا هذه المواعيد لـ {name}",
  "dates.rule": "موعد كل خطوة هو آخر يوم عمل مضافاً إليه الأيام " +
    "المحددة للخطوة.",
  "dates.line": "{step}: {last} {sign} {n} يوماً = {due}",
  "dates.late": "تتجاوز الخطوة موعدها إذا كانت مفتوحة وموعدها قبل " +
    "{today}.",
  "sys.mail": "البريد والتقويم في الشركة",
  "sys.files": "المجلد المشترك والمستندات",
  "sys.vpn": "الوصول عن بُعد (VPN)",
  "sys.apps": "تطبيقات العمل، ومنها هذا التطبيق",
  "sys.customers": "سجلات العملاء",
  "sys.badge": "بطاقة الباب ومواقف السيارات",
  "sys.cards": "بطاقات الشركة وبطاقة الوقود",
};

type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

/** The module's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}
