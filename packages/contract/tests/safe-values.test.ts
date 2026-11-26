import { describe, expect, it } from "vitest";
import { EInvoiceCanonical, IsoDate, SAFE_TEXT, text } from "../src/index";

/** Values PostgreSQL would refuse (review C1) never pass the contract. */
describe("values the database can store", () => {
  it("IsoDate refuses year 0", () => {
    expect(IsoDate.safeParse("0000-01-01").success).toBe(false);
    expect(IsoDate.safeParse("0001-01-01").success).toBe(true);
  });
  it("SAFE_TEXT refuses a lone surrogate, keeps a pair", () => {
    expect(SAFE_TEXT.test("S \ud800 LLC")).toBe(false);
    expect(SAFE_TEXT.test("x\udc00")).toBe(false);
    expect(SAFE_TEXT.test("ok 😀")).toBe(true);
    expect(text(1, 10).safeParse("a\ud800").success).toBe(false);
  });
  it("e-invoice dates stay within 2000 to 2100", () => {
    const d = { type: "invoice", number: "N", issueDate: "1999-12-31",
      transactionDate: "2026-01-01", currency: "AED",
      supplier: {}, buyer: {}, lines: [], totals: {},
      precedingInvoiceNumber: null, creditReason: null };
    const r = EInvoiceCanonical.safeParse(d);
    expect(r.error?.issues.some((i) => i.path[0] === "issueDate"))
      .toBe(true);
  });
});
