import { describe, expect, it } from "vitest";
import type { z } from "zod";
import {
  PurchaseAccrualRequest, PurchaseAccrualResult, PurchaseBillMatch,
  PurchaseGoodsReceipt, PurchaseMatchRequest, PurchaseMatchResult,
  PurchaseOrder, PurchaseQuoteCompareRequest, PurchaseQuoteComparison,
  PurchaseRequisition, PurchaseRfq, PurchaseRole, PurchaseRouteRequest,
  PurchaseRouteResult, PurchaseSettings,
} from "../src/index";
import {
  PURCHASE_BILL_MATCH_EXAMPLE, PURCHASE_EXAMPLES,
  PURCHASE_MATCH_REQUEST_EXAMPLE, PURCHASE_ORDER_EXAMPLE,
  PURCHASE_QUOTE_REQUEST_EXAMPLE, PURCHASE_RECEIPT_EXAMPLE,
  PURCHASE_REQUISITION_EXAMPLE, PURCHASE_RFQ_EXAMPLE,
  PURCHASE_ROUTE_REQUEST_EXAMPLE,
} from "../src/examples-purchase";
import {
  accruedNotBilled, compareQuotes, matchWithTolerance, signOffRoute,
} from "../../engine/src/purchase";
import type * as E from "../../engine/src/purchase/types";

const settings = {
  tolerances: { qtyBp: 200, priceBp: 100, absFils: 500 },
  overReceiptBp: 1000,
  routes: PURCHASE_ROUTE_REQUEST_EXAMPLE.rules,
};

const ok = (s: z.ZodType, v: unknown) => s.safeParse(v).success;
const set = (o: object, k: string, v: unknown) => ({ ...o, [k]: v });

describe("purchase records parse", () => {
  it.each<[string, z.ZodType, unknown]>([
    ["requisition", PurchaseRequisition, PURCHASE_REQUISITION_EXAMPLE],
    ["rfq", PurchaseRfq, PURCHASE_RFQ_EXAMPLE],
    ["order", PurchaseOrder, PURCHASE_ORDER_EXAMPLE],
    ["receipt", PurchaseGoodsReceipt, PURCHASE_RECEIPT_EXAMPLE],
    ["bill match", PurchaseBillMatch, PURCHASE_BILL_MATCH_EXAMPLE],
    ["settings", PurchaseSettings, settings],
    ["match request", PurchaseMatchRequest,
      PURCHASE_MATCH_REQUEST_EXAMPLE],
    ["quote request", PurchaseQuoteCompareRequest,
      PURCHASE_QUOTE_REQUEST_EXAMPLE],
    ["route request", PurchaseRouteRequest,
      PURCHASE_ROUTE_REQUEST_EXAMPLE],
    ["accrual request", PurchaseAccrualRequest, { lines: [
      { orderUnit: 1, receivedMilli: 500, billedMilli: 0 }] }],
    ["accrual result", PurchaseAccrualResult, { accruedFils: 1 }],
  ])("a valid %s", (_n, s, v) => {
    const r = s.safeParse(v);
    expect(r.success, r.error?.message).toBe(true);
  });

  it("every response example parses", () => {
    expect(ok(PurchaseMatchResult, PURCHASE_EXAMPLES.PurchaseMatchResult))
      .toBe(true);
    expect(ok(PurchaseQuoteComparison,
      PURCHASE_EXAMPLES.PurchaseQuoteComparison)).toBe(true);
    expect(ok(PurchaseRouteResult, PURCHASE_EXAMPLES.PurchaseRouteResult))
      .toBe(true);
  });
});

