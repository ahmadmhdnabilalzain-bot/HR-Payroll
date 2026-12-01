// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Lang } from "../../i18n/types";
import type { PipEvent, PipStatus } from "./state";
import type { SignBlock } from "./rules";

export interface Pair { en: string; ar: string }

export const pick = (p: Pair, lang: Lang): string => p[lang];

/** Fill the {name} style slots of a sentence. */
export const fill = (text: string, v: Record<string, string>): string =>
  text.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");

export const W = {
  title: { en: "Performance improvement plans", ar: "خطط تحسين " +
    "الأداء" },
  lede: { en: "A written plan for one employee. The employee, their line " +
    "manager and HR can see it; the General manager sees all of them.",
  ar: "خطة مكتوبة لموظف واحد. يراها الموظف " +
    "ومديره المباشر والموارد " +
    "البشرية، ويراها المدير العام جميعًا." },
  open: { en: "Open a plan", ar: "فتح خطة" },
  employee: { en: "Employee", ar: "الموظف" },
  reason: { en: "Reason for the plan", ar: "سبب الخطة" },
  start: { en: "Start date", ar: "تاريخ البداية" },
  support: { en: "Support offered", ar: "الدعم المقدم" },
  submitOpen: { en: "Open plan", ar: "فتح الخطة" },
  cancel: { en: "Cancel", ar: "إلغاء" },
  needFields: { en: "Choose an employee, then write the reason and the " +
    "start date.", ar: "اختر موظفًا، ثم اكتب السبب " +
      "وتاريخ البداية." },
  noneToOpen: { en: "Everyone you can open a plan for already has one.",
    ar: "كل من يمكنك فتح خطة له لديه خطة " +
      "بالفعل." },
  none: { en: "No plans to show", ar: "لا توجد خطط لعرضها" },
  noneWhy: { en: "Plans appear here for the people you can see.",
    ar: "تظهر الخطط هنا للأشخاص الذين يمكنك " +
      "رؤيتهم." },
  started: { en: "Started", ar: "بدأت" },
  status: { en: "Status", ar: "الحالة" },
  sectReason: { en: "Reason", ar: "السبب" },
  sectSupport: { en: "Support offered", ar: "الدعم المقدم" },
  sectGoals: { en: "Goals", ar: "الأهداف" },
  sectReviews: { en: "Review meetings", ar: "اجتماعات " +
    "المراجعة" },
  sectReply: { en: "Acknowledgement and " +
    "reply", ar: "الإقرار والرد" },
  sectOutcome: { en: "Outcome and sign-off", ar: "النتيجة " +
    "والتوقيع" },
  sectHistory: { en: "History", ar: "السجل" },
  goalAdd: { en: "Add a goal", ar: "إضافة هدف" },
  goalTitle: { en: "Goal", ar: "الهدف" },
  goalMeasure: { en: "How it is measured", ar: "طريقة القياس" },
  goalDue: { en: "Due by", ar: "الموعد النهائي" },
  goalSave: { en: "Add goal", ar: "إضافة الهدف" },
  goalNone: { en: "No goals yet.", ar: "لا توجد أهداف بعد." },
  revDue: { en: "Due", ar: "الموعد" },
  revHeld: { en: "Held on", ar: "عُقد في" },
  revNote: { en: "Progress note", ar: "ملاحظة التقدم" },
  revSave: { en: "Save review", ar: "حفظ المراجعة" },
  revNotHeld: { en: "Not held yet", ar: "لم تُعقد بعد" },
  revNoNote: { en: "No note.", ar: "لا توجد ملاحظة." },
  ackDo: { en: "I have read this plan", ar: "قرأتُ هذه الخطة" },
  ackDone: { en: "Acknowledged on {date}.", ar: "أُقرّ بها في " +
    "{date}." },
  ackWait: { en: "Not acknowledged yet.", ar: "لم يُقرّ بها " +
    "بعد." },
  replyLabel: { en: "Your written reply", ar: "ردّك الكتابي" },
  replySend: { en: "Send reply", ar: "إرسال الرد" },
  replyDone: { en: "Sent on {date}.", ar: "أُرسل في {date}." },
  replyNone: { en: "No written reply yet.", ar: "لا يوجد رد " +
    "كتابي بعد." },
  outcome: { en: "Outcome", ar: "النتيجة" },
  outcomeNote: { en: "Summary of the outcome", ar: "ملخص النتيجة" },
  outcomeSave: { en: "Record outcome", ar: "تسجيل النتيجة" },
  outcomeNone: { en: "No outcome yet.", ar: "لا توجد نتيجة " +
    "بعد." },
  signManager: { en: "Manager sign-off", ar: "توقيع المدير" },
  signHr: { en: "HR sign-off", ar: "توقيع الموارد البشرية" },
  signDo: { en: "Sign off", ar: "توقيع" },
  signedOn: { en: "Signed by {name} on {date}.",
    ar: "وقّعه {name} في {date}." },
  signWait: { en: "Waiting for this step.", ar: "بانتظار هذه " +
    "الخطوة." },
  by: { en: "by {name} on {date}", ar: "بواسطة {name} في {date}" },
  mine: { en: "This is your plan. You can acknowledge it and send a " +
    "written reply.", ar: "هذه خطتك. يمكنك الإقرار بها " +
      "وإرسال ردّ كتابي." },
  notFound: { en: "This plan is not there, or it is not shown to you.",
    ar: "هذه الخطة غير موجودة، أو أنها غير " +
      "معروضة لك." },
  panelTitle: { en: "Improvement plans", ar: "خطط التحسين" },
  panelOpen: { en: "Open the plan", ar: "فتح الخطة" },
  letterTitle: { en: "Performance improvement plan",
    ar: "خطة تحسين الأداء" },
  pdfPosition: { en: "Position", ar: "المسمى الوظيفي" },
  pdfStart: { en: "Start date", ar: "تاريخ البداية" },
  pdfStatus: { en: "Status", ar: "الحالة" },
  pdfPlanNote: { en: "This letter gives the summary of the plan only.",
    ar: "يعرض هذا الخطاب ملخص الخطة فقط." },
};

