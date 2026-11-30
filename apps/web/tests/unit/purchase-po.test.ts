import { describe, expect, it } from "vitest";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import type { AuditCtx } from "../../src/kernel/define";
import { poAudit } from "../../src/purchase/audit-po";
import { rollOf } from "../../src/purchase/derive";
import {
  DEFAULT_SETTINGS,
  PURCHASE_INITIAL,
  type Invoice,
  type PurchaseState,
  type Receipt,
  type Requisition,
  type Rfq,
} from "../../src/purchase/model";
import { contractProblems } from "../../src/components/explain/types";
import { diffOf } from "../../src/purchase/order-diff";
import { orderExplain } from "../../src/purchase/order-explain";
import { prefillOf } from "../../src/purchase/order-from";
import { shownState } from "../../src/purchase/order-state";
import { pctText, qtyText, tryPct, tryQty } from
  "../../src/purchase/po-util";
import {
  routesProblem,
  type OrderInput,
  type PoAction,
  type PoLineInput,
} from "../../src/purchase/reduce-po";
import { reducePurchase } from "../../src/purchase/state";
import { AR_PO, EN_PO } from "../../src/purchase/words-po";

const MAKER = "emp-028";
const HR2 = "emp-027";
const HEAD = "emp-001";
const HEAD2 = "emp-002";
const GM = "emp-003";
const DAY = "2026-11-30";

const seat = (role: Role, p: PurchaseState): DemoState =>
  ({ ...INITIAL, role, seatGrants: [], readOnly: false, purchase: p });
const step = (p: PurchaseState, a: PoAction, role: Role = "hr")
  : PurchaseState => reducePurchase(seat(role, p), a).purchase;

const ln = (over: Partial<PoLineInput> = {}): PoLineInput => ({ id: "",
  description: "Laptops", qtyMilli: 2000, unitFils: 100_000,
  taxCode: "SR", account: "6110", itemId: null, ...over });
const input = (over: Partial<OrderInput> = {}): OrderInput => ({ id: "",
  supplierId: "sup-s1", costCentre: "CC-110", reqId: null, rfqId: null,
  lines: [ln()], terms: { payDays: 30, deliveryDate: "2026-12-20",
    deliverTo: "Head office", notes: "" }, ...over });
const saveA = (over: Partial<OrderInput> = {}, by = MAKER): PoAction =>
  ({ type: "pur-po-save", order: input(over), by, on: DAY });

/** Two tiers: up to 5,000.00 the department head; above, head and GM. */
const TWO: PurchaseState = { ...PURCHASE_INITIAL, settings: {
  ...PURCHASE_INITIAL.settings, routes: [{ costCentre: "*", tiers: [
    { upToFils: 500_000, steps: ["department-head"] },
    { upToFils: null, steps: ["department-head", "gm"] }] }] } };

const drafted = (over: Partial<OrderInput> = {}, p0 = TWO) =>
  step(p0, saveA(over));
const submitted = (over: Partial<OrderInput> = {}, p0 = TWO) =>
  step(drafted(over, p0), { type: "pur-po-submit", id: "po-1", by: MAKER,
    on: DAY });
const decide = (p: PurchaseState, by: string, role: Role,
  verdict: "sign-off" | "decline" = "sign-off", reason = "") =>
  step(p, { type: "pur-po-decide", id: "po-1", verdict, reason, by,
    on: DAY }, role);
const signedOff = (over: Partial<OrderInput> = {}) =>
  decide(submitted(over), HEAD, "manager");
const sent = (over: Partial<OrderInput> = {}) => step(signedOff(over),
  { type: "pur-po-send", id: "po-1", by: MAKER, on: DAY });
const po = (p: PurchaseState) => p.orders[0]!;

const receipt = (lines: [string, number][]): Receipt => ({ id: "grn-1",
  number: "GRN-0001", orderId: "po-1", date: DAY, lines: lines.map(
    ([orderLineId, qtyMilli]) => ({ orderLineId, qtyMilli })),
  deliveryNote: "DN-1", note: "", by: MAKER, on: DAY });
