import { describe, expect, it } from "vitest";
import {
  accruedNotBilled, compareQuotes, lineAmounts, matchWithTolerance,
  orderTotals, purchaseNet, signOffRoute, supplierPerformance,
} from "../src/purchase";
import type {
  MatchLineIn, QuoteIn, QuoteOut, RouteRule, Tolerances,
} from "../src/purchase";
import { threeWayMatch } from "../src/ledger/match";

const ZERO: Tolerances = { qtyBp: 0, priceBp: 0, absFils: 0 };

describe("purchaseNet and line amounts", () => {
  it("multiplies milli by fils, half up", () => {
    expect(purchaseNet(1000, 250)).toBe(250);
    expect(purchaseNet(2500, 1000)).toBe(2500);
    expect(purchaseNet(0, 999)).toBe(0);
    expect(purchaseNet(5, 100)).toBe(1); // 0.5 rounds up
    expect(purchaseNet(4, 100)).toBe(0); // 0.4 rounds down
    expect(purchaseNet(1, 1)).toBe(0);
    expect(purchaseNet(500, 1)).toBe(1); // tie 0.5 up
  });

  it("keeps every digit of a huge product through BigInt", () => {
    // intermediate ~1e18, beyond 2^53; the answer still fits
    expect(purchaseNet(1_000_000, 999_999_999_999))
      .toBe(999_999_999_999_000);
    expect(purchaseNet(1_000_000_001, 1)).toBe(1_000_000);
    expect(purchaseNet(1_234_567, 7_654_321_001))
      .toBe(Number((1_234_567n * 7_654_321_001n * 2n + 1000n) / 2000n));
  });

  it("refuses a result that will not fit a safe integer", () => {
    expect(() => purchaseNet(1e9, 1e12)).toThrow(/too large/);
  });

  it("rejects negative, fractional, NaN and non-number input", () => {
    expect(() => purchaseNet(-1, 10)).toThrow(/qtyMilli/);
    expect(() => purchaseNet(10, -1)).toThrow(/unitFils/);
    expect(() => purchaseNet(1.5, 10)).toThrow(RangeError);
    expect(() => purchaseNet(Number.NaN, 10)).toThrow(RangeError);
    expect(() => purchaseNet(10, Infinity)).toThrow(RangeError);
    expect(() => purchaseNet(2 ** 53, 1)).toThrow(RangeError);
    expect(() => purchaseNet("5" as unknown as number, 1))
      .toThrow(RangeError);
  });

  it("rounds VAT half up on the rounded net", () => {
    expect(lineAmounts({ id: "a", qtyMilli: 1000, unitFils: 10,
      vatBp: 500 })).toEqual({ net: 10, vat: 1, gross: 11 }); // 0.5 up
    expect(lineAmounts({ id: "a", qtyMilli: 3000, unitFils: 333,
      vatBp: 500 })).toEqual({ net: 999, vat: 50, gross: 1049 });
    expect(lineAmounts({ id: "z", qtyMilli: 1000, unitFils: 999,
      vatBp: 0 })).toEqual({ net: 999, vat: 0, gross: 999 });
    expect(() => lineAmounts({ id: "x", qtyMilli: 1, unitFils: 1,
      vatBp: -5 })).toThrow(/vatBp/);
  });

  it("sums the rounded lines, and nothing for no lines", () => {
    const ls = [
      { id: "a", qtyMilli: 333, unitFils: 1000, vatBp: 500 },
      { id: "b", qtyMilli: 333, unitFils: 1000, vatBp: 500 },
      { id: "c", qtyMilli: 334, unitFils: 1000, vatBp: 500 },
    ];
    expect(orderTotals(ls)).toEqual({ net: 1000, vat: 51, gross: 1051 });
    expect(orderTotals([])).toEqual({ net: 0, vat: 0, gross: 0 });
  });

  it("telescopes three partial receipts of 333 milli at unit 1", () => {
    // per receipt 0.333 rounds to 0; cumulative rounding telescopes
    const cum = [333, 666, 999].map((q) => purchaseNet(q, 1));
    const steps = cum.map((c, i) => c - (i === 0 ? 0 : cum[i - 1]!));
    expect(steps.reduce((a, b) => a + b, 0)).toBe(purchaseNet(999, 1));
    expect(cum).toEqual([0, 1, 1]);
    expect(purchaseNet(999, 1)).toBe(1);
  });
});