describe("purchase schemas refuse bad values", () => {
  const ln = PURCHASE_ORDER_EXAMPLE.lines[0]!;
  const order = (l: object) => set(PURCHASE_ORDER_EXAMPLE, "lines", [l]);

  it("refuses negative, fractional and unsafe money and quantity", () => {
    expect(ok(PurchaseOrder, order(set(ln, "unitFils", -1)))).toBe(false);
    expect(ok(PurchaseOrder, order(set(ln, "unitFils", 1.5)))).toBe(false);
    expect(ok(PurchaseOrder, order(set(ln, "qtyMilli", 2.5)))).toBe(false);
    expect(ok(PurchaseOrder, order(set(ln, "qtyMilli", 2 ** 53))))
      .toBe(false);
    expect(ok(PurchaseOrder, order(set(ln, "unitFils", "100"))))
      .toBe(false);
    expect(ok(PurchaseOrder, order(set(ln, "unitFils", Number.NaN))))
      .toBe(false);
  });

  it("refuses an unknown role, tax code or state", () => {
    expect(PurchaseRole.safeParse("approver").success).toBe(false);
    expect(ok(PurchaseRouteRequest, set(PURCHASE_ROUTE_REQUEST_EXAMPLE,
      "rules", [{ costCentre: "*", tiers: [{ upToFils: null,
        steps: ["ceo"] }] }]))).toBe(false);
    expect(ok(PurchaseOrder, order(set(ln, "taxCode", "UND"))))
      .toBe(false);
    expect(ok(PurchaseOrder, set(PURCHASE_ORDER_EXAMPLE, "state",
      "approved"))).toBe(false);
  });

  it("refuses bad ids, dates and tolerances", () => {
    expect(ok(PurchaseOrder, set(PURCHASE_ORDER_EXAMPLE, "supplierId",
      "S1"))).toBe(false);
    expect(ok(PurchaseQuoteCompareRequest, set(
      PURCHASE_QUOTE_REQUEST_EXAMPLE, "asOf", "2026-02-30"))).toBe(false);
    expect(ok(PurchaseMatchRequest, set(PURCHASE_MATCH_REQUEST_EXAMPLE,
      "tolerances", { qtyBp: -1, priceBp: 0, absFils: 0 }))).toBe(false);
    expect(ok(PurchaseRequisition, set(PURCHASE_REQUISITION_EXAMPLE,
      "lines", []))).toBe(false);
    expect(ok(PurchaseAccrualResult, { accruedFils: -1 })).toBe(false);
  });

  it("drops unknown keys (the contract's object style)", () => {
    const r = PurchaseRouteResult.parse({ steps: ["gm"], extra: 1 });
    expect(r).toEqual({ steps: ["gm"] });
  });
});

/* Type level: the wire types are the engine types (both ways). */
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false)
  : false;
const sameTypes: [
  Same<z.infer<typeof PurchaseRole>, E.PurchaseRole>,
  Same<z.infer<typeof PurchaseMatchResult>, E.MatchOut>,
  Same<z.infer<typeof PurchaseMatchRequest>["lines"][number],
    E.MatchLineIn>,
  Same<z.infer<typeof PurchaseMatchRequest>["tolerances"], E.Tolerances>,
  Same<z.infer<typeof PurchaseQuoteComparison>, E.QuoteComparison>,
] = [true, true, true, true, true];

const assignable = <T>(_v: T): void => undefined;

describe("purchase schemas fit the engine", () => {
  it("has the same types as the engine", () => {
    expect(sameTypes.every(Boolean)).toBe(true);
    const rules = PurchaseRouteRequest.parse(PURCHASE_ROUTE_REQUEST_EXAMPLE)
      .rules;
    assignable<readonly E.RouteRule[]>(rules);
    const quotes = PurchaseQuoteCompareRequest.parse(
      PURCHASE_QUOTE_REQUEST_EXAMPLE).quotes;
    assignable<readonly E.QuoteIn[]>(quotes);
  });

  it("round-trips a match through the engine", () => {
    const req = PurchaseMatchRequest.parse(PURCHASE_MATCH_REQUEST_EXAMPLE);
    const out = matchWithTolerance(req.lines, req.tolerances);
    expect(PurchaseMatchResult.parse(out)).toEqual(out);
    expect(out).toEqual(PURCHASE_EXAMPLES.PurchaseMatchResult);
  });

  it("round-trips a quote comparison through the engine", () => {
    const req = PurchaseQuoteCompareRequest.parse(
      PURCHASE_QUOTE_REQUEST_EXAMPLE);
    const out = compareQuotes(req.lines, req.quotes, req.asOf);
    expect(PurchaseQuoteComparison.parse(out)).toEqual(out);
    expect(out).toEqual(PURCHASE_EXAMPLES.PurchaseQuoteComparison);
  });

  it("round-trips a route and an accrual through the engine", () => {
    const req = PurchaseRouteRequest.parse(PURCHASE_ROUTE_REQUEST_EXAMPLE);
    const steps = signOffRoute(req.amountFils, req.costCentre, req.rules);
    expect(PurchaseRouteResult.parse({ steps }))
      .toEqual(PURCHASE_EXAMPLES.PurchaseRouteResult);
    const acc = PurchaseAccrualRequest.parse({ lines: [{ orderUnit: 1000,
      receivedMilli: 3000, billedMilli: 1000 }] });
    expect(PurchaseAccrualResult.parse({
      accruedFils: accruedNotBilled(acc.lines) })).toEqual({
      accruedFils: 2000 });
  });
});
