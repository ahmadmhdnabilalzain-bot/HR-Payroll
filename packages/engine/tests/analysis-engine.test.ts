import { describe, expect, it } from "vitest";
import {
  aggregate, applyFilters, bucketDate, dateRangeOf, groupRows,
  resolveDateValue, runDefinition, sortRows, validateDefinition,
  type DatasetMeta, type ReportDefinition, type Row,
} from "../src/analysis";
import { EngineError } from "../src/errors";

const dataset: DatasetMeta = {
  key: "invoices",
  label: "Sales invoices",
  dateColumn: "date",
  columns: [
    { key: "number", label: "Number", type: "text" },
    { key: "customer", label: "Customer", type: "text" },
    { key: "status", label: "Status", type: "enum",
      options: ["POSTED", "PAID", "VOID"] },
    { key: "date", label: "Date", type: "date" },
    { key: "total", label: "Total", type: "money" },
    { key: "days", label: "Days overdue", type: "number" },
  ],
};
const typeOf = (k: string) =>
  dataset.columns.find((c) => c.key === k)!.type;

const rows: Row[] = [
  { number: "INV-1", customer: "Alpha", status: "POSTED",
    date: "2026-01-15", total: 10000n, days: 10 },
  { number: "INV-2", customer: "Beta", status: "PAID",
    date: "2026-02-03", total: 25050n, days: 0 },
  { number: "INV-3", customer: "Alpha", status: "PAID",
    date: "2026-02-20", total: 4950n, days: null },
  { number: "INV-4", customer: "Gamma", status: "VOID",
    date: "2026-04-01", total: 100000n, days: 0 },
  { number: "INV-5", customer: null, status: "POSTED",
    date: "2025-12-31", total: 10n, days: 45 },
];
const today = "2026-11-15";

function def(partial: Partial<ReportDefinition>): ReportDefinition {
  return { dataset: "invoices", columns: ["number", "total"], filters: [],
    groupBy: [], measures: [], chart: "none", ...partial };
}

function codeOf(fn: () => unknown): string {
  try { fn(); } catch (e) {
    if (e instanceof EngineError) return e.code;
    throw e;
  }
  return "NO_ERROR";
}

describe("validateDefinition", () => {
  it("accepts a clean definition and drops duplicates", () => {
    const clean = validateDefinition(dataset,
      def({ columns: ["number", "number", "total"] }));
    expect(clean.columns).toEqual(["number", "total"]);
  });

  it("refuses columns that are not in the catalogue", () => {
    expect(codeOf(() => validateDefinition(dataset,
      def({ columns: ["passwordHash"] })))).toBe("ANALYSIS_UNKNOWN_COLUMN");
    expect(codeOf(() => validateDefinition(dataset, def({
      filters: [{ column: "secret", op: "eq", value: "x" }] }))))
      .toBe("ANALYSIS_UNKNOWN_COLUMN");
  });

  it("refuses operators that do not suit the column type", () => {
    expect(codeOf(() => validateDefinition(dataset, def({
      filters: [{ column: "total", op: "contains", value: "1" }] }))))
      .toBe("ANALYSIS_OP_NOT_FOR_TYPE");
    expect(codeOf(() => validateDefinition(dataset, def({
      filters: [{ column: "status", op: "gt", value: "PAID" }] }))))
      .toBe("ANALYSIS_OP_NOT_FOR_TYPE");
  });

  it("checks filter values by type", () => {
    const bad = (f: ReportDefinition["filters"][number]) =>
      codeOf(() => validateDefinition(dataset, def({ filters: [f] })));
    expect(bad({ column: "total", op: "gt", value: "abc" }))
      .toBe("ANALYSIS_BAD_AMOUNT");
    expect(bad({ column: "days", op: "gt", value: "abc" }))
      .toBe("ANALYSIS_BAD_NUMBER");
    expect(bad({ column: "date", op: "gt", value: "31/01/2026" }))
      .toBe("ANALYSIS_BAD_DATE");
    expect(bad({ column: "status", op: "eq", value: "DRAFTISH" }))
      .toBe("ANALYSIS_BAD_ENUM");
    expect(bad({ column: "status", op: "in", values: [] }))
      .toBe("ANALYSIS_NEED_VALUE");
  });

  it("limits grouping to two levels and refuses grouping by amounts", () => {
    expect(codeOf(() => validateDefinition(dataset, def({ groupBy: [
      { column: "customer" }, { column: "status" }, { column: "number" },
    ] })))).toBe("ANALYSIS_GROUP_LEVELS");
    expect(codeOf(() => validateDefinition(dataset,
      def({ groupBy: [{ column: "total" }] })))).toBe("ANALYSIS_GROUP_AMOUNT");
  });

  it("only counts text columns and defaults date buckets to month", () => {
    expect(codeOf(() => validateDefinition(dataset, def({
      groupBy: [{ column: "status" }],
      measures: [{ column: "customer", agg: "sum" }] }))))
      .toBe("ANALYSIS_MEASURE_NOT_AMOUNT");
    const clean = validateDefinition(dataset,
      def({ groupBy: [{ column: "date" }] }));
    expect(clean.groupBy[0]).toEqual({ column: "date", bucket: "month" });
  });

  it("drops a sort on a key not in the report and caps the limit", () => {
    const clean = validateDefinition(dataset,
      def({ sort: { key: "customer", dir: "asc" }, limit: 999999 }));
    expect(clean.sort).toBeUndefined();
    expect(clean.limit).toBe(5000);
  });

  it("carries the code and the column in the error detail", () => {
    try {
      validateDefinition(dataset, def({ columns: ["nope"] }));
    } catch (e) {
      expect((e as EngineError).detail).toEqual(
        { what: "column", column: "nope" });
    }
  });
});

