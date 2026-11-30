import { describe, expect, it } from "vitest";
import { groupRows } from "@payroll/engine/analysis";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL } from "../../src/demo/state";
import {
  toColumnMeta, toEngineRow, runWithAnalysis,
} from "../../src/reports/builder/analysis-bridge";
import { BASE_DATASETS } from "../../src/reports/builder/datasets/index";
import {
  defaultDef, runReport, viewerOf, visibleColumns,
} from "../../src/reports/builder/engine";
import type {
  BuilderDataset, ReportDef, Viewer,
} from "../../src/reports/builder/types";

const ctx = { data: buildDemoSource().at({}), state: INITIAL };
const hr: Viewer = viewerOf({ role: "hr", seatGrants: [],
  hideAmounts: false });
const hidden: Viewer = viewerOf({ role: "hr", seatGrants: [],
  hideAmounts: true });

const ds = (id: string): BuilderDataset =>
  BASE_DATASETS.find((d) => d.id === id)!;
const people = ds("people");
const payroll = ds("payroll-lines");

const base = (d: BuilderDataset, p: Partial<ReportDef>): ReportDef => ({
  dataset: d.id, columns: [], filters: [], groupBy: null, aggs: {},
  sort: null, totals: false, ...p });

describe("saved views are unchanged", () => {
  it("a definition without the new fields is exactly runReport", () => {
    for (const d of BASE_DATASETS) {
      const plain = defaultDef(d, hr);
      expect(runWithAnalysis(plain, d, ctx, hr))
        .toEqual(runReport(plain, d, ctx, hr));
      const first = visibleColumns(d, hr)
        .find((c) => c.kind === "text" || c.kind === "enum");
      if (first === undefined) continue;
      const grouped = { ...plain, groupBy: first.id, totals: true };
      expect(runWithAnalysis(grouped, d, ctx, hr))
        .toEqual(runReport(grouped, d, ctx, hr));
    }
  });

  it("the new fields set to off change nothing", () => {
    const def = base(payroll, { columns: ["department", "net"],
      groupBy: "department", totals: true });
    const off = { ...def, groupBy2: null, chart: false, pivot: false };
    expect(runWithAnalysis(off, payroll, ctx, hr))
      .toEqual(runReport(def, payroll, ctx, hr));
  });
});

describe("one level: engine and builder agree to the fil", () => {
  function engineSums(d: BuilderDataset, g: string, m: string,
    agg: "sum" | "avg" | "min" | "max" | "count") {
    const cols = visibleColumns(d, hr);
    const rows = d.rows(ctx).map((r) => toEngineRow(r, cols));
    const types = new Map(cols.map((c) => [c.id, toColumnMeta(c).type]));
    const out = groupRows(rows, [{ column: g }],
      [{ column: m, agg }], (k) => types.get(k) ?? "number");
    return new Map(out.map((r) => [String(r[g] ?? ""), r[`${agg}:${m}`]]));
  }

  const cases: [BuilderDataset, string, string][] = [
    [payroll, "department", "net"],
    [payroll, "department", "gross"],
    [payroll, "held", "deductions"],
    [people, "department", "basic"],
    [people, "nationality", "gross"],
  ];
  for (const [d, g, m] of cases) {
    for (const agg of ["sum", "avg", "min", "max"] as const) {
      it(`${d.id} by ${g}: ${agg} of ${m}`, () => {
        const def = base(d, { columns: [g, m], groupBy: g,
          aggs: { [m]: agg } });
        const built = runReport(def, d, ctx, hr);
        const expected = engineSums(d, g, m, agg);
        expect(built.rows.length).toBe(expected.size);
        for (const row of built.rows) {
          const cell = row[1];
          const fils = typeof cell === "object" ? cell.fils : null;
          expect(fils).toBe(expected.get(String(row[0])));
        }
      });
    }
  }
});

