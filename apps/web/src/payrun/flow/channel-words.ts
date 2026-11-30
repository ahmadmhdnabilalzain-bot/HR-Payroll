import { useLocale } from "../../i18n/LocaleProvider";

/**
 * The words of the matched result (status table, counts, the working):
 * shared by the pay run's Demo channel and the Bank channel page, which
 * spreads them into its own words. English and Arabic.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude and
// checked by the advisor method, not native reviewed.
export const CHAN_EN = {
  "res.title": "Status of each line",
  "res.titleSal": "Status of each employee (Demo channel)",
  "res.line": "Line", "res.name": "Paid to", "res.account": "Account",
  "res.amount": "Amount", "res.state": "Status", "res.detail": "Detail",
  "res.notSent": "Not in the file",
  "st.matched": "Matched (demo)",
  "st.rejected": "Rejected (demo)",
  "st.missing": "Missing from the result",
  "st.unexpected": "Unexpected line in the result",
  "st.waiting": "Sent, waiting for the result",
  "note.code": "Code {code}",
  "note.duplicate": "Same line came back twice",
  "note.amount-differs": "The amount differs from the file",
  "note.account-differs": "The account differs from the file",
  "sum.title": "Result in short",
  "sum.counts": "{matched} matched, {rejected} rejected, {missing} " +
    "missing, {unexpected} unexpected.",
  "sum.files": "Payment file: {file} rows; result file: {result} rows " +
    "(header and footer included), in {layout}.",
  "sum.complete": "Every line is matched or rejected and nothing " +
    "unexpected came back.",
  "sum.open": "Not every line is settled: a missing or unexpected line " +
    "needs a person to ask before anything is paid again.",
  "sum.explain": "How the result is matched",
  "ex.title": "Matched result of the file",
  "ex.summary": "Each line of the file is looked for in the result lines " +
    "by its reference, account and amount; all three must agree.",
  "ex.sent": "Lines in the file", "ex.got": "Lines in the result",
  "ex.from": "The issued file and the Demo channel's result",
  "ex.rule": "A line matches only when reference, account and amount " +
    "in fils are all equal; a missing line is never assumed paid.",
  "ex.matched": "Matched", "ex.rejected": "Rejected",
  "ex.missing": "Missing from the result", "ex.total": "File total",
  "ex.unexpected": "Unexpected lines are listed and not added to the " +
    "file total.",
  "ex.scope": "Demo channel, demo rule",
};

export type ChanKey = keyof typeof CHAN_EN;
export type ChanVars = Record<string, string | number>;
export type ChanSay = (k: ChanKey, v?: ChanVars) => string;

export const CHAN_AR: Record<ChanKey, string> = {
  "res.title": "حالة كل سطر",
  "res.titleSal": "حالة كل موظف (القناة التجريبية)",
  "res.line": "السطر", "res.name": "المستفيد", "res.account": "الحساب",
  "res.amount": "المبلغ", "res.state": "الحالة", "res.detail": "التفصيل",
  "res.notSent": "ليس في الملف",
  "st.matched": "مطابق (تجريبي)",
  "st.rejected": "مرفوض (تجريبي)",
  "st.missing": "مفقود من النتيجة",
  "st.unexpected": "سطر غير متوقع في النتيجة",
  "st.waiting": "أُرسل، بانتظار النتيجة",
  "note.code": "الرمز {code}",
  "note.duplicate": "عاد السطر نفسه مرتين",
  "note.amount-differs": "المبلغ يختلف عن الملف",
  "note.account-differs": "الحساب يختلف عن الملف",
  "sum.title": "النتيجة باختصار",
  "sum.counts": "{matched} مطابق، {rejected} مرفوض، {missing} مفقود، " +
    "{unexpected} غير متوقع.",
  "sum.files": "ملف الدفع: {file} صفاً؛ ملف النتيجة: {result} صفاً " +
    "(مع الرأس والتذييل)، بتنسيق {layout}.",
  "sum.complete": "كل سطر مطابق أو مرفوض ولم يعد شيء غير متوقع.",
  "sum.open": "ليست كل الأسطر محسومة: السطر المفقود أو غير المتوقع " +
    "يحتاج شخصاً يسأل قبل أي دفع جديد.",
  "sum.explain": "كيف تُطابق النتيجة",
  "ex.title": "النتيجة المطابقة للملف",
  "ex.summary": "يُبحث عن كل سطر من الملف في أسطر النتيجة بمرجعه وحسابه " +
    "ومبلغه؛ ويجب أن تتفق الثلاثة.",
  "ex.sent": "أسطر الملف", "ex.got": "أسطر النتيجة",
  "ex.from": "الملف الصادر ونتيجة القناة التجريبية",
  "ex.rule": "يطابق السطر فقط عندما يتساوى المرجع والحساب والمبلغ " +
    "بالفلس؛ ولا يُفترض أبداً أن السطر المفقود مدفوع.",
  "ex.matched": "مطابق", "ex.rejected": "مرفوض",
  "ex.missing": "مفقود من النتيجة", "ex.total": "إجمالي الملف",
  "ex.unexpected": "تُعرض الأسطر غير المتوقعة ولا تُضاف إلى إجمالي الملف.",
  "ex.scope": "القناة التجريبية، قاعدة العرض",
};

export function fillWords(text: string, v: ChanVars): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));
}

export const sayChanIn = (lang: "en" | "ar"): ChanSay => (k, v = {}) =>
  fillWords((lang === "ar" ? CHAN_AR : CHAN_EN)[k] ?? k, v);

/** The matched result's words in the page's language. */
export function useChanWords(): ChanSay {
  return sayChanIn(useLocale().lang);
}
