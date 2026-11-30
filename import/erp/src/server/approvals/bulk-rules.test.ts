import { describe, expect, it } from "vitest";
import { NEVER_BULK, bulkCaps, bulkSelection, bulkSummary, screenBulk, type BulkOutcome } from "./bulk-rules";

describe("bulk approval selection", () => {
  it("removes repeats and blanks", () => {
    expect(bulkSelection(["a", "b", "a", " ", ""], { enabled: true, max: 50 })).toEqual(["a", "b"]);
  });

  it("refuses an empty selection, a selection over the company's limit, and a company that turned bulk off", () => {
    expect(() => bulkSelection([], { enabled: true, max: 50 })).toThrow(/Tick at least one/);
    expect(() => bulkSelection(["a", "b", "c"], { enabled: true, max: 2 })).toThrow(/at most 2/);
    expect(() => bulkSelection(["a"], { enabled: false, max: 50 })).toThrow(/switched off/);
  });
});

describe("bulk approval limits (review B2): amounts from the stored requests, never-bulk types", () => {
  const caps = { maxItem: 50_000, maxTotal: 500_000 };
  const item = (id: string, amount: number, docType = "PURCHASE_ORDER") => ({ id, docNumber: id.toUpperCase(), docType, amount });

  it("refuses by name an item over the per-item limit and lets the others through", () => {
    const { allowed, refused } = screenBulk([item("a", 80_000), item("b", 10_000)], caps);
    expect(allowed.map((i) => i.id)).toEqual(["b"]);
    expect(refused).toEqual([{ id: "a", docNumber: "A", outcome: "REFUSED", reason: "AED 80,000.00 is above your bulk limit of AED 50,000.00 for one document: approve it on its own." }]);
  });

  it("never approves payments, payroll, bank and party detail changes or a period reopen in bulk", () => {
    for (const type of ["SUPPLIER_PAYMENT", "PAYMENT_REQUEST", "PAYROLL_RUN", "BANK_CURRENCY_CHANGE", "PARTY_IDENTITY_CHANGE", "PERIOD_REOPEN"])
      expect(NEVER_BULK.has(type)).toBe(true);
    const { allowed, refused } = screenBulk([item("p", 100, "SUPPLIER_PAYMENT")], caps);
    expect(allowed).toEqual([]);
    expect(refused[0].reason).toMatch(/one by one/);
  });

  it("refuses the whole run when the ticked documents add up to more than the total limit", () => {
    expect(() => screenBulk([item("a", 40_000), item("b", 40_000)], { maxItem: 50_000, maxTotal: 60_000 })).toThrow(
      /add up to AED 80,000.00/,
    );
  });

  it("takes a role's own caps over the company's", () => {
    const company = { maxItem: 50_000, maxTotal: 500_000 };
    expect(bulkCaps(company, { "general-manager": { maxItem: 200_000, maxTotal: 1_000_000 } }, "general-manager")).toEqual({
      maxItem: 200_000,
      maxTotal: 1_000_000,
    });
    expect(bulkCaps(company, { "general-manager": { maxItem: 200_000, maxTotal: 1_000_000 } }, "finance-manager")).toEqual(company);
    expect(bulkCaps(company, null, "x")).toEqual(company);
  });
});

describe("bulk approval summary", () => {
  const outcomes: BulkOutcome[] = [
    { id: "1", docNumber: "PO-1", outcome: "APPROVED" },
    { id: "2", docNumber: "PO-2", outcome: "APPROVED" },
    { id: "3", docNumber: "JV-9", outcome: "REFUSED", reason: "You prepared this document." },
  ];

  it("counts each outcome and names what was refused, so nothing is silently skipped", () => {
    expect(bulkSummary(outcomes)).toBe("Approved 2 of 3. Not approved: JV-9 (You prepared this document.)");
  });

  it("says plainly when everything went through", () => {
    expect(bulkSummary(outcomes.slice(0, 2))).toBe("Approved 2 of 2.");
  });
});