const invoice = (lines: [string, number][]): Invoice => ({ id: "pi-1",
  number: "PI-0001", orderId: "po-1", supplierRef: "INV-9",
  issueDate: DAY, dueDate: DAY, lines: lines.map(([orderLineId,
    qtyMilli]) => ({ orderLineId, qtyMilli, unitFils: 100_000 })),
  state: "entered", exceptionReason: "", billId: null, by: MAKER, on: DAY,
  handedBy: null, handedOn: null });
const withReceipt = (p: PurchaseState, lines: [string, number][]) =>
  ({ ...p, receipts: [receipt(lines)] });

describe("orders: the happy path", () => {
  it("saves a draft with a number, a line id and counters", () => {
    const p = drafted();
    expect(po(p)).toMatchObject({ id: "po-1", number: "PO-0001",
      version: 1, state: "draft", supplierId: "sup-s1", by: MAKER });
    expect(po(p).lines[0]!.id).toBe("pol-1");
    expect(p.next.order).toBe(2);
    expect(p.next.line).toBe(2);
  });
  it("edits its own draft and keeps line ids", () => {
    const p = step(drafted(), saveA({ id: "po-1", lines: [
      ln({ id: "pol-1", qtyMilli: 3000 }), ln({ description: "Mice" })] }));
    expect(po(p).lines.map((l) => l.id)).toEqual(["pol-1", "pol-2"]);
    expect(po(p).lines[0]!.qtyMilli).toBe(3000);
  });
  it("submits, signs off, sends", () => {
    const w = submitted();
    expect(po(w).state).toBe("waiting");
    expect(po(w).route).toEqual(["department-head"]);
    expect(po(w).submittedBy).toBe(MAKER);
    const s = signedOff();
    expect(po(s).state).toBe("signed-off");
    expect(po(s).signs[0]).toMatchObject({ role: "department-head",
      by: HEAD, verdict: "sign-off" });
    const x = sent();
    expect(po(x).state).toBe("sent");
    expect(po(x).sentOn).toBe(DAY);
  });
  it("takes back sending while nothing is received", () => {
    const p = step(sent(), { type: "pur-po-unsend", id: "po-1",
      by: MAKER });
    expect(po(p).state).toBe("signed-off");
    expect(po(p).sentOn).toBeNull();
  });
  it("walks a two-step route in order", () => {
    const big = { lines: [ln({ qtyMilli: 1000, unitFils: 600_000 })] };
    const w = submitted(big);
    expect(po(w).route).toEqual(["department-head", "gm"]);
    expect(decide(w, GM, "gm")).toBe(w);
    const one = decide(w, HEAD, "manager");
    expect(po(one).state).toBe("waiting");
    const two = decide(one, GM, "gm");
    expect(po(two).state).toBe("signed-off");
  });
  it("takes back before any step is signed", () => {
    const p = step(submitted(), { type: "pur-po-takeback", id: "po-1",
      by: MAKER });
    expect(po(p).state).toBe("draft");
    expect(po(p).route).toEqual([]);
  });
  it("deletes a first-version draft", () => {
    const p = step(drafted(), { type: "pur-po-delete", id: "po-1",
      by: MAKER });
    expect(p.orders).toEqual([]);
  });
  it("declines with a reason, the decliner takes it back", () => {
    const d = decide(submitted(), HEAD, "manager", "decline", "Too dear");
    expect(po(d).state).toBe("draft");
    expect(po(d).signs[0]!.verdict).toBe("decline");
    const u = step(d, { type: "pur-po-undo", id: "po-1", by: HEAD },
      "manager");
    expect(po(u).state).toBe("waiting");
    expect(po(u).signs).toEqual([]);
  });
  it("a sign-off is taken back by its signer before it is sent", () => {
    const u = step(signedOff(), { type: "pur-po-undo", id: "po-1",
      by: HEAD }, "manager");
    expect(po(u).state).toBe("waiting");
  });
  it("closes with a reason and the closer reopens it", () => {
    const c = step(sent(), { type: "pur-po-close", id: "po-1",
      reason: "Supplier stopped the line", by: MAKER, on: DAY });
    expect(po(c)).toMatchObject({ state: "closed", closedOn: DAY,
      closeReason: "Supplier stopped the line" });
    const r = step(c, { type: "pur-po-reopen", id: "po-1", by: MAKER });
    expect(po(r).state).toBe("sent");
    expect(po(r).closedOn).toBeNull();
  });
  it("cancels with a reason while nothing is received", () => {
    const c = step(signedOff(), { type: "pur-po-cancel", id: "po-1",
      reason: "No longer needed", by: MAKER, on: DAY });
    expect(po(c).state).toBe("cancelled");
  });
});

