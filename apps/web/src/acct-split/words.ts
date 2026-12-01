import type { Lang } from "../i18n/types";

/**
 * Every word of the pay-to-several-accounts screens, English and
 * Arabic, kept in the module. Decisions are sign off, book and decline.
 * The bank details shown are fictional demo data.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
export const WORDS = {
  title: ["Pay to several accounts", "الدفع إلى عدة حسابات"],
  lede: ["An employee can split net pay between a main account and up " +
    "to four extra accounts. HR signs off, a second person signs off " +
    "the change of bank details, and the split starts in the pay month " +
    "HR picks.",
  "يمكن للموظف تقسيم صافي الراتب بين حساب رئيسي وحتى أربعة حسابات " +
    "إضافية. يوقّع قسم الموارد البشرية، ويوقّع شخص ثانٍ على تغيير " +
    "الحساب البنكي، ويبدأ التقسيم في شهر الراتب الذي يختاره القسم."],
  outside: ["This page is not open to your role.",
    "هذه الصفحة غير متاحة لدورك."],
  settingTitle: ["Setting", "الإعداد"],
  settingOn: ["On: employees can ask for a split.",
    "مفعّل: يمكن للموظفين طلب التقسيم."],
  settingOff: ["Off: no split applies anywhere. The pay file and the " +
    "payslips are unchanged.",
  "متوقف: لا يُطبّق أي تقسيم في أي مكان. ملف الرواتب وكشوف الرواتب " +
    "بلا تغيير."],
  turnOn: ["Turn on", "تشغيل"],
  turnOff: ["Turn off", "إيقاف"],
  noSlip: ["There is no payslip for you this month, so nothing to split.",
    "لا يوجد كشف راتب لك هذا الشهر، فلا شيء لتقسيمه."],
  settingLabel: ["Pay to several accounts", "الدفع إلى عدة حسابات"],
  settingSave: ["Save", "حفظ"],
  settingSaved: ["Saved.", "تم الحفظ."],
  askTitle: ["Ask for a split", "اطلب تقسيماً"],
  off: ["This feature is off for the company.",
    "هذه الميزة متوقفة للشركة."],
  mainTitle: ["Main account, takes the rest",
    "الحساب الرئيسي، يأخذ الباقي"],
  extraTitle: ["Extra account", "حساب إضافي"],
  label: ["Name for this account", "اسم هذا الحساب"],
  holder: ["Account holder name", "اسم صاحب الحساب"],
  bank: ["Bank name", "اسم البنك"],
  iban: ["IBAN (UAE, 23 characters)", "الآيبان (الإمارات، 23 حرفاً)"],
  routing: ["Routing code (9 digits)", "رمز التوجيه (9 أرقام)"],
  kind: ["Share", "النصيب"],
  kindFixed: ["Fixed amount", "مبلغ ثابت"],
  kindPercent: ["Percent of net", "نسبة من الصافي"],
  amount: ["Amount (AED)", "المبلغ (درهم)"],
  percent: ["Percent (0 to 100)", "النسبة (من 0 إلى 100)"],
  addExtra: ["Add an extra account", "أضف حساباً إضافياً"],
  removeExtra: ["Remove", "احذف"],
  reason: ["Why (optional)", "السبب (اختياري)"],
  submit: ["Send the request", "أرسل الطلب"],
  submitted: ["The request is with HR.", "الطلب لدى قسم الموارد البشرية."],
  queueTitle: ["Requests", "الطلبات"],
  empty: ["No requests yet.", "لا توجد طلبات بعد."],
  status: ["Status", "الحالة"],
  "s.waiting-hr": ["Waiting for HR sign-off", "بانتظار توقيع الموارد البشرية"],
  "s.waiting-second": ["Held: waiting for a second person",
    "معلّق: بانتظار شخص ثانٍ"],
  "s.in-force": ["In force", "سارٍ"],
  "s.declined": ["Declined", "مرفوض"],
  effective: ["Takes effect in pay month (YYYY-MM)",
    "يسري في شهر الراتب (YYYY-MM)"],
  hrSignOff: ["HR sign-off", "توقيع الموارد البشرية"],
  secondSignOff: ["Second sign-off", "التوقيع الثاني"],
  decline: ["Decline", "ارفض"],
  heldNote: ["A change of bank details is held until a second person " +
    "signs off. " +
    "It is not used in any file or payslip until then.",
  "تغيير الحساب البنكي معلّق حتى يوقّع شخص ثانٍ. لا يُستخدم في أي ملف " +
    "أو كشف راتب قبل ذلك."],
  payslipTitle: ["Net pay by account", "صافي الراتب حسب الحساب"],
  payslipMain: ["Main account", "الحساب الرئيسي"],
  whyFigure: ["Why this figure: each extra account takes its fixed amount " +
    "or its percent of the net, rounded half up to the fils. The main " +
    "account takes the rest, so the lines add up to the net exactly.",
  "لماذا هذا الرقم: يأخذ كل حساب إضافي مبلغه الثابت أو نسبته من الصافي، " +
    "مقرّبة إلى أقرب فلس. يأخذ الحساب الرئيسي الباقي، فتساوي البنود " +
    "الصافي تماماً."],
  fileTitle: ["Pay file lines", "بنود ملف الرواتب"],
  total: ["Total of the lines", "مجموع البنود"],
  refused: ["The split does not fit the net and is not applied.",
    "التقسيم لا يتسع للصافي ولا يُطبّق."],
  p: {
    IBAN_LENGTH: ["The IBAN is not 23 characters.",
      "الآيبان ليس 23 حرفاً."],
    IBAN_COUNTRY: ["A UAE IBAN starts with AE.",
      "الآيبان الإماراتي يبدأ بـ AE."],
    IBAN_FORMAT: ["Use only digits after AE and the two check digits.",
      "استخدم أرقاماً فقط بعد AE ورقمي التحقق."],
    IBAN_CHECKSUM: ["The check digits do not match this IBAN.",
      "أرقام التحقق لا تطابق هذا الآيبان."],
    IBAN_DUPLICATE: ["This IBAN is already on the request.",
      "هذا الآيبان موجود في الطلب."],
    HOLDER_REQUIRED: ["Type the account holder name.",
      "اكتب اسم صاحب الحساب."],
    BANK_REQUIRED: ["Type a bank name.", "اكتب اسم بنك."],
    ROUTING_REQUIRED: ["The routing code is nine digits.",
      "رمز التوجيه تسعة أرقام."],
    SPLIT_NO_EXTRA: ["Add at least one extra account.",
      "أضف حساباً إضافياً واحداً على الأقل."],
    SPLIT_TOO_MANY: ["Up to four extra accounts.",
      "حتى أربعة حسابات إضافية."],
    SPLIT_REFUSED: ["The split does not fit the net pay.",
      "التقسيم لا يتسع لصافي الراتب."],
  },
} as const;

export type WordKey = keyof typeof WORDS;

/** One word in the page's language, with {name} values filled in. */
export function wordOf(key: Exclude<WordKey, "p">, lang: Lang,
  vars: Record<string, string | number> = {}): string {
  const pair = WORDS[key];
  const text = lang === "ar" ? pair[1] : pair[0];
  return text.replace(/\{(\w+)\}/g, (_m, k: string) =>
    String(vars[k] ?? ""));
}

/** A problem code in the page's language. */
export function problemOf(code: string, lang: Lang): string {
  const pair = (WORDS.p as Record<string, readonly [string, string]>)[code];
  if (pair === undefined) return wordOf("refused", lang);
  return lang === "ar" ? pair[1] : pair[0];
}
