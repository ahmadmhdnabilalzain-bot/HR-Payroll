const AT = "2026-11-30T08:00:00.000Z";
const DS = { id: "headcount",
  label: { en: "Headcount", ar: "عدد الموظفين" },
  columns: [
    { id: "number", label: { en: "Number", ar: "الرقم" }, kind: "text",
      pay: false },
    { id: "department", label: { en: "Department", ar: "القسم" },
      kind: "text", pay: false }] };

/** One valid example per BI feed response schema. */
export const BI_EXAMPLES: Readonly<Record<string, unknown>> = {
  BiDataset: DS,
  BiDatasetList: { items: [DS] },
  BiFeed: { dataset: "headcount", generatedAt: AT,
    columns: [{ id: "number", kind: "text" },
      { id: "department", kind: "text" }],
    rows: [["E-001", "Finance"], ["E-002", "Operations"]],
    maskedColumns: [], rowCount: 2, nextCursor: null },
};