describe("orders: every refusal leaves the state unchanged", () => {
  const p0 = TWO;
  const refuse = (p: PurchaseState, a: PoAction, role: Role = "hr") =>
    expect(step(p, a, role)).toBe(p);
  it("refuses a bad draft", () => {
    refuse(p0, saveA(), "manager");
    refuse(p0, saveA(), "it");
    refuse(p0, saveA(), "employee");
    refuse(p0, saveA({ supplierId: "sup-404" }));
    refuse(p0, saveA({ lines: [ln({ account: "9999" })] }));
    refuse(p0, saveA({ lines: [ln({ taxCode: "UND" as never })] }));
    refuse(p0, saveA({ lines: [ln({ qtyMilli: 0 })] }));
    refuse(p0, saveA({ lines: [ln({ qtyMilli: -1000 })] }));
    refuse(p0, saveA({ lines: [ln({ qtyMilli: 1.5 })] }));
    refuse(p0, saveA({ lines: [ln({ unitFils: -1 })] }));
    refuse(p0, saveA({ lines: [ln({ unitFils: 2 ** 53 })] }));
    refuse(p0, saveA({ lines: [ln({ qtyMilli: 1_000_000_000,
      unitFils: 900_000_000_000 })] }));
    refuse(p0, saveA({ lines: [ln({ description: "   " })] }));
    refuse(p0, saveA({ lines: [] }));
    refuse(p0, saveA({ lines: Array.from({ length: 101 }, () => ln()) }));
    refuse(p0, saveA({ lines: [ln({ itemId: "itm-1" })] }));
    refuse(p0, saveA({ costCentre: "" }));
    refuse(p0, saveA({ costCentre: "*" }));
    refuse(p0, saveA({ reqId: "req-404" }));
    refuse(p0, saveA({ rfqId: "rfq-404" }));
    refuse(p0, saveA({ terms: { payDays: 400, deliveryDate: "",
      deliverTo: "", notes: "" } }));
    refuse(p0, saveA({ terms: { payDays: 30, deliveryDate: "2026-02-30",
      deliverTo: "", notes: "" } }));
    refuse(p0, { type: "pur-po-save", order: input(), by: MAKER,
      on: "30/11/2026" });
  });
  it("accepts exactly 100 lines", () => {
    const p = step(p0, saveA({ lines: Array.from({ length: 100 }, () =>
      ln()) }));
    expect(po(p).lines).toHaveLength(100);
  });
  it("refuses edits that are not the maker's, or not a draft", () => {
    const d = drafted();
    refuse(d, saveA({ id: "po-1" }, HR2));
    refuse(d, saveA({ id: "po-404" }));
    refuse(d, saveA({ id: "po-1", lines: [ln({ id: "pol-99" })] }));
    refuse(d, saveA({ id: "po-1", lines: [ln({ id: "pol-1" }),
      ln({ id: "pol-1" })] }));
    refuse(submitted(), saveA({ id: "po-1" }));
    refuse(d, { type: "pur-po-delete", id: "po-1", by: HR2 });
  });
  it("refuses a submit that cannot be routed or is not ready", () => {
    const d = drafted();
    refuse(d, { type: "pur-po-submit", id: "po-1", by: HR2, on: DAY });
    refuse(d, { type: "pur-po-submit", id: "po-1", by: MAKER,
      on: "never" });
    refuse(drafted({ terms: { payDays: 30, deliveryDate: "",
      deliverTo: "", notes: "" } }), { type: "pur-po-submit", id: "po-1",
      by: MAKER, on: DAY });
    const noRoute: PurchaseState = { ...TWO, settings: { ...TWO.settings,
      routes: [{ costCentre: "CC-999", tiers: [{ upToFils: null,
        steps: ["gm"] }] }] } };
    refuse(drafted({}, noRoute), { type: "pur-po-submit", id: "po-1",
      by: MAKER, on: DAY });
    refuse(submitted(), { type: "pur-po-submit", id: "po-1", by: MAKER,
      on: DAY });
  });
  it("refuses the wrong signer, the maker, the sender, a repeat signer",
    () => {
      const w = submitted();
      expect(decide(w, GM, "gm")).toBe(w);
      expect(decide(w, HEAD, "hr")).toBe(w);
      expect(decide(w, MAKER, "manager")).toBe(w);
      expect(decide(w, HEAD, "manager", "decline", "")).toBe(w);
      expect(decide(w, HEAD, "manager", "decline", "no")).toBe(w);
      const d = drafted();
      expect(decide(d, HEAD, "manager")).toBe(d);
      const big = submitted({ lines: [ln({ qtyMilli: 1000,
        unitFils: 600_000 })] });
      const one = decide(big, HEAD, "manager");
      expect(decide(one, HEAD, "gm")).toBe(one);
      expect(decide(one, HEAD2, "manager")).toBe(one);
      const own = step(TWO, saveA({}, GM), "gm");
      const ownSent = step(own, { type: "pur-po-submit", id: "po-1",
        by: GM, on: DAY }, "gm");
      expect(decide(ownSent, GM, "manager")).toBe(ownSent);
    });
  it("refuses takebacks and undos that are not allowed", () => {
    const w = submitted();
    refuse(w, { type: "pur-po-takeback", id: "po-1", by: HR2 });
    const big = submitted({ lines: [ln({ qtyMilli: 1000,
      unitFils: 600_000 })] });
    const one = decide(big, HEAD, "manager");
    refuse(one, { type: "pur-po-takeback", id: "po-1", by: MAKER });
    refuse(one, { type: "pur-po-undo", id: "po-1", by: HEAD2 }, "manager");
    refuse(sent(), { type: "pur-po-undo", id: "po-1", by: HEAD },
      "manager");
    const d = decide(w, HEAD, "manager", "decline", "Too dear");
    const edited = step(d, saveA({ id: "po-1" }));
    expect(po(edited).signs).toEqual([]);
    refuse(edited, { type: "pur-po-undo", id: "po-1", by: HEAD },
      "manager");
  });
  it("refuses send, unsend, revise, close, reopen, cancel out of turn",
    () => {
      const w = submitted();
      refuse(w, { type: "pur-po-send", id: "po-1", by: MAKER, on: DAY });
      refuse(signedOff(), { type: "pur-po-send", id: "po-1", by: HEAD,
        on: DAY }, "manager");
      refuse(signedOff(), { type: "pur-po-send", id: "po-1", by: MAKER,
        on: "" });
      refuse(withReceipt(sent(), [["pol-1", 500]]), { type: "pur-po-unsend",
        id: "po-1", by: MAKER });
      refuse(drafted(), { type: "pur-po-revise", id: "po-1",
        reason: "Price changed", by: MAKER, on: DAY });
      refuse(sent(), { type: "pur-po-revise", id: "po-1", reason: " ",
        by: MAKER, on: DAY });
      refuse(sent(), { type: "pur-po-close", id: "po-1", reason: "",
        by: MAKER, on: DAY });
      refuse(drafted(), { type: "pur-po-close", id: "po-1",
        reason: "Not needed", by: MAKER, on: DAY });
      const c = step(sent(), { type: "pur-po-close", id: "po-1",
        reason: "Supplier stopped", by: MAKER, on: DAY });
      refuse(c, { type: "pur-po-revise", id: "po-1", reason: "Price",
        by: MAKER, on: DAY });
      refuse(c, { type: "pur-po-reopen", id: "po-1", by: HR2 });
      refuse(c, { type: "pur-po-cancel", id: "po-1", reason: "Gone",
        by: MAKER, on: DAY });
      const x = step(sent(), { type: "pur-po-cancel", id: "po-1",
        reason: "Gone", by: MAKER, on: DAY });
      refuse(x, { type: "pur-po-reopen", id: "po-1", by: MAKER });
      refuse(withReceipt(sent(), [["pol-1", 500]]), { type: "pur-po-cancel",
        id: "po-1", reason: "Gone", by: MAKER, on: DAY });
      refuse({ ...sent(), invoices: [invoice([["pol-1", 500]])] },
        { type: "pur-po-cancel", id: "po-1", reason: "Gone", by: MAKER,
          on: DAY });
      refuse(sent(), { type: "pur-po-close", id: "po-1", reason: "Done",
        by: HEAD, on: DAY }, "manager");
    });
});

