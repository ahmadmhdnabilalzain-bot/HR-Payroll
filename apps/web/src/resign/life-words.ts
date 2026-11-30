import { useLocale } from "../i18n/LocaleProvider";

/**
 * Words for the leaver steps of a resignation: the checklist, the
 * settlement figure, and an agreed change to the notice. English and
 * Arabic side by side with the same {placeholders}. The Arabic is
 * authored by Claude and needs a native reader.
 */
export const LIFE_EN = {
  tabLeaving: "Leaver checklist",
  tabSettlement: "Settlement",
  openSettlement: "Open the settlement figure",
  listLabel: "Checklist for {name}",
  stepAccepted: "Resignation accepted, last day agreed",
  stepHandover: "Work handed over",
  stepExit: "Exit interview held",
  stepAssets: "Laptop, access card and keys returned",
  stepAccess: "System access closed",
  stepClear: "Loans and advances cleared",
  stepCalc: "Final settlement calculated",
  stepPay: "Final settlement paid",
  stepCert: "Experience certificate issued",
  stepVisa: "Residence visa cancelled",
  ownerHr: "HR",
  ownerIt: "IT",
  ownerFinance: "Finance",
  ownerManager: "Line manager",
  dueOn: "Due {date}",
  doneOn: "Done {date}",
  settleTitle: "Final settlement, worked out",
  settleTotal: "Settlement so far",
  settleGratuity: "End-of-service gratuity",
  settleLeave: "Unused leave pay",
  settleDays: "{days} days of annual leave unused at the last day",
  settleNote: "Notice pay, deductions and other dues are not worked " +
    "out here. HR adds them before it pays.",
  settleNone: "Not worked out: there is no basic pay on file for " +
    "this person.",
  settleNoPay: "You cannot see pay for this person.",
  settleGrade: "Gratuity: {reason}",
  explainTitle: "Settlement for {name}",
  explainSummary: "Gratuity and unused leave pay up to {date}.",
  explainBasic: "Basic salary",
  explainJoined: "Joined",
  explainLast: "Last working day",
  explainLeave: "Unused leave",
  explainRule: "Gratuity and leave pay follow the rule pack, as we " +
    "read it.",
  explainScope: "Based on UAE mainland rules, as we read them",
  changeTitle: "Notice agreed",
  changeNone: "No change to the notice has been agreed.",
  changeShorter: "Agree a shorter notice",
  changeStart: "Change the day notice starts",
  changeUndo: "Take back the agreement",
  changeKind: "What was agreed",
  kindShorter: "A shorter notice",
  kindStart: "A different start day",
  changeLast: "Agreed last working day",
  changeFrom: "Notice starts on",
  changeBy: "Agreed for the company by",
  changeNote: "Note (optional)",
  changeSubmit: "Record the agreement",
  changeRoute: "Recorded by {maker}. The person leaving and {who} agreed.",
  changeToast: "Notice changed: last day {date}",
  changeUndone: "The agreement was taken back",
  changeSummary: "{kind}: {from} to {to}, {days} days. Agreed by {who}.",
  changeBadShorter: "A shorter notice must end before the contract's " +
    "last day, {date}.",
  changeBadOrder: "The last day cannot be before the day notice starts.",
  changeBadDate: "Enter the dates as day, month and year.",
  leftWord: "Left",
  leftLine: "Left on {date}",
} as const;