export const STATUS: Record<PipStatus, Pair> = {
  open: { en: "In progress", ar: "قيد التنفيذ" },
  "awaiting-signoff": { en: "Outcome waiting for sign-off",
    ar: "النتيجة بانتظار التوقيع" },
  signed: { en: "Signed off", ar: "تم التوقيع" },
};

export const OUTCOME: Record<"met" | "extended" | "not-met", Pair> = {
  met: { en: "Met", ar: "تحقق" },
  extended: { en: "Extended", ar: "تمديد" },
  "not-met": { en: "Not met", ar: "لم يتحقق" },
};

export const SUPPORT: Record<string, Pair> = {
  "one-to-one": { en: "Weekly one-to-one", ar: "لقاء فردي " +
    "أسبوعي" },
  training: { en: "Training", ar: "تدريب" },
  mentor: { en: "A mentor", ar: "مرشد" },
  coaching: { en: "Coaching sessions", ar: "جلسات توجيه" },
  workload: { en: "Changed workload", ar: "تعديل حجم العمل" },
  study: { en: "Time for study", ar: "وقت للدراسة" },
};

export const EVENT: Record<PipEvent, Pair> = {
  open: { en: "Plan opened", ar: "فُتحت الخطة" },
  goal: { en: "Goal added: {detail}", ar: "أُضيف هدف: {detail}" },
  review: { en: "Review recorded for {detail}",
    ar: "سُجّلت مراجعة للموعد {detail}" },
  ack: { en: "Acknowledged by the " +
    "employee", ar: "أقرّ بها الموظف" },
  reply: { en: "Written reply sent", ar: "أُرسل ردّ كتابي" },
  close: { en: "Outcome recorded: {detail}", ar: "سُجّلت " +
    "النتيجة: {detail}" },
  "sign-manager": { en: "Manager signed off", ar: "وقّع المدير" },
  "sign-hr": { en: "HR signed off", ar: "وقّعت الموارد " +
    "البشرية" },
};

export const BLOCK: Record<SignBlock, Pair> = {
  "not-closed": { en: "The outcome must be recorded first.",
    ar: "يجب تسجيل النتيجة أولًا." },
  author: { en: "The person who opened this plan cannot sign it.",
    ar: "من فتح هذه الخطة لا يمكنه توقيعها." },
  again: { en: "This step is already signed.",
    ar: "وُقّعت هذه الخطوة بالفعل." },
  same: { en: "Someone who signed one step cannot sign the other.",
    ar: "من وقّع خطوة لا يمكنه توقيع الأخرى." },
  order: { en: "The manager step comes first.",
    ar: "توقيع المدير يأتي أولًا." },
  "not-allowed": { en: "Your seat cannot sign this step.",
    ar: "دورك لا يمكنه توقيع هذه الخطوة." },
};
