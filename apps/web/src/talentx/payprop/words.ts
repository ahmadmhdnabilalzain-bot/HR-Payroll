// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import { useLocale } from "../../i18n/LocaleProvider";
import type { Lang } from "../../i18n/types";

/**
 * Every word of the pay proposals, English and Arabic side by side
 * (the module owns its text). Decisions are "sign off" and "decline",
 * never "approved". The table is the company's own entry: nothing here
 * claims a market rate or a legal rule, and nothing changes a salary.
 */
export interface Pair { en: string; ar: string }
type Vars = Record<string, string | number>;

export const W = {
  title: { en: "Pay proposals", ar: "مقترحات الأجر" },
  lede: { en: "A proposed revision for each person, worked out from the " +
    "rating that stands after calibration and the company's own table. " +
    "HR prepares, the General manager signs off or declines, HR books " +
    "it. Booking hands a proposal to HR for the revision screens. It " +
    "never changes a salary.",
  ar: "مقترح تعديل لكل شخص، محسوب من التقييم المعتمد بعد المعايرة " +
    "ومن جدول الشركة نفسها. تُعدّه الموارد البشرية ويوقّعه المدير العام " +
    "أو يرفضه ثم تحجزه الموارد البشرية. الحجز يسلّم المقترح للموارد " +
    "البشرية لشاشات المراجعات. لا يغيّر أي راتب." },
  cycle: { en: "Appraisal cycle", ar: "دورة التقييم" },
  none: { en: "No rating stands after calibration yet.",
    ar: "لا يوجد تقييم معتمد بعد المعايرة." },
  person: { en: "Person", ar: "الشخص" },
  rating: { en: "Rating", ar: "التقييم" },
  basic: { en: "Current basic", ar: "الأساسي الحالي" },
  percent: { en: "Proposed percent", ar: "النسبة المقترحة" },
  newBasic: { en: "Proposed basic", ar: "الأساسي المقترح" },
  diff: { en: "Difference", ar: "الفرق" },
  status: { en: "Step", ar: "الخطوة" },
  budget: { en: "Budget", ar: "الميزانية" },
  poolBar: { en: "{used} of {pool} used", ar: "المستخدم {used} من {pool}" },
  poolSeed: { en: "A starting figure, not yet entered by the General " +
    "manager.", ar: "رقم مبدئي لم يدخله المدير العام بعد." },
  overPool: { en: "Over the pool", ar: "فوق الميزانية" },
  overHelp: { en: "Over the pool. Trim the percent, or the General " +
    "manager raises the pool, before it goes for sign-off.",
  ar: "فوق الميزانية. خفّض النسبة أو يرفع المدير العام الميزانية قبل " +
    "إرسالها للتوقيع." },
  "st.open": { en: "Not prepared", ar: "غير معدّ" },
  "st.draft": { en: "Prepared by HR", ar: "أعدّته الموارد البشرية" },
  "st.waiting": { en: "Waiting for sign-off", ar: "بانتظار التوقيع" },
  "st.signed": { en: "Signed off", ar: "تم التوقيع" },
  "st.declined": { en: "Declined", ar: "مرفوض" },
  "st.booked": { en: "Handed to HR", ar: "سُلّم للموارد البشرية" },
  prepare: { en: "Prepare", ar: "إعداد" },
  reprepare: { en: "Prepare again", ar: "إعداد من جديد" },
  adjust: { en: "Change the percent", ar: "تغيير النسبة" },
  pctLabel: { en: "Percent (for example 4 or 4.5)",
    ar: "النسبة (مثلا 4 أو 4.5)" },
  reasonLabel: { en: "Why this percent, in a few words",
    ar: "سبب هذه النسبة بكلمات قليلة" },
  save: { en: "Save the proposal", ar: "حفظ المقترح" },
  cancel: { en: "Cancel", ar: "إلغاء" },
  unprepare: { en: "Take back", ar: "تراجع" },
  submit: { en: "Send for sign-off", ar: "إرسال للتوقيع" },
  unsubmit: { en: "Take back from sign-off", ar: "سحب من التوقيع" },
  signOff: { en: "Sign off", ar: "توقيع" },
  decline: { en: "Decline", ar: "رفض" },
  declineTitle: { en: "Decline this pay proposal",
    ar: "رفض مقترح الأداء هذا" },
  undecide: { en: "Take back the decision", ar: "تراجع عن القرار" },
  book: { en: "Book as a revision proposal", ar: "حجز كمقترح مراجعة" },
  unbook: { en: "Take back the booking", ar: "تراجع عن الحجز" },
  commentLabel: { en: "Line manager's comment (optional)",
    ar: "تعليق المدير المباشر (اختياري)" },
  commentSave: { en: "Record the comment", ar: "تسجيل التعليق" },
  commentFrom: { en: "Comment from {name}", ar: "تعليق من {name}" },
  uncomment: { en: "Remove the comment", ar: "حذف التعليق" },
  chain: { en: "Chain", ar: "السلسلة" },
  "ch.hr": { en: "Prepared by {name}, {date}",
    ar: "أعدّه {name}، {date}" },
  "ch.sent": { en: "Sent for sign-off by {name}, {date}",
    ar: "أرسله {name} للتوقيع، {date}" },
  "ch.signed": { en: "Signed off by {name}, {date}",
    ar: "وقّعه {name}، {date}" },
  "ch.declined": { en: "Declined by {name}, {date}",
    ar: "رفضه {name}، {date}" },
  "ch.booked": { en: "Handed to HR by {name}, {date}",
    ar: "سلّمه {name} للموارد البشرية، {date}" },
  "ch.none": { en: "Nothing done yet.", ar: "لم يتم شيء بعد." },
  handoff: { en: "A revision proposal was handed to HR. Open the " +
    "revision screens to enter a revision there. No salary was changed.",
  ar: "سُلّم مقترح مراجعة للموارد البشرية. افتح شاشات المراجعات لإدخال " +
    "مراجعة هناك. لم يتغير أي راتب." },
  revisions: { en: "Open the revision screens",
    ar: "افتح شاشات المراجعات" },
  explain: { en: "How it is worked out", ar: "كيف حُسب" },
  poolExplain: { en: "How the pool is used", ar: "كيف تُستخدم الميزانية" },
  "x.basic": { en: "Current basic from the roster",
    ar: "الأساسي الحالي من القائمة" },
  "x.rating": { en: "Rating that stands after calibration",
    ar: "التقييم المعتمد بعد المعايرة" },
  "x.band": { en: "The table's range for this rating",
    ar: "نطاق الجدول لهذا التقييم" },
  "x.pct": { en: "Percent proposed", ar: "النسبة المقترحة" },
  "x.inc": { en: "Increase: basic times percent, to the fils, half up",
    ar: "الزيادة: الأساسي مضروبا في النسبة، لأقرب فلس بالتقريب للأعلى" },
  "x.new": { en: "Proposed basic: current basic plus increase",
    ar: "الأساسي المقترح: الأساسي الحالي زائد الزيادة" },
  "x.reason": { en: "Reason given", ar: "السبب المذكور" },
  "x.pool": { en: "Pool", ar: "الميزانية" },
  "x.sum": { en: "Sum of the increases counted", ar: "مجموع الزيادات" },
  "x.left": { en: "Left in the pool", ar: "المتبقي في الميزانية" },
  "x.running": { en: "Running total", ar: "المجموع الجاري" },
  "x.order": { en: "Proposals count in the order HR prepared them. A " +
    "declined one does not count.",
  ar: "تُحتسب المقترحات بترتيب إعدادها. المرفوض لا يُحتسب." },
  tableTitle: { en: "Rating-to-percent table", ar: "جدول التقييم والنسبة" },
  tableLede: { en: "The company's own table: each rating gets a range " +
    "of percent and a starting figure. The figures shown first are " +
    "placeholders for the company to edit. They are not a market rate " +
    "and not a legal rule.",
  ar: "جدول الشركة نفسها: لكل تقييم نطاق نسبة ورقم ابتدائي. الأرقام " +
    "الأولى أمثلة مؤقتة لتعدّلها الشركة. ليست معدل سوق وليست حكما " +
    "قانونيا." },
  min: { en: "From (%)", ar: "من (%)" },
  max: { en: "To (%)", ar: "إلى (%)" },
  start: { en: "Starting (%)", ar: "الابتدائية (%)" },
  saveTable: { en: "Save the table", ar: "حفظ الجدول" },
  tableBad: { en: "Each figure must be a percent from 0 to 50 with at " +
    "most two decimals, and from, starting and to must be in order.",
  ar: "يجب أن تكون كل قيمة نسبة من 0 إلى 50 بخانتين عشريتين على الأكثر، " +
    "وأن يكون ترتيب من والابتدائية وإلى صحيحا." },
  tableSaved: { en: "Table saved.", ar: "تم حفظ الجدول." },
  poolTitle: { en: "Budget pool", ar: "ميزانية المقترحات" },
  poolLede: { en: "The most the increases of a cycle may add to the " +
    "monthly basics, in AED. Only the General manager sets it.",
  ar: "أقصى ما يمكن أن تضيفه زيادات الدورة إلى الرواتب الأساسية " +
    "الشهرية بالدرهم. يحدده المدير العام فقط." },
  poolLabel: { en: "Pool in AED a month",
    ar: "الميزانية بالدرهم شهريا" },
  poolSave: { en: "Set the pool", ar: "تحديد الميزانية" },
  poolBad: { en: "Enter an amount in dirhams, more than zero.",
    ar: "أدخل مبلغا بالدرهم أكبر من صفر." },
  poolSaved: { en: "Pool set.", ar: "تم تحديد الميزانية." },
  gmOnly: { en: "Only the General manager sets the pool.",
    ar: "المدير العام فقط يحدد الميزانية." },
  log: { en: "Changes", ar: "التغييرات" },
  "log.table": { en: "Table changed by {name}, {date}",
    ar: "غيّر {name} الجدول، {date}" },
  "log.pool": { en: "Pool set by {name}, {date}",
    ar: "حدد {name} الميزانية، {date}" },
  undone: { en: "taken back", ar: "تم التراجع" },
  undo: { en: "Undo", ar: "تراجع" },
  reportTitle: { en: "Pay proposal report", ar: "تقرير مقترحات الأجر" },
  sources: { en: "Sample ratings and basics from the demo company. The " +
    "table is the company's own entry.",
  ar: "تقييمات ورواتب أساسية تجريبية من شركة العرض. الجدول من إدخال " +
    "الشركة." },
  total: { en: "Total", ar: "المجموع" },
  count: { en: "People", ar: "الأشخاص" },
  toast: { en: "Done.", ar: "تم." },
  needReason: { en: "Give a reason when the percent is not the table's " +
    "starting figure.",
  ar: "اذكر سببا عندما لا تكون النسبة هي الرقم الابتدائي للجدول." },
  outside: { en: "The percent must stay inside the table's range for " +
    "this rating.", ar: "يجب أن تبقى النسبة ضمن نطاق الجدول لهذا التقييم." },
  badPct: { en: "Enter a percent such as 4 or 4.5.",
    ar: "أدخل نسبة مثل 4 أو 4.5." },
} satisfies Record<string, Pair>;

export type WordKey = keyof typeof W;

export const sayIn = (lang: Lang) =>
  (k: WordKey, v: Vars = {}): string =>
    W[k][lang].replace(/\{(\w+)\}/g, (all, n: string) =>
      v[n] === undefined ? all : String(v[n]));

export const useSay = () => sayIn(useLocale().lang);