describe("dates", () => {
  it("resolves relative values", () => {
    expect(resolveDateValue("today", today)).toBe("2026-11-15");
    expect(resolveDateValue("-30d", today)).toBe("2026-10-16");
    expect(resolveDateValue("-12m", today)).toBe("2025-11-15");
    expect(resolveDateValue("start-of-year", today)).toBe("2026-01-01");
    expect(resolveDateValue("start-of-last-year", today))
      .toBe("2025-01-01");
    expect(resolveDateValue("start-of-month", today)).toBe("2026-11-01");
    expect(resolveDateValue("2026-03-04", today)).toBe("2026-03-04");
  });

  it("clamps a months-back date to the end of a short month", () => {
    expect(resolveDateValue("-1m", "2026-03-31")).toBe("2026-02-28");
    expect(resolveDateValue("-14m", "2026-03-31")).toBe("2025-01-31");
  });

  it("refuses a value that is not a date", () => {
    expect(codeOf(() => resolveDateValue("soon", today)))
      .toBe("ANALYSIS_BAD_DATE_VALUE");
  });

  it("buckets by month, quarter and year", () => {
    expect(bucketDate("2026-02-20", "month")).toBe("2026-02");
    expect(bucketDate("2026-02-20", "quarter")).toBe("2026 Q1");
    expect(bucketDate("2026-12-31", "quarter")).toBe("2026 Q4");
    expect(bucketDate("2026-12-31", "year")).toBe("2026");
  });

  it("derives the date range for the data source query", () => {
    const range = dateRangeOf(def({ filters: [{ column: "date",
      op: "between", value: "2026-01-01", value2: "2026-03-31" }] }),
    "date", today);
    expect(range).toEqual({ from: "2026-01-01", to: "2026-03-31" });
    expect(dateRangeOf(def({ filters: [{ column: "date", op: "gt",
      value: "-30d" }] }), "date", today)).toEqual({ from: "2026-10-16" });
    expect(dateRangeOf(def({}), "date", today)).toEqual({});
  });
});

describe("filters", () => {
  const run = (filters: ReportDefinition["filters"]) =>
    applyFilters(rows, dataset, filters, today).map((r) => r.number);

  it("equals and not equals ignore case on text", () => {
    expect(run([{ column: "customer", op: "eq", value: "alpha" }]))
      .toEqual(["INV-1", "INV-3"]);
    expect(run([{ column: "customer", op: "neq", value: "Alpha" }]))
      .toEqual(["INV-2", "INV-4", "INV-5"]);
  });

  it("contains, in list and is empty", () => {
    expect(run([{ column: "customer", op: "contains", value: "MM" }]))
      .toEqual(["INV-4"]);
    expect(run([{ column: "status", op: "in", values: ["PAID", "VOID"] }]))
      .toEqual(["INV-2", "INV-3", "INV-4"]);
    expect(run([{ column: "customer", op: "empty" }])).toEqual(["INV-5"]);
    expect(run([{ column: "days", op: "notEmpty" }]))
      .toEqual(["INV-1", "INV-2", "INV-4", "INV-5"]);
  });

  it("compares numbers, amounts and dates, excluding empty cells", () => {
    expect(run([{ column: "total", op: "gt", value: "100" }]))
      .toEqual(["INV-2", "INV-4"]);
    expect(run([{ column: "days", op: "lt", value: "5" }]))
      .toEqual(["INV-2", "INV-4"]);
    expect(run([{ column: "total", op: "between", value: "49.5",
      value2: "100" }])).toEqual(["INV-1", "INV-3"]);
    expect(run([{ column: "date", op: "between", value: "2026-02-01",
      value2: "2026-02-28" }])).toEqual(["INV-2", "INV-3"]);
    expect(run([{ column: "date", op: "lt", value: "2026-01-01" }]))
      .toEqual(["INV-5"]);
  });

  it("matches an amount exactly in fils", () => {
    expect(run([{ column: "total", op: "eq", value: "0.10" }]))
      .toEqual(["INV-5"]);
    expect(run([{ column: "total", op: "eq", value: "1,000" }]))
      .toEqual(["INV-4"]);
  });

  it("combines filters with and", () => {
    expect(run([
      { column: "customer", op: "eq", value: "Alpha" },
      { column: "status", op: "eq", value: "PAID" },
    ])).toEqual(["INV-3"]);
  });
});

