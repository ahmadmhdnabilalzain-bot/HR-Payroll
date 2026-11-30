import { describe, expect, it } from "vitest";
import { isSum, contractProblems } from "../../src/components/explain/types";
import { buildPdfBytes } from "../../src/pdf/engine/layout";
import { withViewer } from "../../src/pdf/DownloadPdf";
import { explainOrder, explainSum } from "../../src/purchase/commit-explain";
import {
  ALL, choices, commitAll, filterRows, FIGURES, groupRows, signedNoOrder,
  sumOf,
} from "../../src/purchase/commit-rows";
import { commitCells, commitDoc } from "../../src/purchase/commit-table";
import { explainPerf } from "../../src/purchase/perf-explain";
import { arrivedOn, perfRows } from "../../src/purchase/perf-rows";
import { perfCells, perfDoc } from "../../src/purchase/perf-table";
import { pctText, qtyText, lastStamp } from "../../src/purchase/report-ctx";
import { overviewFigures } from "../../src/purchase/report-overview";
import { PURCHASE_INITIAL } from "../../src/purchase/model";
import { latin1, pdfText } from "../helpers/pdf-text";
import { ctx, P, TODAY } from "./purchase-rep-fixture";

const c = ctx();
const rows = commitAll(c);
const by = (n: string) => rows.find((r) => r.order.number === n)!;
const NO_WAIT = { reqs: [], orders: [], due: [], bills: [] };

describe("commitments", () => {
  it("lists only orders in force, newest first", () => {
    expect(rows.map((r) => r.order.number)).toEqual(["PO-0003", "PO-0002",
      "PO-0001"]);
  });

  it("works out an order not received at all", () => {
    const r = by("PO-0001");
    expect([r.ordered, r.received, r.billed, r.open, r.accrued])
      .toEqual([100_000, 0, 0, 100_000, 0]);
    expect(r.overdue).toBe(true);
    expect(r.supplier).toBe("Alpha Trading");
    expect(r.centre).toBe("Administration");
  });

  it("works out an order partly received and part billed", () => {
    const r = by("PO-0002");
    expect(r.ordered).toBe(110_000);
    expect(r.received).toBe(60_000);
    expect(r.billed).toBe(25_000);
    expect(r.open).toBe(85_000);
    expect(r.accrued).toBe(35_000);
    expect(r.overdue).toBe(false);
  });

  it("an entered bill (not handed over) bills nothing", () => {
    expect(by("PO-0002").roll.billed.l3 ?? 0).toBe(0);
  });

  it("works out an order fully received and billed", () => {
    const r = by("PO-0003");
    expect([r.ordered, r.received, r.billed, r.open, r.accrued])
      .toEqual([60_000, 60_000, 60_000, 0, 0]);
    expect(r.overdue).toBe(false);
  });

  it("adds up the totals", () => {
    expect(sumOf(rows)).toEqual({ ordered: 270_000, received: 120_000,
      billed: 85_000, open: 185_000, accrued: 35_000 });
  });

  it("filters by supplier, cost centre and overdue", () => {
    expect(filterRows(rows, { ...ALL, supplier: "sup-b" }).length).toBe(1);
    expect(filterRows(rows, { ...ALL, centre: "ADM" }).map((r) =>
      r.order.number)).toEqual(["PO-0003", "PO-0001"]);
    expect(filterRows(rows, { ...ALL, overdue: true }).map((r) =>
      r.order.number)).toEqual(["PO-0001"]);
    expect(filterRows(rows, ALL).length).toBe(3);
  });

  it("totals by supplier and by cost centre", () => {
    const s = groupRows(rows, "supplier");
    expect(s.map((g) => [g.label, g.ordered, g.open, g.accrued])).toEqual([
      ["Alpha Trading", 210_000, 185_000, 35_000],
      ["Beta Supplies", 60_000, 0, 0]]);
    const k = groupRows(rows, "centre");
    expect(k.map((g) => [g.key, g.ordered, g.rows.length])).toEqual([
      ["ADM", 160_000, 2], ["OPS", 110_000, 1]]);
  });

  it("lists signed-off requisitions with no order", () => {
    const ws = signedNoOrder(c);
    expect(ws.map((w) => w.req.number)).toEqual(["REQ-0001"]);
    expect(ws[0]!.estimate).toBe(4_500);
  });

  it("offers the filters the rows hold", () => {
    const x = choices(rows);
    expect(x.suppliers.map((s) => s.id)).toEqual(["sup-a", "sup-b"]);
    expect(x.centres.map((s) => s.id)).toEqual(["ADM", "OPS"]);
  });

  it("explains every figure with steps that add up to it", () => {
    for (const r of rows) {
      for (const f of FIGURES) {
        const e = explainOrder(c, r, f);
        expect(isSum(e)).toBe(true);
        expect(contractProblems(e)).toEqual([]);
        expect(e.result.value).toEqual({ kind: "money",
          fils: BigInt(r[f]) });
        expect(e.summary).not.toBe("");
      }
    }
    const t = explainSum(c, rows, "open", "total", "All");
    expect(contractProblems(t)).toEqual([]);
    expect(t.steps.map((s) => s.text)).toContain("PO-0002, Alpha Trading");
  });

  it("an empty slice gives no rows and zero totals", () => {
    const e = ctx(PURCHASE_INITIAL);
    expect(commitAll(e)).toEqual([]);
    expect(signedNoOrder(e)).toEqual([]);
    expect(sumOf([]).open).toBe(0);
    expect(groupRows([], "supplier")).toEqual([]);
  });

  it("draws cells with amounts in fils and the overdue word", () => {
    const cells = commitCells(c, by("PO-0001"));
    expect(cells[0]).toBe("PO-0001");
    expect(cells[6]).toEqual({ fils: 100_000n });
    expect(cells[9]).toBe("Overdue");
  });
});