describe("signOffRoute", () => {
  const rules: RouteRule[] = [
    { costCentre: "*", tiers: [
      { upToFils: 100_000, steps: ["department-head"] },
      { upToFils: 1_000_000, steps: ["department-head",
        "finance-officer"] },
      { upToFils: null, steps: ["department-head", "finance-officer",
        "gm"] },
    ] },
    { costCentre: "IT", tiers: [
      { upToFils: 50_000, steps: ["finance-officer"] },
    ] },
  ];

  it("takes the first tier covering the amount, boundary inclusive", () => {
    expect(signOffRoute(0, "OPS", rules)).toEqual(["department-head"]);
    expect(signOffRoute(100_000, "OPS", rules))
      .toEqual(["department-head"]);
    expect(signOffRoute(100_001, "OPS", rules))
      .toEqual(["department-head", "finance-officer"]);
    expect(signOffRoute(1_000_001, "OPS", rules)).toHaveLength(3);
  });

  it("prefers the centre's own rule, and [] past its last tier", () => {
    expect(signOffRoute(50_000, "IT", rules)).toEqual(["finance-officer"]);
    expect(signOffRoute(50_001, "IT", rules)).toEqual([]);
    expect(signOffRoute(1, "X", [])).toEqual([]);
    expect(signOffRoute(1, "X", [rules[1]!])).toEqual([]);
  });

  it("returns a copy and rejects a bad amount", () => {
    const r = signOffRoute(1, "OPS", rules);
    r.push("gm");
    expect(signOffRoute(1, "OPS", rules)).toEqual(["department-head"]);
    expect(() => signOffRoute(-1, "OPS", rules)).toThrow(/amountFils/);
  });
});

