import { describe, expect, it } from "vitest";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import type { AuditCtx } from "../../src/kernel/define";
import { reqAudit } from "../../src/purchase/audit-req";
import { compareExplain } from "../../src/purchase/explain-req";
import type { LineInput } from "../../src/purchase/lines-req";
import {
  PURCHASE_INITIAL,
  type Order,
  type PurchaseState,
} from "../../src/purchase/model";
import type { ReqAction } from "../../src/purchase/reduce-req";
import { comparisonOf, type QuoteInput, type RfqInput }
  from "../../src/purchase/rfq-reduce";
import { reducePurchase } from "../../src/purchase/state";
import { EN } from "../../src/purchase/words";
import { contractProblems } from "../../src/components/explain/types";

const BUYER = "emp-028";
const OTHER = "emp-003";
const HEAD = "emp-001";
const DAY = "2026-11-30";

const seat = (role: Role, p: PurchaseState): DemoState =>
  ({ ...INITIAL, role, seatGrants: [], readOnly: false, purchase: p });
const step = (p: PurchaseState, a: ReqAction, role: Role = "hr"):
  PurchaseState => reducePurchase(seat(role, p), a).purchase;
const run = (p: PurchaseState, ...as: ReqAction[]): PurchaseState =>
  as.reduce((x, a) => step(x, a), p);

const line = (over: Partial<LineInput> = {}): LineInput => ({
  description: "Paper", qtyMilli: 10_000, estUnitFils: 2_000,
  account: "6110", itemId: null, ...over });

/** A requisition of two lines, sent and signed off by a head. */
const signed = (): PurchaseState => step(run(PURCHASE_INITIAL,
  { type: "pur-req-save", req: { id: "", title: "Office supplies",
    costCentre: "CC-110", neededBy: "2026-12-15", note: "",
    lines: [line(), line({ description: "Toner", qtyMilli: 2000 })] },
  by: BUYER, on: DAY },
  { type: "pur-req-submit", id: "req-1", by: BUYER, on: DAY }),
{ type: "pur-req-decide", id: "req-1", verdict: "sign-off", reason: "",
  by: HEAD, on: DAY }, "manager");

const rfqIn = (over: Partial<RfqInput> = {}): RfqInput => ({ id: "",
  reqId: "req-1", title: "", costCentre: "", lines: [],
  supplierIds: ["sup-s1", "sup-s3"], ...over });
const opened = (): PurchaseState => step(signed(), { type: "pur-rfq-save",
  rfq: rfqIn(), by: BUYER, on: DAY });
const quote = (supplierId: string, a: number | null, b: number | null,
  over: Partial<QuoteInput> = {}): ReqAction => ({ type: "pur-rfq-quote",
  id: "rfq-1", quote: { supplierId, leadDays: 5, validUntil: "2026-12-31",
    prices: { "ln-3": a, "ln-4": b }, note: "", ...over }, by: BUYER,
  on: DAY });
const rfq = (p: PurchaseState) => p.rfqs[0]!;