describe("commitments PDF", () => {
  const doc = () => commitDoc(c, rows, groupRows(rows, "supplier"),
    "supplier", signedNoOrder(c));
  const text = (d = doc()) => pdfText(buildPdfBytes(d)).join("\n");

  it("is the same bytes for the same rows", () => {
    expect(latin1(buildPdfBytes(doc()))).toBe(latin1(buildPdfBytes(doc())));
  });

  it("holds the title, orders, suppliers and the open requisition", () => {
    const t = text();
    for (const want of ["Commitments and open orders", "PO-0001",
      "PO-0003", "Alpha Trading", "Totals by supplier", "REQ-0001",
      "Signed off, no order yet", "1,850.00"]) {
      expect(t).toContain(want);
    }
    expect(doc().landscape).toBe(true);
    expect(doc().generatedOn).toBe(TODAY);
  });

  it("masks every amount while amounts are hidden", () => {
    const t = text(withViewer(doc(), { hideAmounts: true, role: "hr" }));
    expect(t).not.toContain("1,850.00");
    expect(t).not.toContain("1,000.00");
    expect(t).toContain("PO-0001");
  });

  it("is Arabic in Arabic", () => {
    const d = commitDoc(ctx(P, "ar"), rows, [], "centre", []);
    expect(d.lang).toBe("ar");
    expect(d.title).toBe("الالتزامات والأوامر المفتوحة");
  });
});

