import { describe, expect, it } from "vitest";
import {
  BUILDER_DATASETS, datasetById, datasetsFor, mergeDatasets,
} from "../../src/reports/builder/datasets";
import { viewerOf } from "../../src/reports/builder/engine";
import type { BuilderDataset } from "../../src/reports/builder/types";

const extra = (id: string): BuilderDataset => ({ id,
  label: { en: "Extra", ar: "إضافي" }, source: { en: "s", ar: "م" },
  roles: ["hr"], explain: { en: "e", ar: "ش" },
  columns: [{ id: "a", label: { en: "A", ar: "أ" }, kind: "text" }],
  rows: () => [{ a: "x" }] });
const base = BUILDER_DATASETS;

describe("dataset registry", () => {
  it("has the base datasets, with unique ids", () => {
    const ids = BUILDER_DATASETS.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ["people", "payroll-lines", "leave", "overtime",
      "document-expiries", "headcount-movements"]) {
      expect(ids).toContain(id);
      expect(datasetById(id)?.id).toBe(id);
    }
    expect(datasetById("nope")).toBeUndefined();
  });
  it("extends from another array", () => {
    const merged = mergeDatasets([["base", base],
      ["session/report-datasets.ts", [extra("x1"), extra("x2")]]]);
    expect(merged.length).toBe(base.length + 2);
    expect(merged.map((d) => d.id)).toContain("x2");
  });
  it("throws on a repeated id, naming both owners", () => {
    expect(() => mergeDatasets([["owner-a", [extra("dup")]],
      ["owner-b", [extra("dup")]]])).toThrow(/"dup".*owner-a.*owner-b/);
    const first = base[0]!;
    expect(() => mergeDatasets([["base", base],
      ["other/report-datasets.ts", [extra(first.id)]]]))
      .toThrow(/other\/report-datasets\.ts/);
  });
  it("has English and Arabic for every word, and unique columns", () => {
    for (const d of BUILDER_DATASETS) {
      for (const w of [d.label, d.source, d.explain]) {
        expect(w.en.trim(), d.id).not.toBe("");
        expect(w.ar.trim(), d.id).not.toBe("");
        expect(w.ar, d.id).toMatch(/[؀-ۿ]/);
      }
      const ids = d.columns.map((c) => c.id);
      expect(new Set(ids).size, d.id).toBe(ids.length);
      for (const c of d.columns) {
        expect(c.label.en.trim(), `${d.id}.${c.id}`).not.toBe("");
        expect(c.label.ar, `${d.id}.${c.id}`).toMatch(/[؀-ۿ]/);
        if (c.pay === true) expect(c.kind).toBe("money");
      }
      expect(d.roles.length).toBeGreaterThan(0);
      expect(d.roles).not.toContain("it");
      expect(d.roles).not.toContain("employee");
    }
  });
  it("offers a seat only what it may use", () => {
    const v = (role: "hr" | "it" | "employee") => viewerOf({ role,
      seatGrants: [], hideAmounts: false });
    expect(datasetsFor(v("hr")).length).toBe(BUILDER_DATASETS.length);
    expect(datasetsFor(v("it"))).toEqual([]);
    expect(datasetsFor(v("employee"))).toEqual([]);
    const fin = viewerOf({ role: "employee",
      seatGrants: ["finance_officer"], hideAmounts: false });
    expect(datasetsFor(fin).map((d) => d.id)).toContain("department-cost");
  });
  it("does not type in numbers: rows come from the demo", async () => {
    const { buildDemoSource } = await import(
      "../../src/demo/data/adapter");
    const { INITIAL } = await import("../../src/demo/state");
    const ctx = { data: buildDemoSource().at({}), state: INITIAL };
    const people = datasetById("people")!.rows(ctx);
    expect(people.length).toBe(ctx.data.people.people().length);
    const pay = datasetById("payroll-lines")!.rows(ctx);
    const net = pay.reduce<bigint>((n, r) =>
      n + (typeof r["net"] === "bigint" ? r["net"] : 0n), 0n);
    const gross = ctx.data.headline().grossTotalFils;
    expect(pay.reduce<bigint>((n, r) => n +
      (typeof r["gross"] === "bigint" ? r["gross"] : 0n), 0n))
      .toBe(gross);
    expect(net).toBe(ctx.data.headline().netTotalFils);
  });
});
