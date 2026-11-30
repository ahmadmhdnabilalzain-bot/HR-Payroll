import { describe, expect, it } from "vitest";
import {
  buildChart, MAX_STACKS, pivotResult, type ReportDefinition,
  type ReportResult,
} from "../src/analysis";

const base: ReportDefinition = { dataset: "x", columns: [], filters: [],
  groupBy: [], measures: [], chart: "bar" };

describe("buildChart", () => {
  it("one level: one series per total of the same kind", () => {
    const result: ReportResult = {
      columns: [
        { key: "customer", label: "Customer", type: "text" },
        { key: "sum:total", label: "Total", type: "money", agg: "sum" },
        { key: "count:number", label: "Number", type: "number",
          agg: "count" },
      ],
      rows: [
        { customer: "A", "sum:total": 1000n, "count:number": 1 },
        { customer: null, "sum:total": 500n, "count:number": 2 },
      ],
      totals: {}, matched: 3, truncated: false, grouped: true,
    };
    const chart = buildChart(result,
      { ...base, groupBy: [{ column: "customer" }] });
    expect(chart.series.map((s) => s.key)).toEqual(["sum:total"]);
    expect(chart.series[0]).toMatchObject({ type: "money", agg: "sum" });
    expect(chart.data).toEqual([
      { __x: "A", "sum:total": 1000n },
      { __x: null, "sum:total": 500n },
    ]);
  });

  it("two levels: stacks the largest second-level values, rest Other", () => {
    const rows = Array.from({ length: 9 }, (_, i) => ({
      month: i < 5 ? "2026-01" : "2026-02", person: `P${i}`,
      "sum:v": BigInt(100 - i),
    }));
    const result: ReportResult = {
      columns: [
        { key: "month", label: "Month", type: "text" },
        { key: "person", label: "Person", type: "text" },
        { key: "sum:v", label: "V", type: "money", agg: "sum" },
      ],
      rows, totals: {}, matched: 9, truncated: false, grouped: true,
    };
    const chart = buildChart(result, { ...base, groupBy: [
      { column: "month", bucket: "month" }, { column: "person" }] });
    expect(chart.series).toHaveLength(MAX_STACKS + 1);
    expect(chart.series.at(-1)?.other).toBe(true);
    expect(chart.data).toHaveLength(2);
    // P6 to P8 fall outside the top six (P0 to P5).
    expect(chart.data[1]?.other).toBe(94n + 93n + 92n);
    expect(chart.data[0]?.s0).toBe(100n);
    expect(chart.data[0]?.other).toBe(0n);
  });

  it("an ungrouped list charts the first text column", () => {
    const result: ReportResult = {
      columns: [
        { key: "name", label: "Name", type: "text" },
        { key: "pay", label: "Pay", type: "money" },
      ],
      rows: [{ name: "A", pay: 5n }, { name: "B", pay: 7n }],
      totals: {}, matched: 2, truncated: false, grouped: false,
    };
    const chart = buildChart(result, base);
    expect(chart.data).toEqual([
      { __x: "A", pay: 5n }, { __x: "B", pay: 7n }]);
  });

  it("clips the categories at 40", () => {
    const result: ReportResult = {
      columns: [{ key: "k", label: "K", type: "text" },
        { key: "n", label: "N", type: "number" }],
      rows: Array.from({ length: 45 }, (_, i) => ({ k: `c${i}`, n: i })),
      totals: {}, matched: 45, truncated: false, grouped: true,
    };
    const chart = buildChart(result, { ...base, groupBy: [{ column: "k" }] });
    expect(chart.data).toHaveLength(40);
    expect(chart.clipped).toBe(true);
  });
});

describe("pivotResult", () => {
  const result: ReportResult = {
    columns: [
      { key: "dept", label: "Dept", type: "text" },
      { key: "month", label: "Month", type: "text", bucket: "month" },
      { key: "sum:cost", label: "Cost", type: "money", agg: "sum" },
    ],
    rows: [
      { dept: "Ops", month: "2026-01", "sum:cost": 100n },
      { dept: "Ops", month: "2026-02", "sum:cost": 50n },
      { dept: "Fin", month: "2026-02", "sum:cost": 70n },
      { dept: null, month: "2026-01", "sum:cost": 5n },
    ],
    totals: {}, matched: 4, truncated: false, grouped: true,
  };
  const two: ReportDefinition = { ...base, groupBy: [
    { column: "dept" }, { column: "month", bucket: "month" }] };

  it("lays the second group across and adds fils up", () => {
    const p = pivotResult(result, two)!;
    expect(p.columnKeys).toEqual(["2026-01", "2026-02"]);
    expect(p.rows.map((r) => r.key)).toEqual(["Ops", "Fin", null]);
    expect(p.rows[0]?.cells).toEqual([100n, 50n]);
    expect(p.rows[1]?.cells).toEqual([null, 70n]);
    expect(p.rows[0]?.total).toBe(150n);
    expect(p.columnTotals).toEqual([105n, 120n]);
    expect(p.grandTotal).toBe(225n);
  });

  it("gives no totals for a mean, which does not add up", () => {
    const avg: ReportResult = { ...result, columns: result.columns.map(
      (c) => c.agg === undefined ? c : { ...c, agg: "avg" as const }) };
    const p = pivotResult(avg, two)!;
    expect(p.grandTotal).toBeNull();
    expect(p.rows[0]?.total).toBeNull();
    expect(p.rows[0]?.cells).toEqual([100n, 50n]);
  });

  it("needs two grouping levels", () => {
    expect(pivotResult(result, { ...base,
      groupBy: [{ column: "dept" }] })).toBeNull();
  });
});