describe("supplier performance", () => {
  const rs = perfRows(c);
  const a = rs.find((r) => r.supplierId === "sup-a")!;
  const b = rs.find((r) => r.supplierId === "sup-b")!;

  it("lists suppliers with an order, by name", () => {
    expect(rs.map((r) => r.name)).toEqual(["Alpha Trading",
      "Beta Supplies"]);
  });

  it("counts orders and open orders, drafts aside", () => {
    expect(a.orders.length).toBe(2);
    expect(a.open.length).toBe(2);
    expect(b.orders.length).toBe(1);
  });

  it("finds the day an order was all in", () => {
    expect(arrivedOn(P, P.orders[2]!)).toEqual({ on: "2026-11-08",
      complete: true });
    expect(arrivedOn(P, P.orders[1]!)).toEqual({ on: "2026-11-12",
      complete: false });
    expect(arrivedOn(P, P.orders[0]!)).toEqual({ on: null,
      complete: false });
  });

  it("counts deliveries by the promised date, and late ones", () => {
    expect(a.perf.deliveries).toBe(2);
    expect(a.perf.onTime).toBe(1);
    expect(a.perf.onTimeBp).toBe(5_000);
    expect(b.perf.deliveries).toBe(1);
    expect(b.perf.onTime).toBe(0);
    expect(b.perf.late).toBe(1);
    expect(b.perf.avgLateDays).toBe(2);
  });

  it("compares bills with the order price", () => {
    expect(a.perf.priceVarianceFils).toBe(500);
    expect(a.perf.priceVarianceBp).toBe(200);
    expect(a.prices.map((x) => x.diff)).toEqual([500]);
    expect(b.perf.priceVarianceFils).toBe(0);
    expect(a.spend).toBe(25_500);
    expect(b.spend).toBe(60_000);
  });

  it("sorts by on-time rate and by price difference", () => {
    expect(perfRows(c, "onTime").map((r) => r.supplierId))
      .toEqual(["sup-a", "sup-b"]);
    expect(perfRows(c, "variance").map((r) => r.supplierId))
      .toEqual(["sup-a", "sup-b"]);
  });

  it("explains each figure; money workings add up", () => {
    for (const f of ["orders", "onTime", "variance", "spend",
      "open"] as const) {
      const e = explainPerf(c, a, f);
      expect(contractProblems(e)).toEqual([]);
      expect(e.summary.length).toBeGreaterThan(10);
    }
    expect(explainPerf(c, a, "onTime").result.value).toEqual({
      kind: "text", text: "1 of 2 (50.0%)" });
    expect(explainPerf(c, a, "variance").summary).toContain("+2.0%");
  });

  it("uses neutral words, never a rating", () => {
    const words = JSON.stringify(rs.flatMap((r) => (["orders", "onTime",
      "variance", "spend", "open"] as const).map((f) =>
      explainPerf(c, r, f))), (_k, v: unknown) =>
      typeof v === "bigint" ? String(v) : v);
    expect(words).not.toMatch(
      /\b(rating|score|compliant|compliance|good|poor|bad)\b/i);
  });

  it("draws cells and a PDF that repeats", () => {
    expect(perfCells(c, a)).toEqual(["Alpha Trading", 2, "1 of 2 (50.0%)",
      "+2.0%", { fils: 500n, signed: true }, { fils: 25_500n }, 2]);
    const d = perfDoc(c, rs);
    expect(latin1(buildPdfBytes(d))).toBe(latin1(buildPdfBytes(d)));
    expect(pdfText(buildPdfBytes(d)).join("\n")).toContain("Beta Supplies");
  });

  it("is empty with no orders", () => {
    expect(perfRows(ctx(PURCHASE_INITIAL))).toEqual([]);
  });
});

describe("overview and helpers", () => {
  it("counts the tiles", () => {
    expect(overviewFigures(c, NO_WAIT)).toEqual({ reqsWaiting: 0,
      ordersWaiting: 0, toReceive: 2, toMatch: 1, openTotal: 185_000,
      overdue: 1 });
    expect(overviewFigures(ctx(PURCHASE_INITIAL), NO_WAIT).openTotal)
      .toBe(0);
  });

  it("writes quantities, percentages and the last date", () => {
    expect(qtyText(2_500)).toBe("2.5");
    expect(qtyText(10_000)).toBe("10");
    expect(pctText(7_500)).toBe("75.0%");
    expect(pctText(-125, true)).toBe("-1.3%");
    expect(lastStamp(P)).toBe("2026-11-14");
    expect(lastStamp(PURCHASE_INITIAL)).toBe("");
  });
});