describe("compareQuotes", () => {
  const lines = [{ id: "L1", qtyMilli: 2000 }, { id: "L2",
    qtyMilli: 1000 }];
  const q = (supplierId: string, leadDays: number, validUntil: string,
    prices: QuoteIn["prices"]): QuoteIn =>
    ({ supplierId, leadDays, validUntil, prices });

  it("ranks complete valid quotes and marks the best per line", () => {
    const r = compareQuotes(lines, [
      q("A", 5, "2026-12-31", { L1: 100, L2: 300 }), // 500
      q("B", 3, "2026-12-31", { L1: 90, L2: 400 }), // 580
      q("C", 1, "2026-12-31", { L1: 80 }), // incomplete
      q("D", 1, "2026-11-01", { L1: 10, L2: 10 }), // expired
    ], "2026-11-30");
    const [a, b, c, d] = r.quotes as [QuoteOut, QuoteOut, QuoteOut,
      QuoteOut];
    expect(a.netTotal).toBe(500);
    expect(a.rank).toBe(1);
    expect(b.rank).toBe(2);
    expect(a.savingFils).toBe(80);
    expect(b.savingFils).toBe(0);
    expect(c.complete).toBe(false);
    expect(c.rank).toBeNull();
    expect(c.netTotal).toBe(160);
    expect(c.lines[1]!).toEqual({ lineId: "L2", unitFils: null,
      net: null, best: false });
    expect(d.expired).toBe(true);
    expect(d.rank).toBeNull();
    expect(d.lines[0]!.best).toBe(false);
    expect(c.lines[0]!.best).toBe(true);
    expect(r.bestByLine).toEqual({ L1: "C", L2: "A" });
    expect(r.recommendedId).toBe("A");
  });

  it("is valid on its last day", () => {
    const r = compareQuotes(lines, [q("A", 1, "2026-11-30",
      { L1: 1, L2: 1 })], "2026-11-30");
    expect(r.quotes[0]!.expired).toBe(false);
    expect(r.recommendedId).toBe("A");
  });

  it("recommends nothing when every quote has expired", () => {
    const r = compareQuotes(lines, [
      q("A", 1, "2026-11-29", { L1: 1, L2: 1 }),
      q("B", 1, "2026-01-01", { L1: 2, L2: 2 }),
    ], "2026-11-30");
    expect(r.recommendedId).toBeNull();
    expect(r.bestByLine).toEqual({ L1: null, L2: null });
    expect(r.quotes.every((x) => x.rank === null && x.savingFils === 0))
      .toBe(true);
  });

  it("breaks ties on lead days then supplier id", () => {
    const r = compareQuotes(lines, [
      q("Z", 2, "2026-12-31", { L1: 100, L2: 100 }),
      q("Y", 2, "2026-12-31", { L1: 100, L2: 100 }),
      q("X", 4, "2026-12-31", { L1: 100, L2: 100 }),
    ], "2026-11-30");
    expect(r.quotes.map((x) => x.rank)).toEqual([2, 1, 3]);
    expect(r.quotes.every((x) => x.lines.every((l) => l.best)))
      .toBe(true);
    expect(r.bestByLine).toEqual({ L1: "Y", L2: "Y" });
    expect(r.quotes.map((x) => x.savingFils)).toEqual([0, 0, 0]);
  });

  it("copes with no quotes, no lines, and bad input", () => {
    expect(compareQuotes(lines, [], "2026-11-30")).toEqual({
      quotes: [], recommendedId: null, bestByLine: { L1: null, L2: null },
    });
    const r = compareQuotes([], [q("A", 0, "2026-12-01", {})],
      "2026-11-30");
    expect(r.quotes[0]!.complete).toBe(true);
    expect(r.recommendedId).toBe("A");
    expect(() => compareQuotes(lines, [], "30/11/2026")).toThrow(/asOf/);
    expect(() => compareQuotes(lines, [q("A", 1, "2026-02-30", {})],
      "2026-11-30")).toThrow(/validUntil/);
    expect(() => compareQuotes(lines, [q("A", 1, "2026-12-01",
      { L1: -1 })], "2026-11-30")).toThrow(/price/);
    expect(() => compareQuotes(lines, [q("A", -1, "2026-12-01", {})],
      "2026-11-30")).toThrow(/leadDays/);
  });
});

const ml = (o: Partial<MatchLineIn>): MatchLineIn => ({
  orderLineId: "L1", orderUnit: 1000, receivedMilli: 10_000,
  billedBeforeMilli: 0, billedMilli: 10_000, billedUnit: 1000, ...o,
});

