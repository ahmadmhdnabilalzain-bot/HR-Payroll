// NEEDS NATIVE REVIEW: every Arabic line below is authored by Claude.
import { useLocale } from "../i18n/LocaleProvider";
import type { Lang } from "../i18n/types";

/** One string in both languages; `{name}` marks a placeholder. */
interface Pair { en: string; ar: string }
const p = (en: string, ar: string): Pair => ({ en, ar });

export const BEN_WORDS = {
  // NEEDS NATIVE REVIEW
  title: p("Benefits and perks", "المزايا والمنافع"),
  // NEEDS NATIVE REVIEW
  catTitle: p("Catalogue", "كتالوج المزايا"),
  // NEEDS NATIVE REVIEW
  catLede: p("The benefits and perks the company offers, and who may " +
    "have them by grade.",
  "المزايا والمنافع التي تقدمها الشركة، ومن يحق له الحصول عليها حسب " +
    "الدرجة."),
  // NEEDS NATIVE REVIEW
  reportTitle: p("Benefits report", "تقرير المزايا"),
  // NEEDS NATIVE REVIEW
  reportLede: p("What the catalogue costs in {year}. Amounts show only " +
    "where you may see them.",
  "ما تكلفه المزايا في {year}. تظهر المبالغ لمن يحق له رؤيتها فقط."),
  // NEEDS NATIVE REVIEW
  addTitle: p("Add a benefit", "إضافة ميزة"),
  // NEEDS NATIVE REVIEW
  editTitle: p("Change a benefit", "تعديل ميزة"),
  // NEEDS NATIVE REVIEW
  fName: p("Name in English", "الاسم بالإنجليزية"),
  // NEEDS NATIVE REVIEW
  fNameAr: p("Name in Arabic", "الاسم بالعربية"),
  // NEEDS NATIVE REVIEW
  fType: p("Benefit type", "نوع الميزة"),
  // NEEDS NATIVE REVIEW
  fMin: p("Lowest grade", "أدنى درجة"),
  // NEEDS NATIVE REVIEW
  fMax: p("Highest grade", "أعلى درجة"),
  // NEEDS NATIVE REVIEW
  fValue: p("Value in AED, whole or with fils (empty if none)",
    "القيمة بالدرهم، رقماً صحيحاً أو مع الفلس (فارغة إن لم تكن لها قيمة)"),
  // NEEDS NATIVE REVIEW
  fFreq: p("How often", "عدد مرات الصرف"),
  // NEEDS NATIVE REVIEW
  fStart: p("Starts on (YYYY-MM-DD)", "تبدأ في (YYYY-MM-DD)"),
  // NEEDS NATIVE REVIEW
  fEnd: p("Ends on (YYYY-MM-DD, empty if open)",
    "تنتهي في (YYYY-MM-DD، فارغة إن كانت مفتوحة)"),
  // NEEDS NATIVE REVIEW
  save: p("Save benefit", "حفظ الميزة"),
  // NEEDS NATIVE REVIEW
  add: p("Add benefit", "إضافة ميزة"),
  // NEEDS NATIVE REVIEW
  cancel: p("Cancel", "إلغاء"),
  // NEEDS NATIVE REVIEW
  edit: p("Change", "تعديل"),
  // NEEDS NATIVE REVIEW
  end: p("End", "إنهاء"),
  // NEEDS NATIVE REVIEW
  noValue: p("No value", "بلا قيمة"),
  // NEEDS NATIVE REVIEW
  noItems: p("No benefits are in the catalogue yet.",
    "لا توجد مزايا في الكتالوج بعد."),
  // NEEDS NATIVE REVIEW
  type_allowance: p("Allowance", "بدل"),
  // NEEDS NATIVE REVIEW
  type_insurance: p("Insurance", "تأمين"),
  // NEEDS NATIVE REVIEW
  type_leisure: p("Leisure", "ترفيه"),
  // NEEDS NATIVE REVIEW
  type_learning: p("Learning", "تعلّم"),
  // NEEDS NATIVE REVIEW
  type_travel: p("Travel", "سفر"),
  // NEEDS NATIVE REVIEW
  type_other: p("Other", "أخرى"),
  // NEEDS NATIVE REVIEW
  freq_once: p("Once", "مرة واحدة"),
  // NEEDS NATIVE REVIEW
  freq_monthly: p("Monthly", "شهرياً"),
  // NEEDS NATIVE REVIEW
  freq_yearly: p("Yearly", "سنوياً"),
  // NEEDS NATIVE REVIEW
  st_open: p("Open", "مفتوحة"),
  // NEEDS NATIVE REVIEW
  st_ended: p("Ended", "منتهية"),
  // NEEDS NATIVE REVIEW
  err_name: p("Enter the name in English and in Arabic.",
    "أدخل الاسم بالإنجليزية وبالعربية."),
  // NEEDS NATIVE REVIEW
  err_grades: p("Enter whole grades, with the lowest first.",
    "أدخل درجات صحيحة، مع وضع الأدنى أولاً."),
  // NEEDS NATIVE REVIEW
  err_value: p("Enter the value as an amount in AED.",
    "أدخل القيمة كمبلغ بالدرهم."),
  // NEEDS NATIVE REVIEW
  err_dates: p("Enter dates as YYYY-MM-DD. An end date is on or after " +
    "the start.",
  "أدخل التواريخ بصيغة YYYY-MM-DD. يكون تاريخ الانتهاء في يوم البداية " +
    "أو بعده."),
  // NEEDS NATIVE REVIEW
  grades: p("Grades {min} to {max}", "الدرجات من {min} إلى {max}"),
  // NEEDS NATIVE REVIEW
  colName: p("Benefit", "الميزة"),
  // NEEDS NATIVE REVIEW
  colEligible: p("Eligible", "المؤهلون"),
  // NEEDS NATIVE REVIEW
  colRequested: p("Requested", "مطلوبة"),
  // NEEDS NATIVE REVIEW
  colSigned: p("Signed off", "تم التوقيع"),
  // NEEDS NATIVE REVIEW
  colCost: p("Cost this year", "التكلفة هذا العام"),
  // NEEDS NATIVE REVIEW
  total: p("Total", "المجموع"),
  // NEEDS NATIVE REVIEW
  whyFigure: p("Why this figure: each cost is the value of a benefit " +
    "times the months or years it runs in {year}. Only signed-off and " +
    "ended benefits count. Each count is the number of people with it. " +
    "The total is the sum of the rows.",
  "لماذا هذا الرقم: كل تكلفة هي قيمة الميزة مضروبة في عدد الأشهر أو " +
    "السنوات التي تسري فيها في {year}. تُحتسب المزايا الموقعة والمنتهية " +
    "فقط. كل عدد هو عدد الأشخاص الذين لديهم الميزة. المجموع هو مجموع " +
    "الصفوف."),
  // NEEDS NATIVE REVIEW
  tabBenefits: p("Benefits", "المزايا"),
  // NEEDS NATIVE REVIEW
  pbTitle: p("Benefits and perks", "المزايا والمنافع"),
  // NEEDS NATIVE REVIEW
  pbLede: p("Requests, sign-offs and what this person's benefits cost " +
    "this year.",
  "الطلبات والتوقيعات وتكلفة مزايا هذا الشخص هذا العام."),
  // NEEDS NATIVE REVIEW
  pbNoGrade: p("No grade is on record for this person, so no benefit " +
    "applies.",
  "لا توجد درجة مسجلة لهذا الشخص، لذلك لا تنطبق أي ميزة."),
  // NEEDS NATIVE REVIEW
  pbOnRecord: p("On record", "المسجل"),
  // NEEDS NATIVE REVIEW
  pbNone: p("No benefits are on record for this person.",
    "لا توجد مزايا مسجلة لهذا الشخص."),
  // NEEDS NATIVE REVIEW
  pbAvailable: p("Open to request at this grade",
    "متاح للطلب في هذه الدرجة"),
  // NEEDS NATIVE REVIEW
  pbNoneOpen: p("Nothing is open to request at this grade.",
    "لا توجد ميزة متاحة للطلب في هذه الدرجة."),
  // NEEDS NATIVE REVIEW
  pbRequest: p("Request", "طلب"),
  // NEEDS NATIVE REVIEW
  pbSignOff: p("Sign off", "توقيع"),
  // NEEDS NATIVE REVIEW
  pbDecline: p("Decline", "رفض"),
  // NEEDS NATIVE REVIEW
  pbEndRecord: p("End benefit", "إنهاء الميزة"),
  // NEEDS NATIVE REVIEW
  pbTotal: p("Total this year", "المجموع هذا العام"),
  // NEEDS NATIVE REVIEW
  stRequested: p("Requested", "مطلوبة"),
  // NEEDS NATIVE REVIEW
  stSigned: p("Signed off", "تم التوقيع"),
  // NEEDS NATIVE REVIEW
  stDeclined: p("Declined", "مرفوضة"),
  // NEEDS NATIVE REVIEW
  stEnded: p("Ended", "منتهية"),
  // NEEDS NATIVE REVIEW
  range: p("From {start} to {end}", "من {start} إلى {end}"),
  // NEEDS NATIVE REVIEW
  endOpen: p("open", "مفتوحة"),
  // NEEDS NATIVE REVIEW
  demoNote: p("Demo: nothing leaves this browser.",
    "عرض تجريبي: لا شيء يغادر هذا المتصفح."),
} as const;

export type BenWordKey = keyof typeof BEN_WORDS;

/** A word in the language, with its placeholders filled. */
export function benText(key: BenWordKey, lang: Lang,
  vars?: Record<string, string | number>): string {
  const pair = BEN_WORDS[key];
  let text: string = lang === "ar" ? pair.ar : pair.en;
  for (const [name, value] of Object.entries(vars ?? {})) {
    text = text.split(`{${name}}`).join(String(value));
  }
  return text;
}

/** The words in the current language: `w("title")`. */
export function useBenWords(): (key: BenWordKey,
  vars?: Record<string, string | number>) => string {
  const { lang } = useLocale();
  return (key, vars) => benText(key, lang, vars);
}
