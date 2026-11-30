import type { ReportDef, Words } from "../types";

/**
 * Statutory layouts (REP-021). A TEMPLATE is data: what it shows, the
 * builder dataset it is filled from, the report it runs and its layout.
 * Nothing here claims a form is issued, accepted or approved by anyone.
 *
 * Adding more: any folder in `src` may add a file called
 * `report-templates.ts` whose default export is `StatutoryTemplate[]`;
 * `allTemplates()` gathers them with one glob (like the dataset
 * registry), so another session adds layouts without touching this file.
 * Ids are unique across all arrays (a clash throws).
 */
export interface StatutoryTemplate {
  id: string;
  /** Named by WHAT IT SHOWS. */
  name: Words;
  /** One line: what the table holds. */
  shows: Words;
  /** An existing builder dataset id. */
  dataset: string;
  /** The report it runs (before the period is applied). */
  def: ReportDef;
  /** A period control: a month picker on a date column, or a window
   * of `days` ahead of the demo clock on one. Left out: none. */
  period?: { col: string; mode: "month" | "ahead"; days?: number };
  layout: {
    title: Words;
    /** Landscape A4 for wide tables. */
    landscape?: boolean;
  };
  /** What the dataset lacks for the layout, said plainly. */
  gaps: readonly Words[];
}

/** Shown on every layout, on screen, in the PDF and in the notes. */
export const FIXED_NOTE: Words = {
  en: "Prepared from your records. Check the layout against the form " +
    "your authority issues before you submit anything. This layout is " +
    "not issued, endorsed or accepted by any authority.",
  ar: "أُعدّ من سجلاتك. راجع التخطيط على النموذج الذي تصدره جهتك قبل " +
    "أن تقدّم أي شيء. هذا التخطيط غير صادر عن أي جهة ولا مؤيَّد منها " +
    "ولا مقبول لديها.",
};

/** Dataset ids used below: one place to reconcile with the registry. */
const DS = {
  people: "people",
  pay: "payroll-lines",
  leave: "leave-balances",
  docs: "document-expiries",
  moves: "headcount-movements",
} as const;

const def = (dataset: string, columns: string[],
  o: Partial<Omit<ReportDef, "dataset" | "columns">> = {}): ReportDef => ({
  dataset, columns, filters: [], groupBy: null, aggs: {}, sort: null,
  totals: false, ...o });