describe("matchWithTolerance", () => {
  it("matches an exact bill, and no lines", () => {
    const r = matchWithTolerance([ml({})], ZERO);
    expect(r.status).toBe("matched");
    expect(r.lines[0]!.flags).toEqual([]);
    expect(r.netBilled).toBe(10_000);
    expect(matchWithTolerance([], ZERO)).toEqual({ status: "matched",
      lines: [], netBilled: 0, netAtOrder: 0, netVarianceFils: 0 });
  });

  it("flags not-received, always a mismatch", () => {
    const r = matchWithTolerance([ml({ receivedMilli: 0 })],
      { qtyBp: 10000, priceBp: 10000, absFils: 1e9 });
    expect(r.lines[0]!.flags).toEqual(["not-received", "over-billed"]);
    expect(r.status).toBe("mismatch");
    // all already billed before: also nothing left to bill
    const s = matchWithTolerance([ml({ billedBeforeMilli: 10_000 })],
      ZERO);
    expect(s.lines[0]!.flags).toContain("not-received");
    // nothing billed on this bill: no flag
    expect(matchWithTolerance([ml({ receivedMilli: 0, billedMilli: 0 })],
      ZERO).status).toBe("matched");
  });

  it("flags over-billing with the quantity tolerance boundary", () => {
    // allowed 10 000, 1% = 100 milli
    const t = { qtyBp: 100, priceBp: 0, absFils: 0 };
    const at = matchWithTolerance([ml({ billedMilli: 10_100 })], t);
    expect(at.lines[0]!.flags).toEqual(["over-billed"]);
    expect(at.lines[0]!.qtyVarianceMilli).toBe(100);
    expect(at.status).toBe("within-tolerance");
    const past = matchWithTolerance([ml({ billedMilli: 10_101 })], t);
    expect(past.status).toBe("mismatch");
  });

  it("excuses a small over-bill by the absolute tolerance", () => {
    // excess 5 milli at 1000 fils = 5 fils
    const r = matchWithTolerance([ml({ billedMilli: 10_005 })],
      { qtyBp: 0, priceBp: 0, absFils: 5 });
    expect(r.status).toBe("within-tolerance");
    expect(matchWithTolerance([ml({ billedMilli: 10_006 })],
      { qtyBp: 0, priceBp: 0, absFils: 5 }).status).toBe("mismatch");
  });

  it("does not flag under-billing or over-receipt", () => {
    const r = matchWithTolerance([ml({ receivedMilli: 12_000,
      billedMilli: 10_000 })], ZERO);
    expect(r.status).toBe("matched");
    expect(r.lines[0]!.qtyVarianceMilli).toBe(-2000);
    const before = matchWithTolerance([ml({ receivedMilli: 10_000,
      billedBeforeMilli: 4000, billedMilli: 6000 })], ZERO);
    expect(before.status).toBe("matched");
  });

  it("flags price up and down with the percent boundary", () => {
    const t = { qtyBp: 0, priceBp: 200, absFils: 0 }; // 2% of 1000 = 20
    const up = matchWithTolerance([ml({ billedUnit: 1020 })], t);
    expect(up.lines[0]!.flags).toEqual(["price-up"]);
    expect(up.lines[0]!.priceVarianceFils).toBe(20);
    expect(up.lines[0]!.netVarianceFils).toBe(200);
    expect(up.netVarianceFils).toBe(200);
    expect(up.status).toBe("within-tolerance");
    const down = matchWithTolerance([ml({ billedUnit: 979 })], t);
    expect(down.lines[0]!.flags).toEqual(["price-down"]);
    expect(down.lines[0]!.netVarianceFils).toBe(-210);
    expect(down.status).toBe("mismatch");
  });

  it("excuses a price difference by absolute net variance", () => {
    const t = { qtyBp: 0, priceBp: 0, absFils: 200 };
    expect(matchWithTolerance([ml({ billedUnit: 1020 })], t).status)
      .toBe("within-tolerance");
    expect(matchWithTolerance([ml({ billedUnit: 1021 })], t).status)
      .toBe("mismatch");
  });

  it("takes the worst line as the bill's status", () => {
    const t = { qtyBp: 0, priceBp: 200, absFils: 0 };
    const r = matchWithTolerance([ml({}), ml({ orderLineId: "L2",
      billedUnit: 1010 }), ml({ orderLineId: "L3", billedUnit: 2000 })], t);
    expect(r.lines.map((l) => l.status))
      .toEqual(["matched", "within-tolerance", "mismatch"]);
    expect(r.status).toBe("mismatch");
    expect(r.netBilled - r.netAtOrder).toBe(r.netVarianceFils);
  });

  it("rejects bad input", () => {
    expect(() => matchWithTolerance([ml({ billedMilli: -1 })], ZERO))
      .toThrow(/billedMilli/);
    expect(() => matchWithTolerance([], { ...ZERO, qtyBp: Number.NaN }))
      .toThrow(/qtyBp/);
  });

  it("agrees with the zero-tolerance threeWayMatch", () => {
    const cases: { line: Partial<MatchLineIn>; matched: boolean }[] = [
      { line: {}, matched: true },
      { line: { billedMilli: 9000 }, matched: true },
      { line: { billedMilli: 10_001 }, matched: false },
      { line: { billedUnit: 1001 }, matched: false },
      { line: { billedUnit: 999 }, matched: false },
      { line: { receivedMilli: 0 }, matched: false },
      { line: { receivedMilli: 20_000, billedMilli: 15_000 },
        matched: true },
      { line: { receivedMilli: 5000, billedMilli: 5000,
        billedUnit: 1200 }, matched: false },
    ];
    for (const c of cases) {
      const l = ml(c.line);
      const ours = matchWithTolerance([l], ZERO).status;
      const key = l.orderLineId;
      const order = { reference: "PO-1", lines: [{ key,
        quantity: 1_000_000n, unitPrice: BigInt(l.orderUnit) }] };
      const receipts = l.receivedMilli === 0 ? []
        : [{ key, quantity: BigInt(l.receivedMilli), unitPrice: 0n }];
      const theirs = threeWayMatch([{ key,
        quantity: BigInt(l.billedMilli), unitPrice: BigInt(l.billedUnit) }],
        order, receipts).status;
      expect(ours === "matched").toBe(theirs === "matched");
      expect(ours === "matched").toBe(c.matched);
    }
  });
});

