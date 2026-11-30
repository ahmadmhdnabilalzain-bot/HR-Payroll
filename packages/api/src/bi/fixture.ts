import type { DatasetProvider } from "./port";
import type { BiCell, BiDataset } from "./types";

const w = (en: string, ar: string) => ({ en, ar });
const col = (id: string, en: string, ar: string, kind: "text" | "money",
  pay = false) => ({ id, label: w(en, ar), kind, pay });

/** In-memory fixture provider: for tests and demos only. */
export const FIXTURE_DATASETS: readonly BiDataset[] = [
  { id: "headcount", label: w("Headcount", "عدد الموظفين"), columns: [
    col("number", "Number", "الرقم", "text"),
    col("department", "Department", "القسم", "text"),
    col("netPay", "Net pay", "صافي الراتب", "money", true)] },
  { id: "assets", label: w("Assets", "الأصول"), columns: [
    col("tag", "Tag", "الوسم", "text"),
    col("note", "Note", "ملاحظة", "text")] },
];

const ROWS: Record<string, readonly (readonly BiCell[])[]> = {
  headcount: [["E-001", "Finance", "9000.50"],
    ["E-002", "=HYPERLINK(1)", "7000.00"], ["E-003", "Sales", null]],
  assets: [["A-1", "+cmd"], ["A-2", "ok"]],
};

export const fixtureProvider: DatasetProvider = {
  datasets: () => FIXTURE_DATASETS,
  rows: async (id) => ROWS[id] ?? [],
};
