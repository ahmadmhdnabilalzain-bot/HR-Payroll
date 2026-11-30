import type { Res } from "./test-app";

type Hitter = (id: string, token: string | null, company: string | null,
  params?: Record<string, string>, body?: unknown) => Promise<Res>;

/** Fictional bodies for the stateless purchase routes (fils, milli). */
export const PURCHASE_BODIES = {
  match: {
    lines: [{ orderLineId: "L1", orderUnit: 45_000, receivedMilli: 4000,
      billedBeforeMilli: 0, billedMilli: 4000, billedUnit: 45_100 }],
    tolerances: { qtyBp: 200, priceBp: 100, absFils: 500 },
  },
  quotes: {
    lines: [{ id: "L1", qtyMilli: 4000 }],
    quotes: [
      { supplierId: "S1", leadDays: 7, validUntil: "2026-12-31",
        prices: { L1: 45_000 } },
      { supplierId: "S2", leadDays: 3, validUntil: "2026-12-31",
        prices: { L1: 47_500 } },
    ],
    asOf: "2026-11-30",
  },
  route: {
    amountFils: 1_000_000, costCentre: "ops",
    rules: [{ costCentre: "*", tiers: [
      { upToFils: 500_000, steps: ["department-head"] },
      { upToFils: null, steps: ["department-head", "finance-officer"] },
    ] }],
  },
};

/** One successful call to each stateless purchase route. */
export async function purchaseFlow(hit: Hitter, employee: string,
  c: string): Promise<void> {
  await hit("purchaseMatch", employee, c, {}, PURCHASE_BODIES.match);
  await hit("purchaseCompareQuotes", employee, c, {},
    PURCHASE_BODIES.quotes);
  await hit("purchaseRoute", employee, c, {}, PURCHASE_BODIES.route);
}