// NEEDS NATIVE REVIEW
export const LIFE_AR: Record<keyof typeof LIFE_EN, string> = {
  tabLeaving: "قائمة مغادرة الموظف",
  tabSettlement: "التسوية",
  openSettlement: "افتح رقم التسوية",
  listLabel: "قائمة المهام لـ {name}",
  stepAccepted: "قُبلت الاستقالة واتُّفق على آخر يوم",
  stepHandover: "تسليم العمل",
  stepExit: "إجراء مقابلة الخروج",
  stepAssets: "إرجاع الحاسوب وبطاقة الدخول والمفاتيح",
  stepAccess: "إغلاق الدخول إلى الأنظمة",
  stepClear: "تسوية القروض والسلف",
  stepCalc: "احتساب التسوية النهائية",
  stepPay: "دفع التسوية النهائية",
  stepCert: "إصدار شهادة الخبرة",
  stepVisa: "إلغاء إقامة العمل",
  ownerHr: "الموارد البشرية",
  ownerIt: "تقنية المعلومات",
  ownerFinance: "المالية",
  ownerManager: "المدير المباشر",
  dueOn: "الاستحقاق {date}",
  doneOn: "أُنجز {date}",
  settleTitle: "التسوية النهائية، كيف احتُسبت",
  settleTotal: "التسوية حتى الآن",
  settleGratuity: "مكافأة نهاية الخدمة",
  settleLeave: "بدل الإجازة غير المستخدمة",
  settleDays: "{days} يومًا من الإجازة السنوية غير مستخدمة في آخر يوم",
  settleNote: "بدل الإشعار والخصومات والمستحقات الأخرى لا تُحتسب هنا. " +
    "تضيفها الموارد البشرية قبل الدفع.",
  settleNone: "لم تُحتسب: لا يوجد راتب أساسي مسجل لهذا الشخص.",
  settleNoPay: "لا يمكنك الاطلاع على أجر هذا الشخص.",
  settleGrade: "مكافأة نهاية الخدمة: {reason}",
  explainTitle: "التسوية لـ {name}",
  explainSummary: "المكافأة وبدل الإجازة غير المستخدمة حتى {date}.",
  explainBasic: "الراتب الأساسي",
  explainJoined: "تاريخ الالتحاق",
  explainLast: "آخر يوم عمل",
  explainLeave: "الإجازة غير المستخدمة",
  explainRule: "تتبع المكافأة وبدل الإجازة حزمة القواعد، كما نفهمها.",
  explainScope: "بحسب قواعد البر الرئيسي في الإمارات، كما نفهمها",
  changeTitle: "الإشعار المتفق عليه",
  changeNone: "لم يُتفق على أي تغيير في الإشعار.",
  changeShorter: "الاتفاق على إشعار أقصر",
  changeStart: "تغيير يوم بدء الإشعار",
  changeUndo: "سحب الاتفاق",
  changeKind: "ما تم الاتفاق عليه",
  kindShorter: "إشعار أقصر",
  kindStart: "يوم بدء مختلف",
  changeLast: "آخر يوم عمل متفق عليه",
  changeFrom: "يبدأ الإشعار في",
  changeBy: "وافق عن الشركة",
  changeNote: "ملاحظة (اختياري)",
  changeSubmit: "تسجيل الاتفاق",
  changeRoute: "سجّله {maker}. اتفق الموظف المغادر و{who}.",
  changeToast: "تغيّر الإشعار: آخر يوم {date}",
  changeUndone: "سُحب الاتفاق",
  changeSummary: "{kind}: من {from} إلى {to}، {days} يومًا. وافق {who}.",
  changeBadShorter: "يجب أن ينتهي الإشعار الأقصر قبل آخر يوم في العقد، " +
    "{date}.",
  changeBadOrder: "لا يمكن أن يكون آخر يوم قبل يوم بدء الإشعار.",
  changeBadDate: "أدخل التواريخ بصيغة يوم وشهر وسنة.",
  leftWord: "غادر",
  leftLine: "غادر في {date}",
};

export type LifeWords = Record<keyof typeof LIFE_EN, string>;

/** Fill {name} placeholders. */
export function fillW(text: string, v: Record<string, string | number>):
  string {
  return text.replace(/\{(\w+)\}/g, (_m, k: string) => String(v[k] ?? ""));
}

/** The words for the reader's language. */
export function useLife(): LifeWords {
  const { lang } = useLocale();
  return lang === "ar" ? LIFE_AR : LIFE_EN;
}