describe("aggregation", () => {
  it("aggregates numbers and rounds, ignoring empty cells", () => {
    expect(aggregate([0.1, 0.2], "sum")).toBe(0.3);
    expect(aggregate([1, null, 3], "avg")).toBe(2);
    expect(aggregate([1, null, 3], "count")).toBe(3);
    expect(aggregate([5, 2, 9], "min")).toBe(2);
    expect(aggregate([5, 2, 9], "max")).toBe(9);
    expect(aggregate([], "sum")).toBe(0);
    expect(aggregate([null], "avg")).toBeNull();
  });

  it("aggregates money in whole fils, half away from zero", () => {
    expect(aggregate([10n, 20n], "sum", "money")).toBe(30n);
    expect(aggregate([1n, 2n], "avg", "money")).toBe(2n);
    expect(aggregate([-1n, -2n], "avg", "money")).toBe(-2n);
    expect(aggregate([1n, null, 2n, 4n], "avg", "money")).toBe(2n);
    expect(aggregate([5n, 2n, 9n], "min", "money")).toBe(2n);
    expect(aggregate([], "sum", "money")).toBe(0n);
    expect(aggregate([null], "max", "money")).toBeNull();
  });

  it("groups by two levels with date buckets", () => {
    const grouped = groupRows(rows,
      [{ column: "date", bucket: "month" }, { column: "status" }],
      [{ column: "total", agg: "sum" }], typeOf);
    expect(grouped).toContainEqual(
      { date: "2026-02", status: "PAID", "sum:total": 30000n });
    expect(grouped).toContainEqual(
      { date: "2025-12", status: "POSTED", "sum:total": 10n });
    expect(grouped).toHaveLength(4);
  });

  it("counts rows when no totals are chosen and keeps empty keys null", () => {
    const grouped = groupRows(rows, [{ column: "customer" }], [], typeOf);
    expect(grouped).toContainEqual({ customer: "Alpha", "count:customer": 2 });
    expect(grouped).toContainEqual({ customer: null, "count:customer": 1 });
  });

  it("sorts with empty values last", () => {
    const sorted = sortRows(rows, { key: "days", dir: "desc" })
      .map((r) => r.number);
    expect(sorted).toEqual(["INV-5", "INV-1", "INV-2", "INV-4", "INV-3"]);
  });
});

describe("runDefinition", () => {
  it("returns grouped rows, totals and a top-N limit", () => {
    const definition = validateDefinition(dataset, def({
      groupBy: [{ column: "customer" }],
      measures: [{ column: "total", agg: "sum" }],
      sort: { key: "sum:total", dir: "desc" }, limit: 2 }));
    const result = runDefinition(dataset, definition, rows, today);
    expect(result.rows).toEqual([
      { customer: "Gamma", "sum:total": 100000n },
      { customer: "Beta", "sum:total": 25050n },
    ]);
    expect(result.totals["sum:total"]).toBe(140010n);
    expect(result.matched).toBe(5);
    expect(result.truncated).toBe(false);
    expect(result.columns.map((c) => c.label)).toEqual(["Customer", "Total"]);
    expect(result.columns[1]).toMatchObject({ agg: "sum", type: "money" });
    const counted = runDefinition(dataset, validateDefinition(dataset, def({
      groupBy: [{ column: "customer" }],
      measures: [{ column: "number", agg: "count" }] })), rows, today);
    expect(counted.columns[1]).toMatchObject({ agg: "count", type: "number" });
  });

  it("recomputes an average total instead of adding group averages", () => {
    const d = validateDefinition(dataset, def({
      groupBy: [{ column: "customer" }],
      measures: [{ column: "total", agg: "avg" }] }));
    const result = runDefinition(dataset, d, rows, today);
    expect(result.totals["avg:total"]).toBe(28002n); // 140010 / 5
  });

  it("caps detail rows at 5,000 and says so", () => {
    const many: Row[] = Array.from({ length: 5003 },
      (_, i) => ({ number: `N${i}`, total: 1n }));
    const result = runDefinition(dataset,
      validateDefinition(dataset, def({})), many, today);
    expect(result.rows).toHaveLength(5000);
    expect(result.truncated).toBe(true);
    expect(result.totals.total).toBe(5003n);
  });
});
