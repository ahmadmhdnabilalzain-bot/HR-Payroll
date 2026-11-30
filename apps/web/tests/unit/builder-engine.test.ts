import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL } from "../../src/demo/state";
import { csvOfSheets } from "../../src/lib/exportData";
import { toXlsx } from "../../src/lib/xlsx";
import {
  defaultDef, mayUse, resultPdfDoc, resultSheet, runReport, validateDef,
  viewerOf, visibleColumns,
} from "../../src/reports/builder/engine";
import type {
  BuilderDataset, DataRow, ReportDef, Viewer,
} from "../../src/reports/builder/types";
import { unzip } from "../helpers/unzip";

const ctx = { data: buildDemoSource().at({}), state: INITIAL };
const hr: Viewer = viewerOf({ role: "hr", seatGrants: [],
  hideAmounts: false });

const ROWS: DataRow[] = [
  { name: "Amal", dept: "Ops", age: 30, pay: 100001n, cost: 5n,
    joined: "2024-01-05" },
  { name: "Basem", dept: "Ops", age: 40, pay: 200003n, cost: 7n,
    joined: "2025-03-01" },
  { name: "=1+1", dept: "Fin", age: 50, pay: 300000n, cost: 11n,
    joined: "2023-07-09" },
  { name: "Dina", dept: "Fin", age: 20, pay: null, cost: 13n,
    joined: "2026-02-01" },
];
const DS: BuilderDataset = {
  id: "t", label: { en: "T", ar: "ت" }, source: { en: "s", ar: "م" },
  roles: ["hr", "gm"], explain: { en: "e", ar: "ش" },
  columns: [
    { id: "name", label: { en: "Name", ar: "الاسم" }, kind: "text" },
    { id: "dept", label: { en: "Dept", ar: "القسم" }, kind: "enum" },
    { id: "age", label: { en: "Age", ar: "العمر" }, kind: "number" },
    { id: "pay", label: { en: "Pay", ar: "الأجر" }, kind: "money",
      pay: true },
    { id: "cost", label: { en: "Cost", ar: "التكلفة" }, kind: "money" },
    { id: "joined", label: { en: "Joined", ar: "الالتحاق" }, kind: "date" },
  ],
  rows: () => ROWS,
};
const def = (p: Partial<ReportDef>): ReportDef => ({ dataset: "t",
  columns: ["name", "age"], filters: [], groupBy: null, aggs: {},
  sort: null, totals: false, ...p });
const run = (p: Partial<ReportDef>, v: Viewer = hr) =>
  runReport(def(p), DS, ctx, v);
const names = (p: Partial<ReportDef>): unknown[] =>
  run({ columns: ["name"], ...p }).rows.map((r) => r[0]);

describe("access", () => {
  it("lets a role or a grant use a dataset, pay only HR and GM", () => {
    const grant = viewerOf({ role: "employee",
      seatGrants: ["auditor_readonly"], hideAmounts: false });
    const ds: BuilderDataset = { ...DS, grants: ["auditor_readonly"] };
    expect(mayUse(ds, grant)).toBe(true);
    expect(mayUse(DS, grant)).toBe(false);
    expect(visibleColumns(ds, grant).map((c) => c.id))
      .toEqual(["name", "dept", "age", "cost", "joined"]);
    expect(visibleColumns(DS, hr).length).toBe(6);
  });
  it("builds a default and validates in plain words", () => {
    expect(defaultDef(DS, hr).columns.length).toBe(6);
    expect(validateDef(defaultDef(DS, hr), DS, hr)).toEqual([]);
    const bad = validateDef(def({ columns: [], filters: [
      { col: "age", op: "gt", value: "abc" },
      { col: "nope", op: "eq", value: "x" },
      { col: "joined", op: "between", value: "2024-01-01" }],
    aggs: { name: "sum" }, groupBy: "ghost" }), DS, hr);
    expect(bad.length).toBeGreaterThanOrEqual(5);
    expect(bad.join(" ")).toContain("Choose at least one column");
  });
});

describe("filters", () => {
  it("eq, ne, gt, lt, contains and between", () => {
    expect(names({ filters: [{ col: "dept", op: "eq", value: "ops" }] }))
      .toEqual(["Amal", "Basem"]);
    expect(names({ filters: [{ col: "dept", op: "ne", value: "Ops" }] }))
      .toEqual(["=1+1", "Dina"]);
    expect(names({ filters: [{ col: "age", op: "gt", value: "30" }] }))
      .toEqual(["Basem", "=1+1"]);
    expect(names({ filters: [{ col: "age", op: "lt", value: "30" }] }))
      .toEqual(["Dina"]);
    expect(names({ filters: [{ col: "name", op: "contains",
      value: "AS" }] })).toEqual(["Basem"]);
    expect(names({ filters: [{ col: "joined", op: "between",
      value: "2024-01-01", to: "2025-12-31" }] }))
      .toEqual(["Amal", "Basem"]);
  });
  it("reads money filters in AED, to the fil", () => {
    expect(names({ filters: [{ col: "pay", op: "gt",
      value: "2,000.02" }] })).toEqual(["Basem", "=1+1"]);
    expect(names({ filters: [{ col: "pay", op: "eq",
      value: "1000.01" }] })).toEqual(["Amal"]);
    expect(names({ filters: [{ col: "pay", op: "between",
      value: "1000", to: "2000.03" }] })).toEqual(["Amal", "Basem"]);
  });
  it("stacks filters", () => {
    expect(names({ filters: [
      { col: "dept", op: "eq", value: "Ops" },
      { col: "age", op: "gt", value: "35" }] })).toEqual(["Basem"]);
  });
});

