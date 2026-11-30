import { useLocale } from "../../i18n/LocaleProvider";

/**
 * Every word of the shell modes (focus tunnel, undo history, context
 * pill), in English and Arabic, here and not in the shared catalogue.
 * Decisions are "sign off", "book" and "decline", never "approved".
 * The pill's rules are plain lookups on the page and the seat: no
 * prediction, and nothing here claims a step is lawful or accepted by
 * any authority.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
export const EN = {
  "focus.enter": "Focus",
  "focus.enterHelp": "Focus on this page: fold away the side menu, the " +
    "top bar and the tabs",
  "focus.bar": "Focus mode",
  "focus.leave": "Leave focus",
  "focus.hint": "Esc leaves focus",
  "focus.cmd": "Focus on this page",
  "focus.cmdLeave": "Leave focus mode",
  "focus.lang": "Switch language",
  "focus.arabic": "العربية",
  "focus.english": "English",
  "focus.keys": "Shortcut: Alt+Shift+F",
  "undo.menu": "Undo history",
  "undo.cmd": "Open the undo history",
  "undo.title": "Undo history",
  "undo.lede": "What you did in this session, in plain words. Select " +
    "several and roll them back together.",
  "undo.none": "Nothing to undo yet. The steps you take will be listed " +
    "here.",
  "undo.you": "You",
  "undo.agoNow": "just now",
  "undo.agoMin": "{n} min ago",
  "undo.agoHour": "{n} h ago",
  "undo.agoEarlier": "earlier in this session",
  "undo.select": "Select: {what}",
  "undo.cannot": "Cannot be undone: {why}",
  "undo.undone": "Already undone",
  "undo.roll": "Roll back selected ({n})",
  "undo.pick": "Select the steps to roll back",
  "undo.confirmTitle": "Roll back {n} steps?",
  "undo.confirmBody": "They are undone newest first. Each one is " +
    "written to the audit trail, and so is the batch.",
  "undo.confirmGo": "Roll back",
  "undo.confirmKeep": "Keep them",
  "undo.result": "Rolled back {n} of {total}.",
  "undo.resultSkipped": "{n} could not be rolled back and was left as " +
    "it was.",
  "undo.rule": "Rule: a step can be rolled back when the page it was " +
    "made on has an undo for it and nothing later has changed it.",
  "why.file": "the pay file has been issued, so a change now goes " +
    "through a rectification",
  "why.noway": "this step has no way back recorded here; use the page " +
    "where you made it",
  "why.undo": "this was itself an undo",
  "why.value": "the earlier value is not kept",
  "why.readonly": "this view is read only",
  "pill.open": "Suggested next steps",
  "pill.title": "Suggested next steps",
  "pill.context": "You are on: {page}",
  "pill.dismiss": "Dismiss suggestions",
  "pill.show": "Show suggestions",
  "pill.note": "Rule-based, from this page and your seat. Not a " +
    "prediction.",
  "pill.why": "Why this: {rule}",
  "pill.keys": "Shortcut: Alt+Shift+P",
  "pill.cmd": "Show suggested next steps",
  "page.home": "Home",
  "page.pay-run": "Pay run",
  "page.settlements": "Final settlements",
  "page.people": "People",
  "page.time-off": "Time off",
  "page.me": "My pages",
  "page.reports": "Reports",
  "page.setup": "Setup",
  "page.other": "this page",
  "act.runs": "Open past runs",
  "act.settlements": "Open final settlements",
  "act.run": "Open the pay run",
  "act.audit": "Open the audit trail",
  "act.tasks": "Open your tasks",
  "act.people": "Open people",
  "act.timeOff": "Open time off",
  "act.me": "Open my pages",
  "act.loans": "Open loan requests",
  "act.setup": "Open setup",
  "act.home": "Back to Home",
  "rule.pay-run": "On the pay run, an HR or General Manager seat is " +
    "offered past runs, final settlements and the audit trail.",
  "rule.settlements": "On final settlements, an HR or General Manager " +
    "seat is offered the pay run, loan requests and the audit trail.",
  "rule.home-company": "On Home, an HR or General Manager seat is " +
    "offered the pay run, tasks and people.",
  "rule.home-staff": "On Home, a manager or employee seat is offered " +
    "tasks, time off and its own pages.",
  "rule.people": "On People, an HR or General Manager seat is offered " +
    "time off, the pay run and the audit trail.",
  "rule.time-off": "On Time off, any seat is offered tasks and Home.",
  "rule.it": "An IT seat is offered setup and the audit trail on any " +
    "page. IT sees no pay.",
  "rule.any": "On any other page, every seat is offered Home and " +
    "tasks.",
};

export const AR: Record<keyof typeof EN, string> = {
  "focus.enter": "تركيز",
  "focus.enterHelp": "ركّز على هذه الصفحة: تُطوى القائمة الجانبية " +
    "والشريط العلوي والتبويبات",
  "focus.bar": "وضع التركيز",
  "focus.leave": "الخروج من التركيز",
  "focus.hint": "مفتاح Esc يخرج من التركيز",
  "focus.cmd": "التركيز على هذه الصفحة",
  "focus.cmdLeave": "الخروج من وضع التركيز",
  "focus.lang": "تبديل اللغة",
  "focus.arabic": "العربية",
  "focus.english": "English",
  "focus.keys": "الاختصار: Alt+Shift+F",
  "undo.menu": "سجل التراجع",
  "undo.cmd": "فتح سجل التراجع",
  "undo.title": "سجل التراجع",
  "undo.lede": "ما فعلته في هذه الجلسة بكلمات واضحة. اختر عدة خطوات " +
    "وتراجع عنها معًا.",
  "undo.none": "لا شيء للتراجع عنه بعد. ستظهر خطواتك هنا.",
  "undo.you": "أنت",
  "undo.agoNow": "الآن",
  "undo.agoMin": "قبل {n} دقيقة",
  "undo.agoHour": "قبل {n} ساعة",
  "undo.agoEarlier": "في وقت سابق من هذه الجلسة",
  "undo.select": "اختر: {what}",
  "undo.cannot": "لا يمكن التراجع: {why}",
  "undo.undone": "تم التراجع عنه",
  "undo.roll": "تراجع عن المحدد ({n})",
  "undo.pick": "اختر الخطوات للتراجع عنها",
  "undo.confirmTitle": "التراجع عن {n} خطوات؟",
  "undo.confirmBody": "يُتراجع عنها من الأحدث إلى الأقدم. تُكتب كل خطوة " +
    "في سجل التدقيق، وكذلك الدفعة كلها.",
  "undo.confirmGo": "تراجع",
  "undo.confirmKeep": "أبقِها",
  "undo.result": "تم التراجع عن {n} من {total}.",
  "undo.resultSkipped": "تعذّر التراجع عن {n} وبقيت كما كانت.",
  "undo.rule": "القاعدة: يمكن التراجع عن خطوة إذا كان في صفحتها تراجع " +
    "لها ولم يغيّرها شيء بعدها.",
  "why.file": "صدر ملف الرواتب، فأي تغيير الآن يتم بتصحيح",
  "why.noway": "لا طريق للعودة مسجّل لهذه الخطوة هنا؛ استخدم الصفحة " +
    "التي أجريتها فيها",
  "why.undo": "كانت هذه تراجعًا بحد ذاتها",
  "why.value": "القيمة السابقة غير محفوظة",
  "why.readonly": "هذا العرض للقراءة فقط",
  "pill.open": "الخطوات المقترحة",
  "pill.title": "الخطوات المقترحة",
  "pill.context": "أنت في: {page}",
  "pill.dismiss": "إخفاء الاقتراحات",
  "pill.show": "إظهار الاقتراحات",
  "pill.note": "مبنية على قواعد من هذه الصفحة ومقعدك. ليست تنبؤًا.",
  "pill.why": "لماذا هذا: {rule}",
  "pill.keys": "الاختصار: Alt+Shift+P",
  "pill.cmd": "إظهار الخطوات المقترحة",
  "page.home": "الرئيسية",
  "page.pay-run": "دورة الرواتب",
  "page.settlements": "التسويات النهائية",
  "page.people": "الموظفون",
  "page.time-off": "الإجازات",
  "page.me": "صفحاتي",
  "page.reports": "التقارير",
  "page.setup": "الإعدادات",
  "page.other": "هذه الصفحة",
  "act.runs": "افتح الدورات السابقة",
  "act.settlements": "افتح التسويات النهائية",
  "act.run": "افتح دورة الرواتب",
  "act.audit": "افتح سجل التدقيق",
  "act.tasks": "افتح مهامك",
  "act.people": "افتح الموظفين",
  "act.timeOff": "افتح الإجازات",
  "act.me": "افتح صفحاتي",
  "act.loans": "افتح طلبات القروض",
  "act.setup": "افتح الإعدادات",
  "act.home": "العودة إلى الرئيسية",
  "rule.pay-run": "في دورة الرواتب يُعرض على مقعد الموارد البشرية أو " +
    "المدير العام الدورات السابقة والتسويات النهائية وسجل التدقيق.",
  "rule.settlements": "في التسويات النهائية يُعرض على مقعد الموارد " +
    "البشرية أو المدير العام دورة الرواتب وطلبات القروض وسجل التدقيق.",
  "rule.home-company": "في الرئيسية يُعرض على مقعد الموارد البشرية أو " +
    "المدير العام دورة الرواتب والمهام والموظفون.",
  "rule.home-staff": "في الرئيسية يُعرض على مقعد المدير أو الموظف " +
    "المهام والإجازات وصفحاته.",
  "rule.people": "في صفحة الموظفين يُعرض على مقعد الموارد البشرية أو " +
    "المدير العام الإجازات ودورة الرواتب وسجل التدقيق.",
  "rule.time-off": "في الإجازات يُعرض على كل مقعد المهام والرئيسية.",
  "rule.it": "يُعرض على مقعد تقنية المعلومات الإعدادات وسجل التدقيق في " +
    "أي صفحة. لا يرى هذا المقعد الرواتب.",
  "rule.any": "في أي صفحة أخرى يُعرض على كل مقعد الرئيسية والمهام.",
};

type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill(((lang === "ar" ? AR : EN) as Record<string, string>)[k] ?? k, v);

export function useWords(): Say {
  return sayIn(useLocale().lang);
}