describe("versions and the received-quantity floor", () => {
  const revised = (p: PurchaseState, by = MAKER) => step(p,
    { type: "pur-po-revise", id: "po-1", reason: "Supplier price change",
      by, on: DAY });
  it("keeps the old lines and terms and starts a clean draft", () => {
    const r = revised(sent());
    expect(po(r)).toMatchObject({ version: 2, state: "draft", signs: [],
      route: [], sentOn: null, submittedBy: null });
    expect(po(r).versions).toHaveLength(1);
    expect(po(r).versions[0]).toMatchObject({ version: 1,
      reason: "Supplier price change", by: MAKER, on: DAY });
    expect(po(r).versions[0]!.lines).toEqual(po(sent()).lines);
    expect(po(r).versions[0]!.terms).toEqual(po(sent()).terms);
  });
  it("the reviser makes the new version; a first-version delete is gone",
    () => {
      const r = revised(sent(), HR2);
      expect(step(r, saveA({ id: "po-1" }))).toBe(r);
      const ok = step(r, saveA({ id: "po-1", lines: [ln({ id: "pol-1",
        unitFils: 90_000 })] }, HR2));
      expect(po(ok).lines[0]!.unitFils).toBe(90_000);
      expect(step(r, { type: "pur-po-delete", id: "po-1", by: HR2 }))
        .toBe(r);
    });
  it("never lets a line go below what is received", () => {
    const r = revised(withReceipt(sent(), [["pol-1", 1500]]));
    const at = (qty: number) => step(r, saveA({ id: "po-1", lines: [
      ln({ id: "pol-1", qtyMilli: qty })] }));
    expect(at(1499)).toBe(r);
    expect(po(at(1500)).lines[0]!.qtyMilli).toBe(1500);
    expect(po(at(5000)).lines[0]!.qtyMilli).toBe(5000);
  });
  it("keeps a received line: no removal, same tax code and account", () => {
    const r = revised(withReceipt(sent({ lines: [ln(),
      ln({ description: "Bags" })] }), [["pol-1", 1000]]));
    const save = (lines: PoLineInput[], over: Partial<OrderInput> = {}) =>
      step(r, saveA({ id: "po-1", lines, ...over }));
    expect(save([ln({ id: "pol-2" })])).toBe(r);
    expect(save([ln({ id: "pol-1", taxCode: "ZR" })])).toBe(r);
    expect(save([ln({ id: "pol-1", account: "6120" })])).toBe(r);
    expect(save([ln({ id: "pol-1" })], { supplierId: "sup-s2" })).toBe(r);
    const fine = save([ln({ id: "pol-1" }), ln({ description: "Pens" })]);
    expect(po(fine).lines.map((l) => l.id)).toEqual(["pol-1", "pol-3"]);
  });
  it("a billed quantity is a floor as well", () => {
    const base = { ...sent(), invoices: [invoice([["pol-1", 1800]])] };
    const r = revised(base);
    expect(step(r, saveA({ id: "po-1", lines: [ln({ id: "pol-1",
      qtyMilli: 1700 })] }))).toBe(r);
  });
  it("the supplier may change while nothing is received", () => {
    const r = revised(sent());
    const p = step(r, saveA({ id: "po-1", supplierId: "sup-s2",
      lines: [ln({ id: "pol-1" })] }));
    expect(po(p).supplierId).toBe("sup-s2");
  });
  it("a revised draft is signed off again", () => {
    const r = revised(sent());
    const w = step(r, { type: "pur-po-submit", id: "po-1", by: MAKER,
      on: DAY });
    const s = decide(w, HEAD, "manager");
    expect(po(s)).toMatchObject({ state: "signed-off", version: 2 });
  });
  it("says what changed between versions", () => {
    const r = revised(sent());
    const p = step(r, saveA({ id: "po-1", lines: [ln({ id: "pol-1",
      qtyMilli: 4000, unitFils: 95_000 }), ln({ description: "Bags" })],
    terms: { payDays: 45, deliveryDate: "2026-12-20",
      deliverTo: "Head office", notes: "" } }));
    const d = diffOf(po(p).versions[0]!, po(p));
    expect(d).toEqual([{ kind: "qty", description: "Laptops" },
      { kind: "price", description: "Laptops" },
      { kind: "added", description: "Bags" },
      { kind: "term", term: "payDays" }]);
  });
});