describe("group, aggregates, sort and totals", () => {
  const g = (aggs: ReportDef["aggs"]) => run({
    columns: ["dept", "age", "pay", "cost"], groupBy: "dept", aggs,
    sort: { col: "dept", dir: "asc" } });
  it("groups with sum, count, avg, min and max", () => {
    const sum = g({});
    expect(sum.rows[0]!.map(String)).toEqual(["Fin", "70",
      "[object Object]", "[object Object]"]);
    expect(sum.rows[0]![2]).toEqual({ fils: 300000n });
    expect(sum.rows[1]![2]).toEqual({ fils: 300004n });
    expect(g({ age: "count" }).rows[1]![1]).toBe(2);
    expect(g({ age: "avg" }).rows[1]![1]).toBe(35);
    expect(g({ age: "min" }).rows[1]![1]).toBe(30);
    expect(g({ age: "max", pay: "max" }).rows[1]![1]).toBe(40);
    expect(g({ pay: "max" }).rows[1]![2]).toEqual({ fils: 200003n });
    expect(g({ pay: "count" }).rows[1]![2]).toBe(2);
    expect(g({}).columns.map((c) => c.kind))
      .toEqual(["enum", "number", "money", "money"]);
  });
  it("rounds an average half away from zero, in fils", () => {
    const ds = (vals: bigint[]): BuilderDataset => ({ ...DS,
      rows: () => vals.map((v) => ({ k: "a", m: v })),
      columns: [{ id: "k", label: { en: "K", ar: "ك" }, kind: "text" },
        { id: "m", label: { en: "M", ar: "م" }, kind: "money" }] });
    const avg = (vals: bigint[]) => runReport(def({ columns: ["k", "m"],
      groupBy: "k", aggs: { m: "avg" } }), ds(vals), ctx, hr).rows[0]![1];
    expect(avg([1n, 2n])).toEqual({ fils: 2n });
    expect(avg([-1n, -2n])).toEqual({ fils: -2n });
    expect(avg([1n, 1n, 2n])).toEqual({ fils: 1n });
    expect(avg([2n, 2n, 1n])).toEqual({ fils: 2n });
  });
  it("adds money exactly beyond the safe integer range", () => {
    const big = 9007199254740993n;
    const ds: BuilderDataset = { ...DS,
      rows: () => [{ k: "a", m: big }, { k: "a", m: 1n },
        { k: "b", m: big }],
      columns: [{ id: "k", label: { en: "K", ar: "ك" }, kind: "text" },
        { id: "m", label: { en: "M", ar: "م" }, kind: "money" }] };
    const r = runReport(def({ columns: ["k", "m"], totals: true }), ds,
      ctx, hr);
    expect(r.totals![1]).toEqual({ fils: big * 2n + 1n });
    const g2 = runReport(def({ columns: ["k", "m"], groupBy: "k" }), ds,
      ctx, hr);
    expect(g2.rows[0]![1]).toEqual({ fils: big + 1n });
  });
  it("sorts both ways, nulls last, and totals the foot", () => {
    expect(names({ sort: { col: "age", dir: "desc" } }))
      .toEqual(["=1+1", "Basem", "Amal", "Dina"]);
    expect(names({ sort: { col: "pay", dir: "asc" } }))
      .toEqual(["Amal", "Basem", "=1+1", "Dina"]);
    expect(names({ sort: { col: "pay", dir: "desc" } }))
      .toEqual(["=1+1", "Basem", "Amal", "Dina"]);
    const t = run({ columns: ["name", "age", "pay", "cost"],
      totals: true });
    expect(t.totals).toEqual(["Total", 140, { fils: 600004n },
      { fils: 36n }]);
    expect(t.rowCount).toBe(4);
    expect(run({ totals: false }).totals).toBeNull();
    const gt = g({});
    expect(gt.totals).toBeNull();
    const withTotals = run({ columns: ["dept", "age"], groupBy: "dept",
      totals: true });
    expect(withTotals.totals).toEqual(["Total", 140]);
  });
});

describe("files", () => {
  it("guards text that a spreadsheet would run as a formula", () => {
    const r = run({ columns: ["name", "pay"], totals: true });
    const sheet = resultSheet(r, "Staff", "Oct 2026");
    const csv = csvOfSheets([sheet]);
    expect(csv).toContain("'=1+1");
    expect(csv).not.toMatch(/(^|,)=1\+1/m);
    expect(csv).toContain("1000.01");
    expect(csv).toContain("6000.04");
    const x = unzip(toXlsx([sheet]));
    expect(Object.values(x).join("")).toContain("'=1+1");
  });
  it("draws the same rows in a PDF document, in both languages", () => {
    const r = run({ columns: ["name", "pay"], totals: true });
    const en = resultPdfDoc(r, "Staff", "en", "Oct 2026");
    const ar = resultPdfDoc(r, "Staff", "ar");
    expect(en.sections[0]!.table!.columns).toEqual(["Name", "Pay"]);
    expect(ar.sections[0]!.table!.columns).toEqual(["الاسم", "الأجر"]);
    expect(en.sections[0]!.table!.money).toEqual([1]);
    expect(en.hideAmounts).toBeUndefined();
  });
});