describe("requests for quotes", () => {
  it("copies the signed-off requisition's lines and centre", () => {
    const p = opened();
    expect(rfq(p)).toMatchObject({ id: "rfq-1", number: "RFQ-0001",
      reqId: "req-1", title: "Office supplies", costCentre: "CC-110",
      state: "open", supplierIds: ["sup-s1", "sup-s3"] });
    expect(rfq(p).lines.map((l) => [l.id, l.description])).toEqual([
      ["ln-3", "Paper"], ["ln-4", "Toner"]]);
    expect(p.next.rfq).toBe(2);
    // A second request on the same requisition is refused.
    expect(step(p, { type: "pur-rfq-save", rfq: rfqIn(), by: BUYER,
      on: DAY })).toBe(p);
  });
  it("refuses a requisition not signed off, an unknown supplier", () => {
    const s = signed();
    const waiting = step(s, { type: "pur-req-undo", id: "req-1",
      by: HEAD });
    expect(step(waiting, { type: "pur-rfq-save", rfq: rfqIn(), by: BUYER,
      on: DAY })).toBe(waiting);
    for (const ids of [["sup-x"], [], ["sup-s1", "nobody"]]) {
      expect(step(s, { type: "pur-rfq-save", rfq: rfqIn({
        supplierIds: ids }), by: BUYER, on: DAY })).toBe(s);
    }
  });
  it("refuses a seat that does not buy (manager, IT)", () => {
    const s = signed();
    const a: ReqAction = { type: "pur-rfq-save", rfq: rfqIn(), by: HEAD,
      on: DAY };
    expect(step(s, a, "manager")).toBe(s);
    expect(step(s, a, "it")).toBe(s);
    expect(step(s, a, "gm").rfqs).toHaveLength(1);
  });
  it("makes one from scratch with its own checked lines", () => {
    const p0 = PURCHASE_INITIAL;
    const mk = (over: Partial<RfqInput>) => step(p0, { type:
      "pur-rfq-save", rfq: rfqIn({ reqId: null, title: "Chairs",
      costCentre: "CC-120", lines: [line()], ...over }), by: BUYER,
    on: DAY });
    expect(rfq(mk({}))).toMatchObject({ reqId: null, title: "Chairs",
      costCentre: "CC-120" });
    expect(mk({ title: " " })).toBe(p0);
    expect(mk({ costCentre: "" })).toBe(p0);
    expect(mk({ lines: [line({ qtyMilli: 0.5 })] })).toBe(p0);
    expect(mk({ lines: [line({ account: "1010" })] })).toBe(p0);
  });
  it("records, replaces and refuses quotes", () => {
    const p = opened();
    const one = step(p, quote("sup-s1", 1_500, 9_000));
    expect(rfq(one).quotes).toHaveLength(1);
    const again = step(one, quote("sup-s1", 1_400, 9_000));
    expect(rfq(again).quotes).toHaveLength(1);
    expect(rfq(again).quotes[0]!.prices["ln-3"]).toBe(1_400);
    // Not invited, unknown line, no price, bad numbers and dates.
    expect(step(p, quote("sup-s2", 1, 1))).toBe(p);
    expect(step(p, { ...quote("sup-s1", 1, 1), quote: { supplierId:
      "sup-s1", leadDays: 3, validUntil: "2026-12-31", note: "",
    prices: { "ln-3": 1, "ln-99": 2 } } } as ReqAction)).toBe(p);
    expect(step(p, quote("sup-s1", null, null))).toBe(p);
    expect(step(p, quote("sup-s1", -5, 1))).toBe(p);
    expect(step(p, quote("sup-s1", 1.25, 1))).toBe(p);
    expect(step(p, quote("sup-s1", 1, 1, { leadDays: 2.5 }))).toBe(p);
    expect(step(p, quote("sup-s1", 1, 1, { leadDays: -1 }))).toBe(p);
    expect(step(p, quote("sup-s1", 1, 1, { validUntil: "2026-02-31" })))
      .toBe(p);
    expect(step(p, quote("sup-s1", 1, 1), "manager")).toBe(p);
  });
  it("compares through the engine: best per line, rank, saving", () => {
    const p = run(opened(), quote("sup-s1", 1_500, 9_000),
      quote("sup-s3", 1_600, 8_000, { leadDays: 2 }));
    const c = comparisonOf(rfq(p), DAY);
    // s1: 10 x 15.00 + 2 x 90.00 = 330.00; s3: 160.00 + 160.00 = 320.00
    expect(c.recommendedId).toBe("sup-s3");
    expect(c.bestByLine).toEqual({ "ln-3": "sup-s1", "ln-4": "sup-s3" });
    const s3 = c.quotes.find((q) => q.supplierId === "sup-s3")!;
    expect(s3).toMatchObject({ rank: 1, netTotal: 32_000, complete: true,
      expired: false, savingFils: 1_000 });
    const say = (k: keyof typeof EN, v: Record<string, string | number>
      = {}) => EN[k].replace(/\{(\w+)\}/g, (_m, x: string) =>
      String(v[x] ?? ""));
    const e = compareExplain(rfq(p), c, say, (id) => id, (d) => d);
    expect(contractProblems(e)).toEqual([]);
    expect(e.result.value).toEqual({ kind: "text", text: "sup-s3" });
  });
  it("flags an expired or incomplete quote and will not award it", () => {
    const p = run(opened(), quote("sup-s1", 1_500, null),
      quote("sup-s3", 1_600, 8_000, { validUntil: "2026-11-29" }));
    const c = comparisonOf(rfq(p), DAY);
    expect(c.recommendedId).toBeNull();
    expect(c.quotes.map((q) => [q.complete, q.expired])).toEqual([
      [false, false], [true, true]]);
    for (const sup of ["sup-s1", "sup-s3"]) {
      expect(step(p, { type: "pur-rfq-award", id: "rfq-1", supplierId: sup,
        reason: "Because we must", by: BUYER, on: DAY })).toBe(p);
    }
  });
  it("awards rank 1 freely, another only with a reason", () => {
    const p = run(opened(), quote("sup-s1", 1_500, 9_000),
      quote("sup-s3", 1_600, 8_000));
    const award = (supplierId: string, reason: string, by = BUYER):
      ReqAction => ({ type: "pur-rfq-award", id: "rfq-1", supplierId,
      reason, by, on: DAY });
    expect(step(p, award("sup-s1", ""))).toBe(p);
    expect(step(p, award("sup-s1", "ok"))).toBe(p);
    expect(step(p, award("sup-s2", "Known for speed"))).toBe(p);
    expect(step(p, award("sup-s3", ""), "manager")).toBe(p);
    const a = step(p, award("sup-s1", "Faster delivery"));
    expect(rfq(a)).toMatchObject({ state: "awarded", awardedTo: "sup-s1",
      awardReason: "Faster delivery", decidedBy: BUYER, decidedOn: DAY });
    const b = step(p, award("sup-s3", "", OTHER));
    expect(rfq(b)).toMatchObject({ awardedTo: "sup-s3", decidedBy: OTHER });
    // No quote after the award.
    expect(step(b, quote("sup-s1", 1, 1))).toBe(b);
  });
  it("takes back the award by its maker until an order stands", () => {
    const p = step(run(opened(), quote("sup-s3", 1_600, 8_000)),
      { type: "pur-rfq-award", id: "rfq-1", supplierId: "sup-s3",
        reason: "", by: BUYER, on: DAY });
    const un = (by: string): ReqAction => ({ type: "pur-rfq-unaward",
      id: "rfq-1", by });
    expect(step(p, un(OTHER))).toBe(p);
    expect(rfq(step(p, un(BUYER)))).toMatchObject({ state: "open",
      awardedTo: null, decidedBy: null });
    const order = { id: "po-1", rfqId: "rfq-1", reqId: "req-1",
      state: "draft" } as Order;
    const ordered = { ...p, orders: [order] };
    expect(step(ordered, un(BUYER))).toBe(ordered);
    const gone = { ...p, orders: [{ ...order, state: "cancelled" }] } as
      PurchaseState;
    expect(rfq(step(gone, un(BUYER))).state).toBe("open");
  });
  it("cancels an open request with a reason only", () => {
    const p = opened();
    const cancel = (reason: string): ReqAction => ({ type:
      "pur-rfq-cancel", id: "rfq-1", reason, by: BUYER, on: DAY });
    expect(step(p, cancel(" x "))).toBe(p);
    const c = step(p, cancel("Budget moved"));
    expect(rfq(c)).toMatchObject({ state: "cancelled",
      awardReason: "Budget moved", decidedBy: BUYER });
    expect(step(c, cancel("Again please"))).toBe(c);
    // A cancelled request frees the requisition for a new one.
    expect(step(c, { type: "pur-rfq-save", rfq: rfqIn(), by: BUYER,
      on: DAY }).rfqs).toHaveLength(2);
  });
  it("changes who is asked, keeping anyone who answered", () => {
    const p = step(opened(), quote("sup-s1", 1_500, 9_000));
    const edit = (ids: string[]): ReqAction => ({ type: "pur-rfq-save",
      rfq: rfqIn({ id: "rfq-1", title: "Office supplies",
        supplierIds: ids }), by: BUYER, on: DAY });
    expect(step(p, edit(["sup-s3"]))).toBe(p);
    expect(rfq(step(p, edit(["sup-s1", "sup-s4"]))).supplierIds)
      .toEqual(["sup-s1", "sup-s4"]);
    expect(rfq(step(p, edit(["sup-s1", "sup-s4"]))).lines)
      .toEqual(rfq(p).lines);
  });
});

