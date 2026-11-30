// @vitest-environment node
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  mulDiv,
  pct,
  priceSale,
  rateSource,
  refundShare,
  splitBy,
} from "../../src/pos/vat";

const DAY = "2026-10-27";
const line = (qty: number, unitPrice: number, linePct = 0,
  vat: "SR" | "ZR" | "EX" | "OOS" = "SR") => ({ qty, unitPrice, vat,
  linePct });

describe("the one rounding rule", () => {
  it("rounds to the nearest fils, halves up, integers only", () => {
    expect(mulDiv(1_005, 10, 100)).toBe(101); // 100.5 -> 101
    expect(mulDiv(1_004, 10, 100)).toBe(100); // 100.4 -> 100
    expect(mulDiv(1_006, 10, 100)).toBe(101); // 100.6 -> 101
    expect(mulDiv(0, 50, 100)).toBe(0);
  });

  it("shares a total by largest remainder, ties to the earlier", () => {
    expect(splitBy(10, [1, 1, 1])).toEqual([4, 3, 3]);
    expect(splitBy(0, [5, 5])).toEqual([0, 0]);
    expect(splitBy(7, [0, 0])).toEqual([0, 0]);
    expect(splitBy(100, [50, 30, 20])).toEqual([50, 30, 20]);
  });

  it("shares always add to the total (property)", () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 1_000_000 }),
      fc.array(fc.integer({ min: 0, max: 100_000 }), { minLength: 1,
        maxLength: 8 }), (t, ws) => {
        const out = splitBy(t, ws);
        const sum = ws.reduce((a, b) => a + b, 0);
        expect(out.reduce((a, b) => a + b, 0)).toBe(sum === 0 ? 0 : t);
        expect(out.every((x) => x >= 0)).toBe(true);
      }));
  });
});

describe("a sale is priced with the engine's VAT", () => {
  it("takes the 5% standard rate from the rule pack, with its source",
    () => {
      const r = rateSource(DAY);
      expect(r?.bps).toBe(500);
      expect(pct(r!.bps)).toBe("5%");
      expect(r!.pack.length).toBeGreaterThan(0);
      const p = priceSale([line(3, 1_000)], 0, DAY);
      expect(p).toMatchObject({ subtotal: 3_000, net: 3_000, vat: 150,
        total: 3_150, lineDisc: 0, saleDisc: 0 });
    });

  it("rounds VAT once per sale and the lines add up exactly", () => {
    // Three lines whose VATs are 0.5 fils each: 1.5 -> 2 in all.
    const p = priceSale([line(1, 10), line(1, 10), line(1, 10)], 0, DAY);
    expect(p.net).toBe(30);
    expect(p.vat).toBe(2); // 5% of 30 = 1.5, halves up
    expect(p.lines.reduce((a, l) => a + l.vat, 0)).toBe(p.vat);
    expect(p.total).toBe(32);
  });

  it("rounds a percentage discount halves up", () => {
    const p = priceSale([line(1, 1_005, 10)], 0, DAY);
    expect(p.lineDisc).toBe(101);
    expect(p.net).toBe(904);
  });

  it("shares a whole-sale discount to the lines exactly", () => {
    const p = priceSale([line(1, 1_000), line(2, 333), line(1, 77)], 7,
      DAY);
    expect(p.lines.reduce((a, l) => a + l.saleDisc, 0)).toBe(p.saleDisc);
    expect(p.net).toBe(p.subtotal - p.lineDisc - p.saleDisc);
    expect(p.total).toBe(p.net + p.vat);
  });

  it("charges no VAT on zero-rated, exempt or out-of-scope lines", () => {
    const p = priceSale([line(1, 1_000, 0, "ZR"), line(1, 1_000, 0, "EX"),
      line(1, 1_000, 0, "OOS"), line(1, 1_000)], 0, DAY);
    expect(p.lines.map((l) => l.vat)).toEqual([0, 0, 0, 50]);
  });

  it("adds up for any basket (property)", () => {
    fc.assert(fc.property(fc.array(fc.record({
      qty: fc.integer({ min: 1, max: 50 }),
      unitPrice: fc.integer({ min: 1, max: 100_000 }),
      linePct: fc.integer({ min: 0, max: 100 }),
      vat: fc.constantFrom("SR", "ZR", "EX", "OOS") }),
    { minLength: 1, maxLength: 6 }), fc.integer({ min: 0, max: 100 }),
    (ls, sp) => {
      const p = priceSale(ls, sp, DAY);
      expect(p.net).toBe(p.lines.reduce((a, l) => a + l.net, 0));
      expect(p.vat).toBe(p.lines.reduce((a, l) => a + l.vat, 0));
      expect(p.total).toBe(p.net + p.vat);
      expect(p.lines.every((l) => l.net >= 0 && l.vat >= 0)).toBe(true);
    }));
  });
});

describe("a refund never gives back more than was sold", () => {
  const sold = { qty: 3, net: 1_000, vat: 50 };

  it("takes a rounded share, and the last unit takes what is left", () => {
    const a = refundShare(sold, { qty: 0, net: 0, vat: 0 }, 1);
    expect(a).toEqual({ net: 333, vat: 17 });
    const b = refundShare(sold, { qty: 1, ...a }, 1);
    const c = refundShare(sold, { qty: 2, net: a.net + b.net,
      vat: a.vat + b.vat }, 1);
    expect(a.net + b.net + c.net).toBe(1_000);
    expect(a.vat + b.vat + c.vat).toBe(50);
  });

  it("whole and in pieces give the same total (property)", () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 20 }),
      fc.integer({ min: 0, max: 1_000_000 }),
      fc.integer({ min: 0, max: 50_000 }), (qty, net, vat) => {
        let done = { qty: 0, net: 0, vat: 0 };
        for (let i = 0; i < qty; i += 1) {
          const x = refundShare({ qty, net, vat }, done, 1);
          done = { qty: done.qty + 1, net: done.net + x.net,
            vat: done.vat + x.vat };
        }
        expect(done).toEqual({ qty, net, vat });
      }));
  });
});

import { refundShare as refundShareClamp } from "../../src/pos/vat";
describe("refundShare never exceeds the line", () => {
  it("four one-unit returns of a 5-unit, 3-fil line take 3 in all", () => {
    const line = { qty: 5, net: 3, vat: 0 };
    let done = { qty: 0, net: 0, vat: 0 };
    for (let i = 0; i < 5; i += 1) {
      const r = refundShareClamp(line, done, 1);
      expect(r.net).toBeGreaterThanOrEqual(0);
      done = { qty: done.qty + 1, net: done.net + r.net, vat: 0 };
    }
    expect(done.net).toBe(3);
  });
});
