// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { resume as en } from "../en/resume";
import type { ArOf } from "../types";

export const resume: ArOf<typeof en> = {
  title: "العودة من إجازة طويلة",
  lede: "الموظفون في إجازة مدتها {n} يومًا تقويميًا أو أكثر، وموعد " +
    "عودتهم المتوقع، وسجل الموارد البشرية للعودة.",
  minLabel: "تبدأ الإجازة الطويلة من، بالأيام التقويمية",
  minHelp: "إعداد تختاره هذه الشركة. إلى أن يُحفظ: 14.",
  save: "حفظ",
  saved: "حُفظ إعداد الإجازة الطويلة",
  noVersion: "أول حفظ ينشئ الإصدار 1.",
  version: "النسخة {n}، حُفظت في {on}",
  none: "يُدرج هنا من هم في إجازة طويلة ومن عادوا منها.",
  colPerson: "الموظف",
  colLeave: "الإجازة",
  colBack: "العودة المتوقعة",
  colStatus: "الحالة",
  leaveDates: "من {from} إلى {to}، {days} يومًا",
  statusAway: "في إجازة",
  statusSeen: "سُجل حضور في {date}: سجّل العودة",
  statusBack: "عاد في {date}",
  statusNotBack: "لم يعد",
  notBack: "لم يعد بعد إجازة طويلة: {n}",
  backOn: "عاد إلى العمل في",
  note: "ملاحظة (اختيارية)",
  confirm: "تسجيل العودة",
  undo: "تراجع",
  confirmed: "سُجلت العودة",
  undone: "أُلغي تسجيل العودة",
  outside: "لا يقرأ هذه الصفحة إلا الموارد البشرية والمدير العام.",
  readOnly: "يقرأ المدير العام، وتسجل الموارد البشرية العودة.",
};

declare module "../types" {
  interface ArCatalogParts { resume: typeof resume }
}
