import { AS_OF } from "@payroll/demo-data";
import { addDays } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain/types";
import { sheetsOfPdf } from "../../src/lib/exportData";
import { PAYABLES_INITIAL, type Bill, type World } from
  "../../src/payables/model";
import { world } from "../../src/payables/world";
import { explainAge, explainWaiting } from
  "../../src/purchase/ageing-explain";
import type { Seat } from "../../src/payables/access";
import {
  AGE_BUCKETS, ageBucket, ageingOf, seesAgeing, type AgeRow,
} from "../../src/purchase/ageing-rows";
import { perfRows } from "../../src/purchase/perf-rows";
import { ageCells, ageingPart, perfDoc } from
  "../../src/purchase/perf-table";
import type { RepCtx } from "../../src/purchase/report-ctx";
import { ctx, PAY } from "./purchase-rep-fixture";

/**
 * Supplier ageing, worked out by hand: Payables' booked, unpaid bills
 * by days past due on the demo's day; boundaries at 0/1, 30/31,
 * 60/61, 90/91; no due date; paid, declined, draft and waiting out.
 */
const TODAY = "2026-11-20";
const before = (n: number): string => addDays(TODAY, -n);

const bill = (id: string, supplierId: string, dueDate: string,
  net: number, vat: number | null, state: Bill["state"] = "booked")
  : Bill => ({ id, supplierId, number: id.toUpperCase(),
  issueDate: "2026-06-01", dueDate, lines: [{ id: `${id}-l`,
    description: "Goods", net, vat, account: "6110", taxCode: "SR" }],
  printedTotal: null, state, source: "hand", fromDraft: null,
  fileHash: null, dupReason: "", by: "emp-f", on: "2026-06-01",
  submittedBy: null, decidedBy: null, decidedOn: null, decideReason: "" });

const W = (bills: Bill[]): World => ({ ...PAY, bills });

const at = (w: World | null, today = TODAY): RepCtx =>
  ({ ...ctx(), pay: w, today });

const BILLS = [
  bill("a0", "sup-a", TODAY, 10_000, 500),
  bill("a1", "sup-a", before(1), 20_000, 1_000),
  bill("a30", "sup-a", before(30), 30_000, 0),
  bill("a31", "sup-a", before(31), 40_000, 2_000),
  bill("b60", "sup-b", before(60), 50_000, 2_500),
  bill("b61", "sup-b", before(61), 60_000, 3_000),
  bill("b90", "sup-b", before(90), 70_000, 3_500),
  bill("b91", "sup-b", before(91), 80_000, 4_000),
  bill("bnd", "sup-b", "", 9_000, null),
  bill("a-fut", "sup-a", addDays(TODAY, 10), 1_000, 50),
  bill("a-paid", "sup-a", before(200), 99_000, 0, "paid"),
  bill("a-draft", "sup-a", before(5), 98_000, 0, "draft"),
  bill("a-wait", "sup-a", before(5), 97_000, 0, "waiting"),
  bill("b-dec", "sup-b", before(120), 96_000, 0, "declined"),
];