describe("route by amount at the tier boundary", () => {
  const route = (unitFils: number) => po(submitted({ lines: [ln({
    qtyMilli: 1000, unitFils })] })).route;
  it("picks the tier that covers the net total", () => {
    expect(route(500_000)).toEqual(["department-head"]);
    expect(route(500_001)).toEqual(["department-head", "gm"]);
    expect(route(1)).toEqual(["department-head"]);
  });
  it("uses a cost centre's own rule before the * rule", () => {
    const p: PurchaseState = { ...TWO, settings: { ...TWO.settings,
      routes: [...TWO.settings.routes, { costCentre: "CC-110", tiers: [
        { upToFils: null, steps: ["gm"] }] }] } };
    expect(po(submitted({}, p)).route).toEqual(["gm"]);
    expect(po(submitted({ costCentre: "CC-120" }, p)).route)
      .toEqual(["department-head"]);
  });
});

describe("settings", () => {
  const set = (a: PoAction, role: Role = "hr") => step(TWO, a, role);
  const tol = (qtyBp: number, priceBp: number, absFils: number,
    over: number): PoAction => ({ type: "pur-set-tolerances",
    tolerances: { qtyBp, priceBp, absFils }, overReceiptBp: over,
    by: MAKER });
  it("saves tolerances in range", () => {
    const p = set(tol(5000, 0, 1000, 250));
    expect(p.settings.tolerances).toEqual({ qtyBp: 5000, priceBp: 0,
      absFils: 1000 });
    expect(p.settings.overReceiptBp).toBe(250);
  });
  it("refuses tolerances out of range and the wrong seat", () => {
    for (const a of [tol(5001, 0, 0, 0), tol(0, -1, 0, 0),
      tol(0, 1.5, 0, 0), tol(0, 0, 2 ** 53, 0), tol(0, 0, 0, 6000)]) {
      expect(set(a)).toBe(TWO);
    }
    expect(set(tol(100, 100, 100, 100), "manager")).toBe(TWO);
  });
  it("saves good routes and resets", () => {
    const routes = [{ costCentre: "*", tiers: [{ upToFils: 100,
      steps: ["gm" as const] }, { upToFils: null,
      steps: ["department-head" as const, "gm" as const] }] }];
    const p = set({ type: "pur-set-routes", routes, by: MAKER });
    expect(p.settings.routes).toEqual(routes);
    const r = step(p, { type: "pur-set-reset", by: MAKER }, "gm");
    expect(r.settings).toEqual(DEFAULT_SETTINGS);
  });
  it("rejects bad tiers", () => {
    const t = (upToFils: number | null, steps: string[] =
      ["department-head"]) => ({ upToFils, steps });
    const bad: [string, unknown][] = [
      ["no-star", [{ costCentre: "CC-110", tiers: [t(null)] }]],
      ["no-star", []],
      ["order", [{ costCentre: "*", tiers: [t(500), t(400), t(null)] }]],
      ["order", [{ costCentre: "*", tiers: [t(500), t(500), t(null)] }]],
      ["order", [{ costCentre: "*", tiers: [t(null), t(500)] }]],
      ["no-limit", [{ costCentre: "*", tiers: [t(500)] }]],
      ["steps", [{ costCentre: "*", tiers: [t(null, [])] }]],
      ["steps", [{ costCentre: "*", tiers: [t(null, ["boss"])] }]],
      ["steps", [{ costCentre: "*", tiers: [t(null, ["gm", "gm"])] }]],
      ["amount", [{ costCentre: "*", tiers: [t(0), t(null)] }]],
      ["amount", [{ costCentre: "*", tiers: [t(-5), t(null)] }]],
      ["twice", [{ costCentre: "*", tiers: [t(null)] },
        { costCentre: "*", tiers: [t(null)] }]],
      ["centre", [{ costCentre: "*", tiers: [t(null)] },
        { costCentre: "<b>", tiers: [t(null)] }]],
      ["no-tier", [{ costCentre: "*", tiers: [] }]],
    ];
    for (const [why, routes] of bad) {
      expect(routesProblem(routes as never)).toBe(why);
      expect(set({ type: "pur-set-routes", routes: routes as never,
        by: MAKER })).toBe(TWO);
    }
    expect(routesProblem(DEFAULT_SETTINGS.routes)).toBeNull();
    expect(set({ type: "pur-set-routes", routes: DEFAULT_SETTINGS.routes,
      by: MAKER }, "manager")).toBe(TWO);
  });
});