describe("audit lines", () => {
  const ctx = (s: DemoState): AuditCtx => ({ s, d: {} as AuditCtx["d"],
    who: "Sara", make: (action, area, subject, summary) => ({ action,
      area, actorId: "x", on: DAY, subject, summary }) });
  it("names RFQ numbers and suppliers, never a price", () => {
    const p = step(opened(), quote("sup-s1", 1_500, 9_000));
    const lines = ([
      { type: "pur-rfq-save", rfq: rfqIn(), by: BUYER, on: DAY },
      quote("sup-s1", 1_500, 9_000),
      { type: "pur-rfq-award", id: "rfq-1", supplierId: "sup-s1",
        reason: "", by: BUYER, on: DAY },
      { type: "pur-rfq-unaward", id: "rfq-1", by: BUYER },
      { type: "pur-rfq-cancel", id: "rfq-1", reason: "Moved", by: BUYER,
        on: DAY }] as ReqAction[]).map((a) =>
      reqAudit(a, ctx({ ...seat("hr", p) }))!.summary);
    expect(lines[0]).toContain("RFQ-0002");
    expect(lines[0]).toContain("REQ-0001");
    expect(lines[1]).toContain("Gulf Peak Technology Trading LLC");
    for (const t of lines) {
      expect(t).toMatch(/RFQ-000\d/);
      expect(t).not.toMatch(/\d[\d,]*\.\d{2}|AED|1500|9000/);
    }
  });
});