describe("ageing buckets", () => {
  it("puts days past due in the right column", () => {
    expect([-5, 0, 1, 30, 31, 60, 61, 90, 91, 400].map(ageBucket))
      .toEqual(["notDue", "notDue", "d30", "d30", "d60", "d60", "d90",
        "d90", "over90", "over90"]);
  });

  it("ages each supplier's booked, unpaid bills at their gross", () => {
    const g = ageingOf(at(W(BILLS)))!;
    const a = g.rows.find((r) => r.supplierId === "sup-a")!;
    const b = g.rows.find((r) => r.supplierId === "sup-b")!;
    expect(a.by).toEqual({ notDue: 10_500 + 1_050, d30: 21_000 + 30_000,
      d60: 42_000, d90: 0, over90: 0, noDue: 0 });
    expect(a.total).toBe(104_550);
    expect(a.oldest).toBe(31);
    expect(a.bills.map((x) => x.bill.id)).toEqual(["a31", "a30", "a1",
      "a0", "a-fut"]);
    expect(b.by).toEqual({ notDue: 0, d30: 0, d60: 52_500,
      d90: 63_000 + 73_500, over90: 84_000, noDue: 9_000 });
    expect(b.total).toBe(282_000);
    expect(b.oldest).toBe(91);
    expect(b.bills.find((x) => x.bill.id === "bnd")?.daysLate).toBeNull();
  });

  it("leaves out paid, declined, draft and waiting bills", () => {
    const g = ageingOf(at(W(BILLS)))!;
    const ids = g.rows.flatMap((r) => r.bills.map((x) => x.bill.id));
    for (const out of ["a-paid", "b-dec", "a-draft", "a-wait"]) {
      expect(ids).not.toContain(out);
    }
    expect(g.waiting.map((x) => x.id)).toEqual(["a-draft", "a-wait"]);
  });

  it("adds up: rows to the totals row, columns to the total", () => {
    const g = ageingOf(at(W(BILLS)))!;
    const sum = (f: (r: AgeRow) => number): number =>
      g.rows.reduce((n, r) => n + f(r), 0);
    for (const k of AGE_BUCKETS) {
      expect(g.totals.by[k]).toBe(sum((r) => r.by[k]));
    }
    expect(g.totals.total).toBe(386_550);
    expect(g.totals.total).toBe(sum((r) => r.total));
    for (const r of [...g.rows, g.totals]) {
      expect(AGE_BUCKETS.reduce((n, k) => n + r.by[k], 0)).toBe(r.total);
    }
    expect(g.totals.oldest).toBe(91);
  });

  it("sorts by total owed or by the oldest overdue", () => {
    const c = at(W([...BILLS, bill("c1", "sup-c", before(2),
      900_000, 0)]));
    expect(ageingOf(c, "total")!.rows.map((r) => r.supplierId))
      .toEqual(["sup-c", "sup-b", "sup-a"]);
    expect(ageingOf(c, "oldest")!.rows.map((r) => r.supplierId))
      .toEqual(["sup-b", "sup-a", "sup-c"]);
  });

  it("is null when Payables is off, empty when nothing is owed", () => {
    expect(ageingOf(at(null))).toBeNull();
    const g = ageingOf(at(W([])))!;
    expect(g.rows).toEqual([]);
    expect(g.totals.total).toBe(0);
  });

  it("explains every figure, and the sums check", () => {
    const c = at(W(BILLS));
    const g = ageingOf(c)!;
    for (const r of [...g.rows, g.totals]) {
      for (const f of [...AGE_BUCKETS, "total", "oldest"] as const) {
        const e = explainAge(c, r, f);
        expect([f, contractProblems(e)]).toEqual([f, []]);
        expect(e.rules[0]?.citation)
          .toBe("Our own working, from Payables' bills here");
      }
    }
    const b = g.rows.find((r) => r.supplierId === "sup-b")!;
    const e = explainAge(c, b, "d90");
    expect(e.inputs.map((x) => x.from)).toEqual([
      "Payables bill, at #/payables/bills/b90",
      "Payables bill, at #/payables/bills/b61"]);
    expect(contractProblems(explainWaiting(c, g.waiting))).toEqual([]);
  });

  it("puts the same rows in the PDF and the download", () => {
    const c = at(W(BILLS));
    const g = ageingOf(c)!;
    const doc = perfDoc(c, perfRows(c), g);
    const sec = doc.sections.find((x) =>
      x.heading === "Supplier ageing: what is owed")!;
    expect(sec.table?.rows).toEqual(g.rows.map((r) => ageCells(c, r)));
    expect(sec.table?.total).toEqual(ageCells(c, g.totals));
    expect(sec.table?.money).toEqual([1, 2, 3, 4, 5, 6, 7]);
    const sheets = sheetsOfPdf(doc);
    expect(sheets.some((x) => x.name === "Supplier ageing: what is owed"))
      .toBe(true);
    const off = perfDoc(at(null), [], null).sections.at(-1)!;
    expect(off.paragraphs).toEqual(["Payables is off, so there are no " +
      "supplier bills to age here."]);
  });
});