describe("where an order begins", () => {
  const reqRow: Requisition = { id: "req-1", number: "REQ-0001",
    title: "Laptops", costCentre: "CC-120", neededBy: "2026-12-15",
    lines: [{ id: "rl-1", description: "Laptop", qtyMilli: 3000,
      estUnitFils: 250_000, account: "6110", itemId: null }],
    state: "signed-off", route: ["department-head"], signs: [], note: "",
    by: HEAD, on: DAY, submittedBy: HEAD };
  const rfqRow: Rfq = { id: "rfq-1", number: "RFQ-0001", reqId: "req-1",
    title: "Laptops", costCentre: "CC-120", lines: reqRow.lines,
    supplierIds: ["sup-s1", "sup-s4"], quotes: [{ supplierId: "sup-s4",
      leadDays: 5, validUntil: "2026-12-31", prices: { "rl-1": 240_000 },
      note: "", by: MAKER, on: DAY }], state: "awarded",
    awardedTo: "sup-s4", awardReason: "Cheapest", by: MAKER, on: DAY,
    decidedBy: MAKER, decidedOn: DAY };
  const p: PurchaseState = { ...TWO, requisitions: [reqRow],
    rfqs: [rfqRow] };
  it("a requisition: lines and estimates, no supplier", () => {
    const f = prefillOf(p, "req:req-1")!;
    expect(f.input).toMatchObject({ supplierId: "", costCentre: "CC-120",
      reqId: "req-1", rfqId: null });
    expect(f.input.lines[0]).toMatchObject({ qtyMilli: 3000,
      unitFils: 250_000 });
    expect(f.input.terms.deliveryDate).toBe("2026-12-15");
  });
  it("a quote: the awarded supplier and its prices", () => {
    const f = prefillOf(p, "rfq:rfq-1")!;
    expect(f.input).toMatchObject({ supplierId: "sup-s4", rfqId: "rfq-1",
      reqId: "req-1" });
    expect(f.input.lines[0]!.unitFils).toBe(240_000);
    const made = step(p, { type: "pur-po-save", order: { ...f.input,
      lines: f.input.lines }, by: MAKER, on: DAY });
    expect(po(made)).toMatchObject({ reqId: "req-1", rfqId: "rfq-1",
      supplierId: "sup-s4" });
  });
  it("nothing from an unknown or unready source", () => {
    expect(prefillOf(p, "req:req-9")).toBeNull();
    expect(prefillOf({ ...p, rfqs: [{ ...rfqRow, state: "open" }] },
      "rfq:rfq-1")).toBeNull();
    expect(prefillOf(p, "other:x")).toBeNull();
  });
});

