import { useLocale } from "../../i18n/LocaleProvider";

/**
 * Every word of the remittance split, English and Arabic, with the same
 * {placeholders}. The page records a person's own instruction; it moves
 * no money, changes no pay and makes no claim about the law.
 */
// NEEDS NATIVE REVIEW: the Arabic is authored by Claude.
export const EN: Record<string, string> = {
  "title": "Remittance split",
  "lede": "Your own instruction for money after your salary has been " +
    "paid in full to your own account.",
  "stateNone": "None saved",
  "stateN": "{n} saved",
  "scope": "This records your own instruction, for you to give to your " +
    "own partner. Your salary is paid in full, as it is today, by the " +
    "normal payroll file. Nothing here changes how salary is paid or " +
    "the payroll file, and nothing here moves money.",
  "counsel": "Counsel must check the labour-law and WPS position before " +
    "any live partner is connected.",
  "privacy": "Your instructions are private to you. HR and the General " +
    "manager see only how many people use this page.",
  "formTitle": "New instruction",
  "label": "Beneficiary label",
  "labelHint": "A name you will recognise, such as Mother. Not an " +
    "account number.",
  "currency": "Currency",
  "mode": "How to split",
  "modePercent": "A percentage of my net pay",
  "modeFixed": "A fixed amount in AED",
  "valuePercent": "Percentage, such as 15 or 12.5",
  "valueFixed": "Amount in AED",
  "save": "Save instruction",
  "saved": "Instruction saved.",
  "end": "End instruction",
  "ended": "Instruction ended.",
  "errLabel": "Type a label of up to 40 characters.",
  "errCurrency": "Choose one of the partner's currencies.",
  "errValue": "Type a valid percentage or amount.",
  "errOver": "The instructions together would be more than your net pay.",
  "errMany": "You can keep up to five instructions. End one first.",
  "listTitle": "My instructions",
  "emptyTitle": "No instruction saved yet",
  "emptyWhy": "When you save one, it shows here, for you only.",
  "cardTitle": "{label}, in {cur}",
  "how.percent": "{pct} of my net pay",
  "how.fixed": "A fixed amount",
  "amount": "Amount to split",
  "fee": "Partner fee (sample)",
  "converted": "Converted (sample rate)",
  "rate": "Sample rate: {rate} {cur} per dirham",
  "sample": "Sample: the rate and the fee come from the demo adapter. " +
    "They are not market data and not a quote.",
  "demoRef": "Demo reference {ref}. Nothing was sent to anyone.",
  "noNet": "Your salary is not in this month's payroll file, so a " +
    "percentage has no amount to work on yet.",
  "countsTitle": "Use across the company",
  "countPeople": "People using it",
  "countInst": "Instructions kept",
  "countsNote": "Counts only. No names and no amounts are shown to " +
    "HR or the General manager.",
  "why": "Why this figure",
  "whyFor": "Why this figure: {what}",
  "whyTitle": "Why this figure",
  "basis": "Read from: your own payslip for the net pay, and the demo " +
    "adapter's sample rate and fee. A percentage is taken of the net " +
    "pay your payslip shows. The partner, the rate and the fee are " +
    "samples until a licensed partner is connected, which needs your " +
    "company's own account with that partner and counsel's view.",
  "ex.amount": "The amount to split",
  "ex.converted": "The converted amount",
  "ex.fixed": "The fixed amount you typed",
  "ex.noNet": "Net pay to take a percentage of: none",
  "ex.net": "Your net pay on your payslip",
  "ex.pct": "Times your percentage, {pct}",
  "ex.amountIs": "The amount to split, rounded down to the fil",
  "ex.amountRule": "A percentage is taken of the net pay on your own " +
    "payslip. It is for money after your salary has been paid in full " +
    "by the normal payroll file.",
  "ex.noQuote": "The partner gave no quote for this currency.",
  "ex.convAmount": "The amount to split",
  "ex.convFee": "Less the partner's fee, from the sample quote",
  "ex.convBase": "The amount to convert",
  "ex.convRate": "Times the sample rate: {rate} {cur} per dirham",
  "ex.convOut": "The converted amount, rounded down",
  "ex.convRule": "Converted = (amount - fee) x rate, rounded down to " +
    "the smallest unit. The rate and the fee are a sample from the " +
    "demo adapter, not market data.",
  "ex.asRead": "As we read it: a sample worked out from the figures " +
    "above, not a quote and not advice.",
};