describe("second grouping level", () => {
  const def = base(people, { columns: ["department", "nationality", "gross",
    "number"], groupBy: "department", groupBy2: "nationality",
  aggs: { gross: "sum", number: "count" }, totals: true });

  it("groups by two columns and keeps fils as bigint", () => {
    const r = runWithAnalysis(def, people, ctx, hr);
    expect(r.columns.map((c) => c.id))
      .toEqual(["department", "nationality", "gross", "number"]);
    expect(r.columns[2]?.kind).toBe("money");
    expect(r.columns[3]?.kind).toBe("number");
    const people0 = people.rows(ctx).length;
    const counts = r.rows.reduce((n, row) => n + Number(row[3]), 0);
    expect(counts).toBe(people0);
    const sum = r.rows.reduce((n, row) => {
      const c = row[2];
      return n + (typeof c === "object" ? c.fils : 0n);
    }, 0n);
    const direct = people.rows(ctx).reduce((n, row) =>
      n + BigInt(row.gross ?? 0n), 0n);
    expect(sum).toBe(direct);
    const total = r.totals?.[2];
    expect(typeof total === "object" ? total.fils : null).toBe(direct);
    expect(r.totals?.[0]).toBe("Total");
  });

  it("applies the builder's filters before grouping", () => {
    const some = people.rows(ctx)[0]!.department as string;
    const f = { ...def, filters: [{ col: "department", op: "eq" as const,
      value: some }] };
    const r = runWithAnalysis(f, people, ctx, hr);
    expect(new Set(r.rows.map((row) => row[0]))).toEqual(new Set([some]));
  });

  it("adds a pivot and a chart when asked", () => {
    const r = runWithAnalysis({ ...def, pivot: true, chart: true },
      people, ctx, hr);
    expect(r.pivot?.columnKeys.length).toBeGreaterThan(0);
    expect(r.pivot?.money).toBe(true);
    const direct = people.rows(ctx).reduce((n, row) =>
      n + BigInt(row.gross ?? 0n), 0n);
    expect(r.pivot?.grandTotal).toBe(direct);
    expect(r.chart?.data.length).toBeGreaterThan(0);
    expect(r.chart?.series.every((s) => s.stacked)).toBe(true);
  });

  it("pivots a sum, adding the grand total in fils", () => {
    const d = { ...def, columns: ["department", "nationality", "gross"],
      aggs: { gross: "sum" as const }, pivot: true };
    const r = runWithAnalysis(d, people, ctx, hr);
    const direct = people.rows(ctx).reduce((n, row) =>
      n + BigInt(row.gross ?? 0n), 0n);
    expect(r.pivot?.grandTotal).toBe(direct);
  });

  it("charts one level and keeps the builder's table", () => {
    const one = base(payroll, { columns: ["department", "net"],
      groupBy: "department" });
    const r = runWithAnalysis({ ...one, chart: true }, payroll, ctx, hr);
    expect(r.rows).toEqual(runReport(one, payroll, ctx, hr).rows);
    expect(r.chart?.series.map((s) => s.key)).toEqual(["net"]);
    expect(r.chart?.series[0]?.type).toBe("money");
    expect(typeof r.chart?.data[0]?.net).toBe("bigint");
  });

  it("says a pivot needs two grouping columns", () => {
    const one = base(people, { columns: ["department", "number"],
      groupBy: "department", pivot: true });
    const r = runWithAnalysis(one, people, ctx, hr);
    expect(r.pivot).toBeUndefined();
    expect(r.notes.length).toBe(1);
  });

  it("ignores a second grouping on an amount, with a note", () => {
    const bad = { ...def, groupBy2: "gross" };
    const r = runWithAnalysis(bad, people, ctx, hr);
    expect(r.columns.map((c) => c.id)).toEqual(
      runReport(bad, people, ctx, hr).columns.map((c) => c.id));
    expect(r.notes.length).toBe(1);
  });
});

describe("masking holds for the new parts", () => {
  const def = base(payroll, { columns: ["department", "held", "net",
    "employee"], groupBy: "department", groupBy2: "held",
  aggs: { net: "sum" }, chart: true, pivot: true, totals: true });

  it("hidden amounts leave no money in the table, chart or pivot", () => {
    const r = runWithAnalysis(def, payroll, ctx, hidden);
    expect(r.columns.map((c) => c.id)).not.toContain("net");
    expect(JSON.stringify(r.rows, (_k, v) =>
      typeof v === "bigint" ? `big:${v}` : v)).not.toContain("big:");
    expect(r.notes.length).toBeGreaterThan(0);
    const series = r.chart?.series.map((s) => s.type) ?? [];
    expect(series.every((t) => t === "number")).toBe(true);
    expect(r.pivot?.money).toBe(false);
  });

  it("a seat that may not read pay never sends it to the engine", () => {
    const grant: Viewer = viewerOf({ role: "employee",
      seatGrants: ["finance_officer"], hideAmounts: false });
    const r = runWithAnalysis(def, payroll, ctx, grant);
    expect(r.columns.map((c) => c.id)).not.toContain("net");
    expect(r.refused).toContain("net");
  });

  it("an IT seat sees no amounts either", () => {
    const it0: Viewer = viewerOf({ role: "it", seatGrants: [],
      hideAmounts: false });
    const r = runWithAnalysis(def, payroll, ctx, it0);
    expect(r.rows.length).toBe(0);
  });
});