describe("ageing of the seeded Payables world", () => {
  const today = AS_OF;
  const w = world(PAYABLES_INITIAL);
  const c: RepCtx = { ...ctx(), pay: w, today, supplier: (id) =>
    w.suppliers.find((x) => x.id === id)?.name ?? "" };

  it("is worked out at the demo's day", () => {
    expect(today).toBe("2026-10-27");
    const g = ageingOf(c)!;
    expect(g.rows.map((r) => [r.supplierId, r.total])).toEqual([
      ["sup-s4", 1_260_000], ["sup-s5", 472_500]]);
    // TT-2026-221 (sup-s5) fell due on 15 Oct: 12 days past due.
    expect(g.totals.by).toEqual({ notDue: 1_260_000, d30: 472_500,
      d60: 0, d90: 0, over90: 0, noDue: 0 });
    expect(g.totals.total).toBe(1_732_500);
    expect(g.totals.oldest).toBe(12);
    const s5 = g.rows.find((r) => r.supplierId === "sup-s5")!;
    expect(s5.bills.map((x) => [x.bill.id, x.daysLate, x.bucket]))
      .toEqual([["bill-s3", 12, "d30"]]);
    expect(g.rows.find((r) => r.supplierId === "sup-s4")!.oldest)
      .toBeNull();
    expect(g.waiting.map((b) => b.id)).toEqual(["bill-s6"]);
  });
});

describe("who sees supplier ageing", () => {
  const seat = (role: Seat["role"]): Seat =>
    ({ role, grants: [], readOnly: false });
  const TITLE = "Supplier ageing: what is owed";

  it("only the seats Payables lets in", () => {
    expect(seesAgeing(seat("hr"))).toBe(true);
    expect(seesAgeing(seat("gm"))).toBe(true);
    expect(seesAgeing(seat("manager"))).toBe(false);
    expect(seesAgeing(seat("employee"))).toBe(false);
    expect(seesAgeing({ ...seat("gm"), readOnly: true })).toBe(false);
  });

  it("leaves the ageing out of the manager's PDF", () => {
    const c = at(W(BILLS));
    const rows = perfRows(c);
    expect(ageingPart(c, seat("manager"), "total")).toBeUndefined();
    const doc = perfDoc(c, rows, ageingPart(c, seat("manager"), "total"));
    expect(doc.sections.some((x) => x.heading === TITLE)).toBe(false);
    expect(JSON.stringify(doc, (_k, v: unknown) => typeof v === "bigint"
      ? String(v) : v)).not.toContain("Supplier ageing");
    for (const r of ["hr", "gm"] as const) {
      const d = perfDoc(c, rows, ageingPart(c, seat(r), "total"));
      expect(d.sections.some((x) => x.heading === TITLE)).toBe(true);
    }
  });

  it("says so in the PDF when the ageing cannot be worked out", () => {
    const c: RepCtx = { ...at(W(BILLS)), supplier: () => {
      throw new Error("boom");
    } };
    expect(ageingPart(c, seat("hr"), "total")).toBe("error");
    const sec = perfDoc(c, [], ageingPart(c, seat("hr"), "total"))
      .sections.find((x) => x.heading === TITLE)!;
    expect(sec.paragraphs).toEqual([c.say("rep.error")]);
    expect(sec.table).toBeUndefined();
  });

  it("explains the oldest overdue from days, not amounts", () => {
    const c = at(W(BILLS));
    const a = ageingOf(c)!.rows.find((r) => r.supplierId === "sup-a")!;
    const e = explainAge(c, a, "oldest");
    expect(e.inputs.map((x) => x.value)).toEqual([
      { kind: "text", text: "31 days" }, { kind: "text", text: "30 days" },
      { kind: "text", text: "1 day" }]);
  });
});