export const BASE_TEMPLATES: readonly StatutoryTemplate[] = [
  {
    id: "employee-register",
    name: { en: "Employee register with nationality, job and joining date",
      ar: "سجل الموظفين مع الجنسية والوظيفة وتاريخ الالتحاق" },
    shows: { en: "One row per person: number, name, nationality, " +
      "department, grade, joining date.",
    ar: "صف لكل شخص: الرقم والاسم والجنسية والقسم والدرجة وتاريخ " +
      "الالتحاق." },
    dataset: DS.people,
    def: def(DS.people, ["number", "name", "nationality", "department",
      "grade", "joined"], { sort: { col: "name", dir: "asc" } }),
    layout: { title: { en: "Employee register",
      ar: "سجل الموظفين" }, landscape: true },
    gaps: [{ en: "The staff list has no job title: department and " +
      "grade are shown in its place.", ar: "قائمة الموظفين بلا مسمى " +
      "وظيفي: يظهر القسم والدرجة بدلاً منه." }],
  },
  {
    id: "salary-by-bank",
    name: { en: "Monthly salary payments by bank",
      ar: "رواتب الشهر المدفوعة حسب البنك" },
    shows: { en: "Net pay and the number of people in each group.",
      ar: "صافي الأجر وعدد الأشخاص في كل مجموعة." },
    dataset: DS.pay,
    def: def(DS.pay, ["department", "employee", "net"],
      { groupBy: "department", aggs: { employee: "count", net: "sum" },
        totals: true, sort: { col: "department", dir: "asc" } }),
    layout: { title: { en: "Salary payments for the month",
      ar: "دفعات رواتب الشهر" } },
    gaps: [{ en: "The pay lines carry no bank, so the table groups by " +
      "department. Splitting by bank needs a bank field on the pay lines.",
    ar: "بنود الراتب بلا بنك، لذا يجمّع الجدول حسب القسم. يحتاج تقسيم " +
      "البنوك إلى البنك في بيانات الرواتب." },
    { en: "The data holds the current run only, so there is no month " +
      "choice.", ar: "تحتوي البيانات على التشغيل الحالي فقط، فلا اختيار " +
      "للشهر." }],
  },
  {
    id: "headcount-by-nationality",
    name: { en: "Headcount by nationality and department",
      ar: "عدد الموظفين حسب الجنسية والقسم" },
    shows: { en: "People counted for each nationality.",
      ar: "عدد الأشخاص لكل جنسية." },
    dataset: DS.people,
    def: def(DS.people, ["nationality", "number"], { groupBy: "nationality",
      aggs: { number: "count" }, totals: true,
      sort: { col: "nationality", dir: "asc" } }),
    layout: { title: { en: "Headcount by nationality",
      ar: "عدد الموظفين حسب الجنسية" } },
    gaps: [{ en: "A report groups by one column, so the department " +
      "split is not in this table. Build it in the report builder.",
    ar: "يجمّع التقرير حسب عمود واحد، لذا لا يظهر تقسيم الأقسام هنا. " +
      "ابنِه في منشئ التقارير." }],
  },
  {
    id: "leave-liability",
    name: { en: "Leave balances and liability register",
      ar: "سجل أرصدة الإجازات والالتزام" },
    shows: { en: "Days accrued, taken, waiting and left for each person.",
      ar: "الأيام المستحقة والمأخوذة والمنتظرة والمتبقية لكل شخص." },
    dataset: DS.leave,
    def: def(DS.leave, ["employee", "department", "accrued", "taken",
      "pending", "available"], { totals: true,
      sort: { col: "employee", dir: "asc" } }),
    layout: { title: { en: "Leave balances and liability",
      ar: "أرصدة الإجازات والالتزام" }, landscape: true },
    gaps: [{ en: "The balances are in days. The value of those days is " +
      "not in this data, so no liability amount is shown.",
    ar: "الأرصدة بالأيام. قيمة هذه الأيام ليست في هذه البيانات، فلا " +
      "يظهر مبلغ التزام." }],
  },
  {
    id: "joiners-leavers",
    name: { en: "Joiners and leavers in a period",
      ar: "الملتحقون والمغادرون في فترة" },
    shows: { en: "Each joiner and leaver with the date, for the month.",
      ar: "كل ملتحق ومغادر مع التاريخ، للشهر." },
    dataset: DS.moves,
    def: def(DS.moves, ["employee", "department", "movement", "date"],
      { sort: { col: "date", dir: "asc" } }),
    period: { col: "date", mode: "month" },
    layout: { title: { en: "Joiners and leavers",
      ar: "الملتحقون والمغادرون" } },
    gaps: [],
  },
  {
    id: "emirati-headcount",
    name: { en: "Emirati and non-Emirati headcount table",
      ar: "جدول عدد المواطنين وغير المواطنين" },
    shows: { en: "People counted for each nationality code; AE is " +
      "Emirati.", ar: "عدد الأشخاص لكل رمز جنسية؛ AE تعني مواطن." },
    dataset: DS.people,
    def: def(DS.people, ["nationality", "number"], { groupBy: "nationality",
      aggs: { number: "count" }, totals: true,
      sort: { col: "nationality", dir: "asc" } }),
    layout: { title: { en: "Emirati and non-Emirati headcount",
      ar: "عدد المواطنين وغير المواطنين" } },
    gaps: [{ en: "The data has no Emirati or non-Emirati column, so the " +
      "table lists each nationality and the two groups are read off it.",
    ar: "لا يوجد عمود مواطن أو غير مواطن في البيانات، فيسرد الجدول كل " +
      "جنسية وتُقرأ المجموعتان منه." }],
  },
  {
    id: "documents-expiring",
    name: { en: "Documents expiring in the next 90 days",
      ar: "المستندات التي تنتهي خلال 90 يوماً" },
    shows: { en: "Each document and the day it ends, soonest first.",
      ar: "كل مستند وتاريخ انتهائه، الأقرب أولاً." },
    dataset: DS.docs,
    def: def(DS.docs, ["holder", "department", "kind", "expires",
      "daysLeft"], { sort: { col: "expires", dir: "asc" } }),
    period: { col: "expires", mode: "ahead", days: 90 },
    layout: { title: { en: "Documents expiring in 90 days",
      ar: "المستندات المنتهية خلال 90 يوماً" } },
    gaps: [],
  },
  {
    id: "eos-register",
    name: { en: "End-of-service settlement register",
      ar: "سجل تسويات نهاية الخدمة" },
    shows: { en: "Each leaver with the department and last day.",
      ar: "كل مغادر مع القسم واليوم الأخير." },
    dataset: DS.moves,
    def: def(DS.moves, ["employee", "department", "movement", "date"],
      { filters: [{ col: "movement", op: "eq", value: "Leaver" }],
        sort: { col: "date", dir: "asc" } }),
    layout: { title: { en: "End-of-service settlements",
      ar: "تسويات نهاية الخدمة" } },
    gaps: [{ en: "There is no settlement dataset yet: service length, " +
      "gratuity and the amount paid are not in this table.",
    ar: "لا توجد بيانات تسويات بعد: مدة الخدمة والمكافأة والمبلغ " +
      "المدفوع ليست في هذا الجدول." }],
  },
];

const FILES = import.meta.glob<{ default?: readonly StatutoryTemplate[] }>(
  "../../../**/report-templates.ts", { eager: true });

/** The built-in layouts and every `report-templates.ts` contribution. */
export function allTemplates(
  files: Record<string, { default?: readonly StatutoryTemplate[] }> = FILES,
): readonly StatutoryTemplate[] {
  const out: StatutoryTemplate[] = [...BASE_TEMPLATES];
  const seen = new Set(out.map((t) => t.id));
  for (const path of Object.keys(files).sort()) {
    for (const t of files[path]?.default ?? []) {
      if (seen.has(t.id)) {
        throw new Error(`statutory template "${t.id}" is added twice ` +
          `(${path})`);
      }
      seen.add(t.id);
      out.push(t);
    }
  }
  return out;
}

export const templateById = (id: string): StatutoryTemplate | undefined =>
  allTemplates().find((t) => t.id === id);