describe("closed at receipt when Payables is off", () => {
  it("is a label from the receipts, never stored", () => {
    const p = withReceipt(sent(), [["pol-1", 2000]]);
    const roll = rollOf(p, po(p), null);
    expect(shownState(po(p), roll, false)).toBe("closedAtReceipt");
    expect(shownState(po(p), roll, true)).toBe("sent");
    const part = withReceipt(sent(), [["pol-1", 1000]]);
    expect(shownState(po(part), rollOf(part, po(part), null), false))
      .toBe("sent");
    expect(po(p).state).toBe("sent");
  });
});

describe("audit lines", () => {
  const ctx = (p: PurchaseState): AuditCtx => ({ s: seat("hr", p),
    d: undefined as never, who: "Ahmad",
    make: (action, area, subject, summary) => ({ action, area,
      actorId: MAKER, on: DAY, subject, summary }) });
  it("names the order, version and supplier, never an amount", () => {
    const all: [PurchaseState, PoAction][] = [
      [TWO, saveA()],
      [drafted(), { type: "pur-po-submit", id: "po-1", by: MAKER,
        on: DAY }],
      [submitted(), { type: "pur-po-decide", id: "po-1",
        verdict: "sign-off", reason: "", by: HEAD, on: DAY }],
      [signedOff(), { type: "pur-po-send", id: "po-1", by: MAKER,
        on: DAY }],
      [sent(), { type: "pur-po-revise", id: "po-1", reason: "Price",
        by: MAKER, on: DAY }],
      [TWO, { type: "pur-set-reset", by: MAKER }],
    ];
    for (const [p, a] of all) {
      const line = poAudit(a, ctx(p))!;
      expect(line).not.toBeNull();
      expect(line.summary).not.toMatch(/\d[\d,]*\.\d{2}|AED/);
      if (a.type.startsWith("pur-po")) {
        expect(line.subject.label).toContain("Gulf Peak Technology");
        expect(line.subject.label).toMatch(/PO-0001 v[12]/);
      }
    }
    const rev = poAudit({ type: "pur-po-revise", id: "po-1",
      reason: "Price", by: MAKER, on: DAY }, ctx(sent()))!;
    expect(rev.subject.label).toContain("PO-0001 v2");
  });
  it("writes a line for every action type", () => {
    const types = new Set<string>();
    const p = sent();
    const acts: PoAction[] = [saveA(), { type: "pur-po-delete", id: "po-1",
      by: MAKER }, { type: "pur-po-takeback", id: "po-1", by: MAKER },
    { type: "pur-po-undo", id: "po-1", by: HEAD }, { type: "pur-po-unsend",
      id: "po-1", by: MAKER }, { type: "pur-po-close", id: "po-1",
      reason: "x", by: MAKER, on: DAY }, { type: "pur-po-reopen",
      id: "po-1", by: MAKER }, { type: "pur-po-cancel", id: "po-1",
      reason: "x", by: MAKER, on: DAY }, { type: "pur-set-tolerances",
      tolerances: { qtyBp: 1, priceBp: 1, absFils: 1 }, overReceiptBp: 1,
      by: MAKER }, { type: "pur-set-routes", routes: [], by: MAKER }];
    for (const a of acts) {
      const l = poAudit(a, ctx(p));
      expect(l).not.toBeNull();
      types.add(l!.action);
    }
    expect(types.size).toBe(acts.length);
  });
});

