import { describe, expect, it } from "vitest";
import { buildChart, MAX_STACKS } from "./chart";
import type { ReportDefinition, ReportResult } from "./types";

const base: ReportDefinition = { dataset: "x", columns: [], filters: [], groupBy: [], measures: [], chart: "bar" };

describe("buildChart", () => {
  it("one level: one series per total of the same kind", () => {
    const result: ReportResult = {
      columns: [
        { key: "customer", label: "Customer", type: "text" },
        { key: "sum:total", label: "Total total", type: "money" },
        { key: "count:number", label: "Count", type: "number" },
      ],
      rows: [
        { customer: "A", "sum:total": 10, "count:number": 1 },
        { customer: null, "sum:total": 5, "count:number": 2 },
      ],
      totals: {},
      matched: 3,
      truncated: false,
      grouped: true,
    };
    const chart = buildChart(result, { ...base, groupBy: [{ column: "customer" }] });
    expect(chart.series.map((s) => s.key)).toEqual(["sum:total"]);
    expect(chart.data).toEqual([
      { __x: "A", "sum:total": 10 },
      { __x: "(none)", "sum:total": 5 },
    ]);
  });

  it("two levels: stacks the largest second-level values and folds the rest into Other", () => {
    const rows = Array.from({ length: 9 }, (_, i) => ({
      month: i < 5 ? "2026-01" : "2026-02",
      person: `P${i}`,
      "sum:v": 100 - i,
    }));
    const result: ReportResult = {
      columns: [
        { key: "month", label: "Month", type: "text" },
        { key: "person", label: "Person", type: "text" },
        { key: "sum:v", label: "V", type: "money" },
      ],
      rows,
      totals: {},
      matched: 9,
      truncated: false,
      grouped: true,
    };
    const chart = buildChart(result, {
      ...base,
      groupBy: [{ column: "month", bucket: "month" }, { column: "person" }],
    });
    expect(chart.series).toHaveLength(MAX_STACKS + 1);
    expect(chart.series.at(-1)?.label).toBe("Other");
    expect(chart.data).toHaveLength(2);
    expect(chart.data[1].other).toBe(94 + 93 + 92); // P6 to P8 fall outside the top six (P0 to P5)
    expect(chart.data[0].s0).toBe(100);
    expect(chart.data[0].other).toBe(0);
  });
});
