// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useLocale } from "../../i18n/LocaleProvider";
import type { Words } from "./types";

/**
 * The words of the statutory layouts page (REP-021). Same {placeholders}
 * in both languages. Nothing here says an authority issues, accepts or
 * approves a layout: the fixed note says the opposite.
 */
export const WS = {
  title: { en: "Statutory layouts", ar: "تخطيطات الجهات الرسمية" },
  lede: { en: "Tables filled from your own records and named by what " +
    "they show. Pick one, set the period, then download it.",
  ar: "جداول تُملأ من سجلاتك وتُسمّى بما تعرضه. اختر واحداً وحدد الفترة " +
    "ثم نزّله." },
  listLabel: { en: "Layouts", ar: "التخطيطات" },
  filledFrom: { en: "Filled from: {source}", ar: "تُملأ من: {source}" },
  period: { en: "Period", ar: "الفترة" },
  allDates: { en: "All dates", ar: "كل التواريخ" },
  next90: { en: "From {from} to {to}", ar: "من {from} إلى {to}" },
  periodLine: { en: "Period: {period}", ar: "الفترة: {period}" },
  asAt: { en: "As at {date}", ar: "كما في {date}" },
  rows: { en: "{n} rows", ar: "{n} صفاً" },
  none: { en: "No rows for this period.", ar: "لا صفوف لهذه الفترة." },
  preview: { en: "Preview", ar: "معاينة" },
  total: { en: "Total", ar: "المجموع" },
  preparedBy: { en: "Prepared by", ar: "أعدّه" },
  reviewedBy: { en: "Reviewed by", ar: "راجعه" },
  signLine: { en: "Name, signature and date", ar: "الاسم والتوقيع والتاريخ" },
  gaps: { en: "What is missing", ar: "ما ينقص" },
  masked: { en: "Amounts are hidden for this seat or while Hide amounts " +
    "is on.", ar: "المبالغ مخفية لهذا المقعد أو أثناء تفعيل إخفاء المبالغ." },
  why: { en: "How this was worked out", ar: "كيف حُسب هذا" },
  whyRows: { en: "{n} rows were read from {source}. The layout is the " +
    "report definition shown below; nothing is typed in.",
  ar: "قُرئ {n} صفاً من {source}. التخطيط هو تعريف التقرير أدناه؛ لا شيء " +
    "يُكتب يدوياً." },
  columns: { en: "Columns: {list}", ar: "الأعمدة: {list}" },
  fixedNote: { en: "Fixed note", ar: "ملاحظة ثابتة" },
  saveView: { en: "Save as a report view", ar: "احفظ كعرض تقرير" },
  download: { en: "Download", ar: "تنزيل" },
  pdfName: { en: "Download PDF", ar: "تنزيل PDF" },
  explain: { en: "Why these rows", ar: "لماذا هذه الصفوف" },
  by: { en: "Prepared from the records on {date}",
    ar: "أُعدّ من السجلات في {date}" },
  noDataset: { en: "The data this layout needs is not available.",
    ar: "البيانات التي يحتاجها هذا التخطيط غير متاحة." },
} as const satisfies Record<string, Words>;

export type WSKey = keyof typeof WS;

/** The text for a key in the viewer's language, {name} filled in. */
export function useWS(): (k: WSKey, v?: Record<string, string | number>)
  => string {
  const { lang } = useLocale();
  return (k, v) => fillWords(WS[k], lang, v);
}

export function fillWords(w: Words, lang: "en" | "ar",
  v?: Record<string, string | number>): string {
  const text = w[lang];
  return v === undefined ? text : text.replace(/\{(\w+)\}/g,
    (m, k: string) => v[k] === undefined ? m : String(v[k]));
}