export const AR: Record<string, string> = {
  "title": "تقسيم التحويلات",
  "lede": "تعليماتك الخاصة بالمبلغ الذي يلي دفع راتبك كاملاً إلى حسابك.",
  "stateNone": "لا شيء محفوظ",
  "stateN": "{n} محفوظ",
  "scope": "تسجّل هذه الصفحة تعليماتك أنت لتقدّمها إلى شريكك. يُدفع " +
    "راتبك كاملاً، كما يُدفع اليوم، عبر ملف الرواتب المعتاد. لا يغيّر " +
    "شيء هنا طريقة دفع الراتب ولا ملف الرواتب، ولا ينقل أي مبلغ.",
  "counsel": "يجب أن يراجع المستشار القانوني موقف قانون العمل ونظام " +
    "حماية الأجور قبل ربط أي شريك فعلي.",
  "privacy": "تعليماتك خاصة بك. يرى الموارد البشرية والمدير العام عدد " +
    "المستخدمين فقط.",
  "formTitle": "تعليمات جديدة",
  "label": "اسم المستفيد",
  "labelHint": "اسم تتعرّف عليه، مثل الوالدة. وليس رقم حساب.",
  "currency": "العملة",
  "mode": "طريقة التقسيم",
  "modePercent": "نسبة من صافي راتبي",
  "modeFixed": "مبلغ ثابت بالدرهم",
  "valuePercent": "النسبة، مثل 15 أو 12.5",
  "valueFixed": "المبلغ بالدرهم",
  "save": "حفظ التعليمات",
  "saved": "حُفظت التعليمات.",
  "end": "إنهاء التعليمات",
  "ended": "أُنهيت التعليمات.",
  "errLabel": "اكتبوا اسماً لا يزيد على 40 حرفاً.",
  "errCurrency": "اختاروا إحدى عملات الشريك.",
  "errValue": "اكتبوا نسبة أو مبلغاً صحيحاً.",
  "errOver": "مجموع التعليمات سيتجاوز صافي راتبك.",
  "errMany": "يمكنكم الاحتفاظ بخمس تعليمات كحد أقصى. أنهوا إحداها أولاً.",
  "listTitle": "تعليماتي",
  "emptyTitle": "لا توجد تعليمات محفوظة بعد",
  "emptyWhy": "عند حفظ إحداها تظهر هنا، لك وحدك.",
  "cardTitle": "{label}، بعملة {cur}",
  "how.percent": "{pct} من صافي راتبي",
  "how.fixed": "مبلغ ثابت",
  "amount": "المبلغ المقسوم",
  "fee": "رسوم الشريك (نموذجية)",
  "converted": "المبلغ المحوّل (سعر نموذجي)",
  "rate": "سعر نموذجي: {rate} {cur} لكل درهم",
  "sample": "نموذج: السعر والرسوم من المحوّل التجريبي. وليسا بيانات " +
    "سوق ولا عرض سعر.",
  "demoRef": "مرجع تجريبي {ref}. لم يُرسل شيء إلى أحد.",
  "noNet": "راتبك ليس في ملف رواتب هذا الشهر، فلا مبلغ تُحسب عليه " +
    "النسبة بعد.",
  "countsTitle": "الاستخدام في الشركة",
  "countPeople": "عدد المستخدمين",
  "countInst": "عدد التعليمات المحفوظة",
  "countsNote": "أعداد فقط. لا تُعرض أسماء ولا مبالغ للموارد البشرية " +
    "ولا للمدير العام.",
  "why": "لماذا هذا الرقم",
  "whyFor": "لماذا هذا الرقم: {what}",
  "whyTitle": "لماذا هذا الرقم",
  "basis": "المصدر: قسيمة راتبك لصافي الراتب، والسعر والرسوم النموذجيان " +
    "من المحوّل التجريبي. تُؤخذ النسبة من صافي الراتب في قسيمتك. " +
    "الشريك والسعر والرسوم نماذج إلى أن يُربط شريك مرخّص، وهذا يحتاج " +
    "إلى حساب شركتكم لدى ذلك الشريك ورأي المستشار القانوني.",
  "ex.amount": "المبلغ المقسوم",
  "ex.converted": "المبلغ المحوّل",
  "ex.fixed": "المبلغ الثابت الذي كتبتموه",
  "ex.noNet": "لا يوجد صافي راتب تُؤخذ منه النسبة",
  "ex.net": "صافي راتبك في القسيمة",
  "ex.pct": "ضرب نسبتك، {pct}",
  "ex.amountIs": "المبلغ المقسوم، مقرّباً للأسفل إلى أقرب فلس",
  "ex.amountRule": "تُؤخذ النسبة من صافي الراتب في قسيمتك. وهي للمبلغ " +
    "الذي يلي دفع راتبك كاملاً عبر ملف الرواتب المعتاد.",
  "ex.noQuote": "لم يقدّم الشريك سعراً لهذه العملة.",
  "ex.convAmount": "المبلغ المقسوم",
  "ex.convFee": "ناقص رسوم الشريك، من العرض النموذجي",
  "ex.convBase": "المبلغ المراد تحويله",
  "ex.convRate": "ضرب السعر النموذجي: {rate} {cur} لكل درهم",
  "ex.convOut": "المبلغ المحوّل، مقرّباً للأسفل",
  "ex.convRule": "المحوّل = (المبلغ - الرسوم) × السعر، مقرّباً للأسفل " +
    "إلى أصغر وحدة. السعر والرسوم نموذج من المحوّل التجريبي، وليسا " +
    "بيانات سوق.",
  "ex.asRead": "كما نقرؤه: نموذج محسوب من الأرقام أعلاه، وليس عرض سعر " +
    "ولا نصيحة.",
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
