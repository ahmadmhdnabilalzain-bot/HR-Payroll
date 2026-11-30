import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  quoteRoute,
  quoteTotals,
  quoteValidUntil,
  signOffCheck,
} from "../src/crm";

const line = (id: string, qtyMilli: number, unit: number, discountBp = 0) => ({
  id,
  qtyMilli,
  unit,
  discountBp,
});

describe("quoteTotals", () => {
  it("rounds gross at the half-fil boundary", () => {
    // 0.5 x 1 fil = 0.5 -> 1 ; 0.4995 -> 0
    expect(quoteTotals([line("a", 500, 1)], 0).lines[0]?.gross).toBe(1);
    expect(quoteTotals([line("a", 499, 1)], 0).lines[0]?.gross).toBe(0);
  });
  it("applies a discount with half-up rounding", () => {
    // gross 1050, 5 percent = 52.5 -> 53, net 997
    const t = quoteTotals([line("a", 1000, 1050, 500)], 0);
    expect(t.lines[0]).toEqual({
      id: "a",
      gross: 1050,
      discount: 53,
      net: 997,
    });
    expect(t.discount).toBe(53);
    expect(t.subtotal).toBe(1050);
  });
  it("works VAT once on the sum, not per line", () => {
    // each net 10 fils, 5 percent = 0.5 -> 1 per line (2) vs sum 20 -> 1
    const t = quoteTotals([line("a", 1000, 10), line("b", 1000, 10)], 5);
    expect(t.net).toBe(20);
    expect(t.vat).toBe(1);
    expect(t.total).toBe(21);
  });
  it("rounds VAT half up", () => {
    // net 10 x 5% = 0.5 -> 1
    expect(quoteTotals([line("a", 1000, 10)], 5).vat).toBe(1);
    expect(quoteTotals([line("a", 1000, 9)], 5).vat).toBe(0);
  });
  it("handles an empty quote", () => {
    expect(quoteTotals([], 5).total).toBe(0);
  });
  it("throws RangeError on unsafe integers", () => {
    expect(() =>
      quoteTotals([line("a", 1000, Number.MAX_SAFE_INTEGER)], 5),
    ).toThrow(RangeError);
    expect(() => quoteTotals([line("a", 1.5, 10)], 5)).toThrow(RangeError);
  });
  it("keeps total = net + vat and net = sum of line nets", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            qtyMilli: fc.integer({ min: 0, max: 1_000_000 }),
            unit: fc.integer({ min: 0, max: 10_000_000 }),
            discountBp: fc.integer({ min: 0, max: 10000 }),
          }),
          { maxLength: 12 },
        ),
        fc.integer({ min: 0, max: 100 }),
        (ls, vatP) => {
          const t = quoteTotals(
            ls.map((l, i) => ({ id: String(i), ...l })),
            vatP,
          );
          const sum = t.lines.reduce((a, l) => a + l.net, 0);
          expect(t.net).toBe(sum);
          expect(t.total).toBe(t.net + t.vat);
          expect(t.subtotal - t.discount).toBe(t.net);
        },
      ),
    );
  });
});

describe("quoteRoute", () => {
  const tiers = [
    { minTotal: 5_000_000, role: "sales_manager" as const },
    { minTotal: 20_000_000, role: "gm" as const },
  ];
  it("picks the highest tier reached, at the edges", () => {
    expect(quoteRoute(4_999_999, tiers)).toBeNull();
    expect(quoteRoute(5_000_000, tiers)).toBe("sales_manager");
    expect(quoteRoute(19_999_999, tiers)).toBe("sales_manager");
    expect(quoteRoute(20_000_000, tiers)).toBe("gm");
    expect(quoteRoute(1, [])).toBeNull();
  });
  it("does not depend on tier order", () => {
    expect(quoteRoute(30_000_000, [...tiers].reverse())).toBe("gm");
  });
});

describe("signOffCheck", () => {
  const base = {
    needs: "sales_manager" as const,
    maker: "u1",
    signer: "u2",
    signerRole: "manager" as const,
    signerIsGm: false,
  };
  it("never the maker", () => {
    expect(signOffCheck({ ...base, signer: "u1" })).toEqual({
      ok: false,
      why: "own",
    });
  });
  it("manager signs sales_manager needs", () => {
    expect(signOffCheck(base)).toEqual({ ok: true });
  });
  it("rep or read is the wrong role", () => {
    expect(signOffCheck({ ...base, signerRole: "rep" })).toEqual({
      ok: false,
      why: "role",
    });
    expect(signOffCheck({ ...base, signerRole: "read" })).toEqual({
      ok: false,
      why: "role",
    });
  });
  it("no seat gives none", () => {
    expect(signOffCheck({ ...base, signerRole: "none" })).toEqual({
      ok: false,
      why: "none",
    });
  });
  it("gm needs only the gm", () => {
    expect(signOffCheck({ ...base, needs: "gm" })).toEqual({
      ok: false,
      why: "role",
    });
    expect(signOffCheck({ ...base, needs: "gm", signerIsGm: true })).toEqual({
      ok: true,
    });
  });
  it("the gm satisfies sales_manager even without the manager seat", () => {
    expect(
      signOffCheck({ ...base, signerRole: "rep", signerIsGm: true }),
    ).toEqual({ ok: true });
  });
  it("null needs: any manager", () => {
    expect(signOffCheck({ ...base, needs: null })).toEqual({ ok: true });
    expect(signOffCheck({ ...base, needs: null, signerRole: "rep" })).toEqual({
      ok: false,
      why: "role",
    });
  });
});

describe("quoteValidUntil", () => {
  it("adds validity days across a month end", () => {
    expect(quoteValidUntil("2026-11-30", 30)).toBe("2026-12-30");
    expect(quoteValidUntil("2026-12-15", 30)).toBe("2027-01-14");
  });
});
