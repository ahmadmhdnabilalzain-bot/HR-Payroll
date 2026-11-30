import { useCallback } from "react";
import { useLocale } from "../../i18n/LocaleProvider";

/**
 * Report builder words: every string of the builder page, English and
 * Arabic, with the same {placeholders} in each. The Arabic is marked as
 * awaiting native review in the ledger, as the other new surfaces are.
 */
export const W = {
  title: { en: "Report builder", ar: "منشئ التقارير" },
  lede: {
    en: "Build your own report from a data source, then save, share and " +
      "download it.",
    ar: "أنشئ تقريرك من مصدر بيانات، ثم احفظه وشاركه ونزّله.",
  },
  source: { en: "Data source", ar: "مصدر البيانات" },
  sourceNone: {
    en: "No data source is open to your seat.",
    ar: "لا يوجد مصدر بيانات متاح لمقعدك.",
  },
  columns: { en: "Columns", ar: "الأعمدة" },
  columnShow: { en: "Show {name}", ar: "عرض {name}" },
  moveUp: { en: "Move {name} up", ar: "نقل {name} للأعلى" },
  moveDown: { en: "Move {name} down", ar: "نقل {name} للأسفل" },
  up: { en: "Up", ar: "أعلى" },
  down: { en: "Down", ar: "أسفل" },
  filters: { en: "Filters", ar: "عوامل التصفية" },
  filterAdd: { en: "Add a filter", ar: "إضافة عامل تصفية" },
  filterRemove: { en: "Remove filter {n}", ar: "حذف عامل التصفية {n}" },
  filterNone: { en: "Without filters, every row is used.",
    ar: "لا توجد عوامل تصفية: تُستخدم كل الصفوف." },
  filterColumn: { en: "Filter {n} column", ar: "عمود عامل التصفية {n}" },
  filterOp: { en: "Filter {n} test", ar: "شرط عامل التصفية {n}" },
  filterValue: { en: "Filter {n} value", ar: "قيمة عامل التصفية {n}" },
  filterTo: { en: "Filter {n} upper value",
    ar: "القيمة العليا لعامل التصفية {n}" },
  opEq: { en: "is", ar: "يساوي" },
  opNe: { en: "is not", ar: "لا يساوي" },
  opGt: { en: "is more than", ar: "أكبر من" },
  opLt: { en: "is less than", ar: "أقل من" },
  opContains: { en: "contains", ar: "يحتوي" },
  opBetween: { en: "is between", ar: "بين" },
  group: { en: "Group by", ar: "التجميع حسب" },
  groupNone: { en: "No grouping (a plain list)",
    ar: "بدون تجميع (قائمة عادية)" },
  aggs: { en: "How each column is added up", ar: "طريقة جمع كل عمود" },
  aggFor: { en: "Add up {name} by", ar: "جمع {name} بطريقة" },
  aggSum: { en: "Sum", ar: "المجموع" },
  aggCount: { en: "Count", ar: "العدد" },
  aggAvg: { en: "Average", ar: "المتوسط" },
  aggMin: { en: "Lowest", ar: "الأدنى" },
  aggMax: { en: "Highest", ar: "الأعلى" },
  sort: { en: "Sort by", ar: "الترتيب حسب" },
  sortNone: { en: "Source order", ar: "ترتيب المصدر" },
  sortDir: { en: "Sort direction", ar: "اتجاه الترتيب" },
  asc: { en: "Lowest first", ar: "الأدنى أولاً" },
  desc: { en: "Highest first", ar: "الأعلى أولاً" },
  totals: { en: "Show a totals row", ar: "إظهار صف المجاميع" },
  totalsRow: { en: "Totals", ar: "المجاميع" },
  result: { en: "Result", ar: "النتيجة" },
  rows: { en: "{n} rows", ar: "{n} صفاً" },
  rowsOne: { en: "1 row", ar: "صف واحد" },
  empty: { en: "No rows match. Change a filter or the data source.",
    ar: "لا توجد صفوف مطابقة. غيّر عامل تصفية أو مصدر البيانات." },
  noColumns: { en: "Choose at least one column to see a result.",
    ar: "اختر عموداً واحداً على الأقل لعرض النتيجة." },
  table: { en: "Report result", ar: "نتيجة التقرير" },
  notes: { en: "Notes", ar: "ملاحظات" },
  invalid: { en: "This report cannot be run yet: {why}",
    ar: "لا يمكن تشغيل هذا التقرير بعد: {why}" },
  hidden: {
    en: "Amounts are hidden, so every amount shows as dots here and in " +
      "the downloads.",
    ar: "المبالغ مخفية، لذلك تظهر كل المبالغ نقاطاً هنا وفي الملفات " +
      "المنزَّلة.",
  },
  itNote: {
    en: "This seat sees no pay: amounts show as dots.",
    ar: "هذا المقعد لا يرى الرواتب: تظهر المبالغ نقاطاً.",
  },
  howSource: { en: "How these rows are worked out",
    ar: "كيف حُسبت هذه الصفوف" },
  howTotals: { en: "How the totals are worked out",
    ar: "كيف حُسبت المجاميع" },
  fromLine: { en: "From: {source}", ar: "المصدر: {source}" },
  download: { en: "Download", ar: "تنزيل" },
  pdf: { en: "Download PDF", ar: "تنزيل PDF" },
  controls: { en: "Build the report", ar: "بناء التقرير" },
  // The explain drawers.
  exSourceTitle: { en: "Report source: {name}", ar: "مصدر التقرير: {name}" },
  exSourceSubject: { en: "{name}, as your seat may read it",
    ar: "{name}، بحسب ما يسمح به مقعدك" },
  exSourceSummary: {
    en: "The rows come straight from the company's own records; nothing " +
      "is typed in.",
    ar: "تأتي الصفوف مباشرة من سجلات الشركة نفسها؛ لا شيء يُدخل يدوياً.",
  },
  exRowsLabel: { en: "Rows in this report", ar: "الصفوف في هذا التقرير" },
  exInputSource: { en: "Rows of the data source", ar: "صفوف مصدر البيانات" },
  exStepSource: { en: "Start from the rows of {name}: {how}",
    ar: "نبدأ من صفوف {name}: {how}" },
  exStepFilter: { en: "Keep the rows where {col} {op} {value}",
    ar: "نُبقي الصفوف التي {col} فيها {op} {value}" },
  exStepGroup: { en: "Group the rows by {col}",
    ar: "نجمّع الصفوف حسب {col}" },
  exStepRows: { en: "Rows in the result", ar: "الصفوف في النتيجة" },
  exRule: {
    en: "A filter or a sort on a column your seat may not read is " +
      "ignored, so the order and the count cannot give an amount away.",
    ar: "يُتجاهل أي تصفية أو ترتيب على عمود لا يسمح مقعدك بقراءته، حتى " +
      "لا يكشف الترتيب أو العدد أي مبلغ.",
  },
  exCite: { en: "Our own working, as we apply it",
    ar: "طريقة حسابنا كما نطبقها" },
  exTotalsTitle: { en: "Report totals: {name}",
    ar: "مجاميع التقرير: {name}" },
  exTotalsSummary: {
    en: "Each total adds up the same column over the rows shown, the " +
      "way you chose.",
    ar: "يجمع كل إجمالي العمود نفسه على الصفوف المعروضة، بالطريقة " +
      "التي اخترتها.",
  },
  exStepAgg: { en: "{col}: {agg} over {n} rows",
    ar: "{col}: {agg} على {n} صفاً" },
  exStepMasked: { en: "{col}: hidden for your seat",
    ar: "{col}: مخفي عن مقعدك" },
  exTotalsInput: { en: "Rows shown", ar: "الصفوف المعروضة" },
  exScope: { en: "Report builder, this screen only",
    ar: "منشئ التقارير، هذه الشاشة فقط" },
  exNone: { en: "Nothing is left out beyond the notes shown.",
    ar: "لا شيء مستثنى سوى ما في الملاحظات المعروضة." },
  viewsHead: { en: "Saved views", ar: "العروض المحفوظة" },
} as const;

export type WKey = keyof typeof W;

const fill = (s: string, vars?: Readonly<Record<string, string | number>>)
  : string => vars === undefined ? s
  : s.replace(/\{(\w+)\}/g, (m, k: string) =>
    vars[k] === undefined ? m : String(vars[k]));

/** `(key, vars?) => text` in the reader's language. */
export function useW(): (key: WKey, vars?: Readonly<Record<string,
  string | number>>) => string {
  const { lang } = useLocale();
  return useCallback((key, vars) => fill(W[key][lang], vars), [lang]);
}
