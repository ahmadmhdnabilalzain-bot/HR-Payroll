import { beforeAll, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { INITIAL, type Role } from "../../src/demo/state";
import type { GrantId } from "../../src/nav/seats";
import { csvOfSheets, sheetsFor } from "../../src/lib/exportData";
import { filsDecimal } from "../../src/lib/csv";
import { toXlsx } from "../../src/lib/xlsx";
import { fils } from "@payroll/engine";
import { ensureArabicFonts } from "../../src/pdf/engine/arabic/fonts";
import { buildPdfBytes } from "../../src/pdf/engine/layout";
import { BUILDER_DATASETS } from "../../src/reports/builder/datasets";
import {
  mayUse, resultPdfDoc, resultSheet, runReport, viewerOf,
  visibleColumns,
} from "../../src/reports/builder/engine";
import type {
  BuilderDataset, ReportDef, RunResult, Viewer,
} from "../../src/reports/builder/types";
import { MONEY_MASK, amountsHidden } from "../../src/ui/mask";
import { pdfText } from "../helpers/pdf-text";
import { unzip } from "../helpers/unzip";

const ctx = { data: buildDemoSource().at({}), state: INITIAL };

beforeAll(async () => {
  await loadTimeSource();
  await ensureArabicFonts();
});

interface Seat { name: string; role: Role; grants: readonly GrantId[] }
const grant = (g: GrantId): Seat => ({ name: `employee + ${g}`,
  role: "employee", grants: [g] });
const SEATS: readonly Seat[] = [
  { name: "hr", role: "hr", grants: [] },
  { name: "gm", role: "gm", grants: [] },
  { name: "manager", role: "manager", grants: [] },
  { name: "employee", role: "employee", grants: [] },
  { name: "it", role: "it", grants: [] },
  grant("finance_officer"), grant("accountant"),
  grant("auditor_readonly"), grant("chairman_readonly"),
];

const isAmount = (c: { kind: string; pay?: boolean }): boolean =>
  c.kind === "money" || c.pay === true;
const payAllowed = (v: Viewer): boolean => v.role === "hr" || v.role === "gm";

const def = (ds: BuilderDataset, p: Partial<ReportDef>): ReportDef => ({
  dataset: ds.id, columns: ds.columns.map((c) => c.id), filters: [],
  groupBy: null, aggs: {}, sort: null, totals: true, ...p });

/** Every way a real amount could be written, from the raw rows. */
function amountTexts(ds: BuilderDataset): string[] {
  const out = new Set<string>();
  const cols = ds.columns.filter(isAmount).map((c) => c.id);
  for (const r of ds.rows(ctx)) {
    for (const id of cols) {
      const v = r[id];
      if (typeof v !== "bigint" || v < 1000n) continue;
      const plain = filsDecimal(fils(v));
      out.add(plain);
      const [whole, frac] = plain.split(".");
      out.add(`${Number(whole).toLocaleString("en-US")}.${frac}`);
    }
  }
  return [...out];
}

function allText(r: RunResult, title: string): string[] {
  const sheet = resultSheet(r, title, "Oct");
  const viaViewer = (v: Viewer | undefined) =>
    csvOfSheets(sheetsFor([sheet], v));
  return [
    viaViewer(undefined),
    Object.values(unzip(toXlsx([sheet]))).join("\n"),
    pdfText(buildPdfBytes(resultPdfDoc(r, title, "en", "Oct"))).join("\n"),
    JSON.stringify(r.rows, (_, x) => typeof x === "bigint"
      ? x.toString() : x),
  ];
}

describe.each(SEATS)("seat $name", (seat) => {
  describe.each([false, true])("hide amounts %s", (hide) => {
    const v = viewerOf({ role: seat.role, seatGrants: seat.grants,
      hideAmounts: hide });
    const hidden = amountsHidden(v);

    it("applies the rule to every column of every dataset", () => {
      for (const ds of BUILDER_DATASETS) {
        const readable = new Set(visibleColumns(ds, v).map((c) => c.id));
        const full = runReport(def(ds, {}), ds, ctx, v);
        if (!mayUse(ds, v)) {
          expect(full.rows, ds.id).toEqual([]);
          expect(full.columns, ds.id).toEqual([]);
          expect(full.refused.length, ds.id).toBe(ds.columns.length);
          continue;
        }
        const data = ds.rows(ctx);
        expect(full.rowCount, ds.id).toBe(data.length);
        for (const c of ds.columns) {
          const where = `${ds.id}.${c.id}`;
          const one = runReport(def(ds, { columns: [c.id] }), ds, ctx, v);
          if (c.pay === true && !payAllowed(v)) {
            // Pay never reaches a seat other than HR or GM.
            expect(readable.has(c.id), where).toBe(false);
            expect(one.columns, where).toEqual([]);
            expect(one.refused, where).toContain(c.id);
            expect(full.columns.map((x) => x.id), where)
              .not.toContain(c.id);
            expect(full.refused, where).toContain(c.id);
            continue;
          }
          expect(one.columns.map((x) => x.id), where).toEqual([c.id]);
          expect(one.refused, where).toEqual([]);
          const col = one.columns[0]!;
          if (isAmount(c) && hidden) {
            expect(col.masked, where).toBe(true);
            for (const row of one.rows) expect(row, where)
              .toEqual([MONEY_MASK]);
            expect(one.totals, where).toEqual([MONEY_MASK]);
          } else {
            expect(col.masked, where).toBe(false);
            for (const row of one.rows) {
              expect(row[0], where).not.toBe(MONEY_MASK);
              if (c.kind === "money" && row[0] !== "") {
                expect(typeof row[0], where).toBe("object");
              }
            }
          }
        }
      }
    });

    it("never writes a masked amount into a file", () => {
      for (const ds of BUILDER_DATASETS) {
        if (!mayUse(ds, v)) continue;
        const r = runReport(def(ds, {}), ds, ctx, v);
        const texts = allText(r, ds.label.en);
        const pdfAr = pdfText(buildPdfBytes(resultPdfDoc(r, ds.label.en,
          "ar"))).join("\n");
        texts.push(pdfAr);
        const amounts = amountTexts(ds);
        const maskedIds = new Set(r.columns.filter((c) => c.masked)
          .map((c) => c.id));
        const shownIds = r.columns.filter((c) => !c.masked &&
          ds.columns.find((x) => x.id === c.id)?.kind === "money");
        if (maskedIds.size > 0) {
          for (const t of texts) {
            expect(t, ds.id).toContain(MONEY_MASK.slice(0, 3));
            for (const a of amounts) {
              // A masked column's amounts appear nowhere; only amounts
              // in a column that is shown (none while hidden) may.
              expect(t.includes(a), `${ds.id}: ${a}`).toBe(false);
            }
          }
          expect(shownIds, ds.id).toEqual([]);
        }
        if (!payAllowed(v)) {
          for (const c of ds.columns.filter((x) => x.pay === true)) {
            for (const t of texts) {
              for (const a of amountTexts({ ...ds, columns: [c] })) {
                expect(t.includes(a), `${ds.id}.${c.id} ${a}`).toBe(false);
              }
            }
          }
        }
      }
    });

    it("ignores a filter, sort or group on a masked or refused column",
      () => {
        for (const ds of BUILDER_DATASETS) {
          if (!mayUse(ds, v)) continue;
          const readable = new Set(visibleColumns(ds, v).map((c) => c.id));
          const plain = runReport(def(ds, { totals: false }), ds, ctx, v);
          for (const c of ds.columns.filter(isAmount)) {
            const blocked = !readable.has(c.id) || hidden;
            if (!blocked) continue;
            const where = `${ds.id}.${c.id}`;
            const f = runReport(def(ds, { totals: false, filters: [
              { col: c.id, op: "gt", value: "1" }] }), ds, ctx, v);
            expect(f.rows, where).toEqual(plain.rows);
            expect(f.rowCount, where).toBe(plain.rowCount);
            expect(f.notes.length, where).toBeGreaterThan(0);
            const s = runReport(def(ds, { totals: false, sort: {
              col: c.id, dir: "desc" } }), ds, ctx, v);
            expect(s.rows, where).toEqual(plain.rows);
            expect(s.notes.length, where).toBeGreaterThan(0);
            const first = ds.columns.find((x) => !isAmount(x) &&
              readable.has(x.id))!;
            const g = runReport(def(ds, { totals: false,
              columns: [first.id], groupBy: c.id }), ds, ctx, v);
            const flat = runReport(def(ds, { totals: false,
              columns: [first.id] }), ds, ctx, v);
            expect(g.rows, where).toEqual(flat.rows);
            expect(g.notes.length, where).toBeGreaterThan(0);
            // The notes themselves carry no amount.
            for (const n of g.notes) expect(n.en).not.toMatch(/\d{3}/);
          }
        }
      });

    it("masks a group sum, average and the totals row", () => {
      for (const ds of BUILDER_DATASETS) {
        if (!mayUse(ds, v)) continue;
        const readable = new Set(visibleColumns(ds, v).map((c) => c.id));
        const key = ds.columns.find((c) => !isAmount(c) &&
          c.kind !== "number" && readable.has(c.id));
        if (key === undefined) continue;
        for (const c of ds.columns.filter((x) => isAmount(x) &&
          readable.has(x.id))) {
          for (const agg of ["sum", "avg", "min", "max"] as const) {
            const r = runReport(def(ds, { columns: [key.id, c.id],
              groupBy: key.id, aggs: { [c.id]: agg } }), ds, ctx, v);
            const where = `${ds.id}.${c.id} ${agg}`;
            expect(r.columns.length, where).toBe(2);
            for (const row of r.rows) {
              if (hidden) expect(row[1], where).toBe(MONEY_MASK);
              else expect(typeof row[1] === "object" ||
                row[1] === "", where).toBe(true);
            }
            if (hidden) expect(r.totals![1], where).toBe(MONEY_MASK);
          }
        }
      }
    });
  });
});

describe("the reports engine, whatever the seat", () => {
  it("IT reads no amount from any dataset", () => {
    const it0 = viewerOf({ role: "it", seatGrants: [],
      hideAmounts: false });
    for (const ds of BUILDER_DATASETS) {
      expect(mayUse(ds, it0), ds.id).toBe(false);
      const r = runReport(def(ds, {}), ds, ctx, it0);
      expect(r.rows, ds.id).toEqual([]);
    }
  });
  it("a grant never adds a pay column", () => {
    const grants: GrantId[] = ["finance_officer", "accountant",
      "auditor_readonly", "chairman_readonly", "compliance_officer"];
    for (const g of grants) {
      const v = viewerOf({ role: "manager", seatGrants: [g],
        hideAmounts: false });
      for (const ds of BUILDER_DATASETS) {
        expect(visibleColumns(ds, v).some((c) => c.pay === true), ds.id)
          .toBe(false);
      }
    }
  });
  it("shows amounts to HR when they are not hidden", () => {
    const v = viewerOf({ role: "hr", seatGrants: [], hideAmounts: false });
    const ds = BUILDER_DATASETS.find((d) => d.id === "payroll-lines")!;
    const r = runReport(def(ds, { columns: ["employee", "net"] }), ds,
      ctx, v);
    expect(r.rows.length).toBeGreaterThan(20);
    expect(typeof r.rows[0]![1]).toBe("object");
    const net = ctx.data.headline().netTotalFils;
    expect(r.totals![1]).toEqual({ fils: net });
  });
  it("control: unhidden amounts do reach HR's files", () => {
    const v = viewerOf({ role: "hr", seatGrants: [], hideAmounts: false });
    for (const id of ["payroll-lines", "department-cost", "overtime"]) {
      const ds = BUILDER_DATASETS.find((d) => d.id === id)!;
      expect(ds.rows(ctx).length, id).toBeGreaterThan(0);
      const r = runReport(def(ds, {}), ds, ctx, v);
      const [csv, xlsx, pdf] = allText(r, id);
      const seen = amountTexts(ds);
      expect(seen.length, id).toBeGreaterThan(0);
      expect(seen.some((a) => csv!.includes(filsDecimal(fils(
        BigInt(Math.round(Number(a.replace(/,/g, "")) * 100)))))), id)
        .toBe(true);
      expect(xlsx!.length, id).toBeGreaterThan(0);
      expect(pdf!.length, id).toBeGreaterThan(0);
    }
  });
});