describe("accruedNotBilled", () => {
  it("values what is received and not billed, at order price", () => {
    expect(accruedNotBilled([])).toBe(0);
    expect(accruedNotBilled([
      { orderUnit: 1000, receivedMilli: 5000, billedMilli: 2000 },
      { orderUnit: 1, receivedMilli: 500, billedMilli: 0 }, // 0.5 up
      { orderUnit: 50, receivedMilli: 1000, billedMilli: 3000 }, // none
    ])).toBe(3001);
    expect(() => accruedNotBilled([{ orderUnit: 1, receivedMilli: -1,
      billedMilli: 0 }])).toThrow(/receivedMilli/);
  });
});

describe("supplierPerformance", () => {
  it("counts on time, late and overdue deliveries", () => {
    const r = supplierPerformance([
      { promised: "2026-11-10", received: "2026-11-10",
        asOf: "2026-11-30" },
      { promised: "2026-11-10", received: "2026-11-13",
        asOf: "2026-11-30" }, // 3 late
      { promised: "2026-11-20", received: null,
        asOf: "2026-11-30" }, // overdue 10
      { promised: "2026-12-05", received: null,
        asOf: "2026-11-30" }, // not due: ignored
    ], []);
    expect(r.deliveries).toBe(3);
    expect(r.onTime).toBe(1);
    expect(r.late).toBe(2);
    expect(r.onTimeBp).toBe(3333);
    expect(r.avgLateDays).toBe(7); // 6.5 rounds up
    expect(r.priceVarianceBp).toBeNull();
    expect(r.priceVarianceFils).toBe(0);
  });

  it("is empty when nothing is delivered or due yet", () => {
    expect(supplierPerformance([{ promised: "2026-12-01",
      received: null, asOf: "2026-11-30" }], [])).toEqual({
      deliveries: 0, onTime: 0, late: 0, onTimeBp: null, avgLateDays: 0,
      priceVarianceBp: null, priceVarianceFils: 0,
    });
    expect(supplierPerformance([], []).onTimeBp).toBeNull();
  });

  it("keeps the sign of price variance, half away from zero", () => {
    const up = supplierPerformance([], [
      { orderUnit: 1000, billedUnit: 1015, billedMilli: 1000 },
      { orderUnit: 1000, billedUnit: 1000, billedMilli: 1000 },
    ]); // +15 on 2000 = 75 bp
    expect(up.priceVarianceFils).toBe(15);
    expect(up.priceVarianceBp).toBe(75);
    const down = supplierPerformance([], [
      { orderUnit: 20_000, billedUnit: 19_999, billedMilli: 1000 },
    ]); // -1 on 20 000 = -0.5 bp, away from zero
    expect(down.priceVarianceBp).toBe(-1);
    expect(supplierPerformance([], [{ orderUnit: 0, billedUnit: 5,
      billedMilli: 1000 }]).priceVarianceBp).toBeNull();
    expect(() => supplierPerformance([{ promised: "x", received: null,
      asOf: "2026-11-30" }], [])).toThrow(/promised/);
  });
});