describe("the explain drawer of an order", () => {
  it("adds up, VAT and total, by the contract", () => {
    const o = po(sent({ lines: [ln(), ln({ description: "Bags",
      taxCode: "ZR", unitFils: 12_345 })] }));
    const say = (k: string, v: Record<string, string | number> = {}) =>
      (EN_PO as Record<string, string>)[k]!.replace(/\{(\w+)\}/g,
        (_m, x: string) => String(v[x]));
    for (const kind of ["vat", "total"] as const) {
      expect(contractProblems(orderExplain(o, say as never, kind)))
        .toEqual([]);
    }
  });
});

describe("small helpers and words", () => {
  it("reads quantities and percentages", () => {
    expect(tryQty("2.5")).toBe(2500);
    expect(tryQty("0.125")).toBe(125);
    expect(tryQty("1.2345")).toBeNull();
    expect(tryQty("-1")).toBeNull();
    expect(qtyText(2500)).toBe("2.5");
    expect(qtyText(3000)).toBe("3");
    expect(tryPct("2.5")).toBe(250);
    expect(tryPct("50.00")).toBe(5000);
    expect(tryPct("1.234")).toBeNull();
    expect(pctText(205)).toBe("2.05");
  });
  it("has Arabic for every word, with the same placeholders", () => {
    const holes = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(EN_PO) as (keyof typeof EN_PO)[]) {
      expect(AR_PO[k], k).toBeTruthy();
      expect(holes(AR_PO[k]), k).toEqual(holes(EN_PO[k]));
      expect(k).toMatch(/^(po|set)\./);
      expect(EN_PO[k]).not.toMatch(/\bapproved?\b|\bbank\b/i);
    }
    expect(Object.keys(AR_PO).length).toBe(Object.keys(EN_PO).length);
  });
});
