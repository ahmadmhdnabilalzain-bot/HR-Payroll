import { describe, expect, it } from "vitest";
import {
  badDebtRelief,
  cashPaymentCheck,
  checkCreditNote,
  checkTaxInvoice,
  isOverdue,
  issueDeadline,
  periodicTimeOfSupply,
  timeOfSupply,
  type BadDebtInput,
  type CreditNoteDraft,
  type DraftLine,
  type TaxInvoiceDraft,
} from "../src/index";
import { F } from "./vat-helpers";

const codes = (r: { unverified: readonly { code: string }[] }) =>
  r.unverified.map((u) => u.code);
const missing = (r: { missing: { code: string }[] }) =>
  r.missing.map((m) => m.code);

const party = { name: "A LLC", address: "Abu Dhabi", trn: "T-1" };
const line: DraftLine = { description: "Fee", unitPrice: F(10000),
  quantity: "1", rateShown: true, amountPayableAed: F(10500) };
const full: TaxInvoiceDraft = {
  kind: "tax-invoice", phraseShown: true, supplier: party,
  recipient: { ...party, trn: "T-2" }, recipientIsRegistrant: true,
  number: "INV-1", issueDate: "2026-03-02", supplyDateDiffers: false,
  supplyDate: null, lines: [line], discountGiven: false,
  discountShown: false, grossAed: F(10500), taxAed: F(500),
  currency: "AED", exchangeRate: null, reverseChargeApplies: false,
  reverseChargeStatement: null, eInvoiceRequired: false,
};

describe("tax invoice particulars (ER 59(1), DL 79; note 1.2)", () => {
  it("a complete draft lists nothing missing but keeps its flag", () => {
    const r = checkTaxInvoice(full, "2026-03-02");
    expect(r.missing).toEqual([]);
    expect(r.routeProblems).toEqual([]);
    expect(codes(r)).toEqual(["TEXT_VERSION_ER59_60"]);
    expect(r).not.toHaveProperty("valid");
  });
  it("golden R01: no buyer TRN for a registrant is missing", () => {
    const r = checkTaxInvoice({ ...full,
      recipient: { ...party, trn: null } }, "2026-03-02");
    expect(r.missing).toEqual([{ code: "TRN", ref: "ER 59(1)(c)",
      path: "recipient.trn" }]);
  });
  it("clause (c) is wholly conditional on a registrant recipient", () => {
    const none = { name: null, address: null, trn: null };
    const r = checkTaxInvoice({ ...full, recipientIsRegistrant: false,
      recipient: none }, "2026-03-02");
    expect(r.missing).toEqual([]);
    const reg = checkTaxInvoice({ ...full, recipient: none },
      "2026-03-02");
    expect(reg.missing.map((m) => m.path)).toEqual(["recipient.name",
      "recipient.address", "recipient.trn"]);
    expect(new Set(reg.missing.map((m) => m.ref)))
      .toEqual(new Set(["ER 59(1)(c)"]));
  });
  it("lists each absent particular with its clause", () => {
    const r = checkTaxInvoice({ ...full, phraseShown: false, number: " ",
      issueDate: null, grossAed: null, taxAed: null,
      supplier: { name: "", address: null, trn: null },
      lines: [{ ...line, unitPrice: null, rateShown: false }] },
    "2026-03-02");
    expect(missing(r)).toEqual(["PHRASE", "NAME", "ADDRESS", "TRN",
      "ISSUE_DATE", "UNIT_PRICE", "RATE", "TAX_AMOUNT", "NUMBER",
      "GROSS_AMOUNT"]);
  });
  it("supply date, discount, rate of exchange, reverse charge", () => {
    const r = checkTaxInvoice({ ...full, supplyDateDiffers: true,
      discountGiven: true, currency: "USD", reverseChargeApplies: true },
    "2026-03-02");
    expect(missing(r)).toEqual(["SUPPLY_DATE", "DISCOUNT",
      "EXCHANGE_RATE", "REVERSE_CHARGE_STATEMENT"]);
  });
  it("adds no format rule the clauses do not give (no TRN length)", () => {
    const r = checkTaxInvoice({ ...full, supplier: { ...party,
      trn: "1" } }, "2026-03-02");
    expect(r.missing).toEqual([]);
  });
  it("an electronic invoice carries the field-list flag", () => {
    const r = checkTaxInvoice({ ...full, eInvoiceRequired: true },
      "2026-03-02");
    expect(codes(r)).toContain("EINVOICE_FIELD_LIST_NOT_APPLIED");
  });
});

describe("simplified invoice route (ER 59(2), 59(5), 59(16))", () => {
  const simple: TaxInvoiceDraft = { ...full, kind: "simplified",
    recipient: null, recipientIsRegistrant: false };
  it("a non-registrant buyer may be given one", () => {
    const r = checkTaxInvoice(simple, "2026-03-02");
    expect(r.missing).toEqual([]);
    expect(r.routeProblems).toEqual([]);
  });
  it("a missing description cites ER 59(2), not 59(1)(g)", () => {
    const r = checkTaxInvoice({ ...simple, lines: [{ ...line,
      description: null }] }, "2026-03-02");
    expect(r.missing).toEqual([{ code: "DESCRIPTION", ref: "ER 59(2)",
      path: "lines[0].description" }]);
  });
  it("testing the gross against the limit is flagged", () => {
    const r = checkTaxInvoice({ ...simple, recipientIsRegistrant: true },
      "2026-03-02");
    expect(codes(r)).toContain("CONSIDERATION_INCLUDES_TAX_NOT_STATED");
  });
  it("golden R02: AED 10,001 to a registrant is refused", () => {
    const base = { ...simple, recipientIsRegistrant: true };
    const ok = checkTaxInvoice({ ...base, grossAed: F(1000000) },
      "2026-03-02");
    expect(ok.routeProblems).toEqual([]);
    const over = checkTaxInvoice({ ...base, grossAed: F(1000001) },
      "2026-03-02");
    expect(over.routeProblems.map((p) => p.code))
      .toEqual(["SIMPLIFIED_ABOVE_LIMIT"]);
  });
  it("not with reverse charge, not for an e-invoice", () => {
    const r = checkTaxInvoice({ ...simple, reverseChargeApplies: true,
      eInvoiceRequired: true }, "2026-03-02");
    expect(r.routeProblems.map((p) => p.code)).toEqual([
      "SIMPLIFIED_REVERSE_CHARGE", "SIMPLIFIED_NOT_FOR_EINVOICE"]);
  });
});

describe("credit note particulars (ER 60(1), 60(8))", () => {
  const cn: CreditNoteDraft = { phraseShown: true, supplier: party,
    recipient: { ...party, trn: "T-2" }, recipientIsRegistrant: true,
    issueDate: "2026-03-10", originalInvoiceNumber: "INV-1",
    valueOnInvoice: F(15000), correctValue: F(11000), difference: F(-4000),
    taxOnDifference: F(-200), explanation: "Price corrected",
    electronic: false };
  it("a complete note lists nothing missing", () => {
    expect(checkCreditNote(cn).missing).toEqual([]);
  });
  it("golden R07: no original reference or reason is missing", () => {
    const r = checkCreditNote({ ...cn, originalInvoiceNumber: null,
      explanation: null });
    expect(missing(r)).toEqual(["SUPPLY_IDENTIFIED", "EXPLANATION"]);
  });
  it("recipient: name and address always, TRN for a registrant", () => {
    const r = checkCreditNote({ ...cn, recipientIsRegistrant: false,
      recipient: { name: null, address: null, trn: null } });
    expect(missing(r)).toEqual(["NAME", "ADDRESS"]);
    expect(codes(r)).toContain(
      "CREDIT_NOTE_RECIPIENT_PARTICULARS_AMBIGUOUS");
  });
  it("the value block must agree with itself", () => {
    const r = checkCreditNote({ ...cn, difference: F(-3999) });
    expect(missing(r)).toEqual(["VALUE_BLOCK_INCONSISTENT"]);
    expect(missing(checkCreditNote({ ...cn, taxOnDifference: null })))
      .toEqual(["VALUE_BLOCK"]);
  });
  it("an electronic note drops item (1)(e) only, and says so", () => {
    const r = checkCreditNote({ ...cn, electronic: true,
      valueOnInvoice: null, correctValue: null, difference: null,
      taxOnDifference: null });
    expect(r.missing).toEqual([]);
    expect(codes(r)).toEqual(expect.arrayContaining(
      ["ER60_8_CLAUSES_NOT_READ", "EINVOICE_FIELD_LIST_NOT_APPLIED"]));
  });
});

describe("time of supply and issue deadlines (DL 25, 26, 67)", () => {
  it("golden DL 25: the earlier of the events", () => {
    const r = timeOfSupply({ "goods-transferred": "2026-04-01",
      "invoice-issued": "2026-04-10" });
    expect(r).toMatchObject({ date: "2026-04-01",
      event: "goods-transferred", advancePayment: false });
    expect(r.unverified).toEqual([]);
  });
  it("golden R09: a deposit before delivery sets the tax point", () => {
    const r = timeOfSupply({ "payment-received": "2026-03-01",
      "goods-transferred": "2026-04-01" });
    expect(r).toMatchObject({ date: "2026-03-01", advancePayment: true });
    expect(codes(r)).toEqual(["TAX_POINT_ADVANCE_EXTENT"]);
  });
  it("needs an event and refuses a bad date", () => {
    expect(() => timeOfSupply({})).toThrow(
      expect.objectContaining({ code: "NO_EVENT" }));
    expect(() => timeOfSupply({ "import-date": "2026-02-30" })).toThrow(
      expect.objectContaining({ code: "INVALID_DATE" }));
  });
  it("golden DL 26(1): periodic contract, earliest of four", () => {
    const r = periodicTimeOfSupply({ "invoice-issued": "2026-06-30",
      "maturity-date": "2026-06-15", "year-lapsed": "2027-01-01" });
    expect(r).toMatchObject({ date: "2026-06-15", event: "maturity-date" });
    expect(codes(r)).toEqual(["TAX_POINT_PERIODIC_YEAR_ANCHOR"]);
  });
  it("golden R03: 14 calendar days; a day later is overdue", () => {
    const d = issueDeadline({ kind: "tax-invoice",
      supplyDate: "2026-03-01", eInvoice: false });
    expect(d.deadline).toBe("2026-03-15");
    expect(d.unverified).toEqual([]);
    expect(isOverdue(d.deadline, "2026-03-15")).toBe(false);
    expect(isOverdue(d.deadline, "2026-03-16")).toBe(true);
  });
  it("simplified and summary rest on the older ER 59 text", () => {
    for (const kind of ["simplified", "summary"] as const) {
      const d = issueDeadline({ kind, supplyDate: "2026-03-09",
        summaryMonthEnd: "2026-03-31", eInvoice: false });
      expect(codes(d)).toEqual(["TEXT_VERSION_ER59_60"]);
    }
  });
  it("simplified: the day of supply; summary: 14 days after month end", () => {
    expect(issueDeadline({ kind: "simplified", supplyDate: "2026-03-01",
      eInvoice: false }).deadline).toBe("2026-03-01");
    expect(issueDeadline({ kind: "summary", supplyDate: "2026-03-09",
      summaryMonthEnd: "2026-03-31", eInvoice: false }).deadline)
      .toBe("2026-04-14");
    expect(() => issueDeadline({ kind: "summary",
      supplyDate: "2026-03-09", eInvoice: false })).toThrow(
      expect.objectContaining({ code: "MISSING_MONTH_END" }));
  });
  it("an e-invoice keeps the stricter days and flags the conflict", () => {
    const d = issueDeadline({ kind: "tax-invoice",
      supplyDate: "2026-03-01", eInvoice: true });
    expect(d.deadline).toBe("2026-03-15");
    expect(codes(d)).toEqual(["ISSUE_DEADLINE_CONFLICT"]);
  });
});

describe("bad debt relief (DL 64, R08)", () => {
  const base: BadDebtInput = { supplyDate: "2026-01-15",
    asOf: "2026-07-16", vatOnSupply: F(5000), consideration: F(105000),
    amountOutstanding: F(105000),
    conditions: { taxCharged: true, writtenOff: true,
      recipientNotified: true } };
  it("golden R08: six months and a day is a candidate", () => {
    const r = badDebtRelief(base);
    expect(r).toMatchObject({ position: "candidate",
      eligibleFrom: "2026-07-16", supplierRelief: 5000n,
      recipientReversal: 5000n, missing: [] });
    expect(codes(r)).toEqual(["BAD_DEBT_TEXT_PARTIAL",
      "BAD_DEBT_RECIPIENT_CLOCK_START"]);
  });
  it("exactly six months is not yet 'more than six months'", () => {
    const r = badDebtRelief({ ...base, asOf: "2026-07-15" });
    expect(r.position).toBe("not-yet");
    expect(r.supplierRelief).toBe(0n);
  });
  it("each unmet condition keeps it from being a candidate", () => {
    const r = badDebtRelief({ ...base, conditions: { taxCharged: true,
      writtenOff: false, recipientNotified: false } });
    expect(r.position).toBe("conditions-missing");
    expect(r.missing).toEqual(["WRITTEN_OFF_IN_ACCOUNTS",
      "RECIPIENT_NOTIFIED"]);
    expect(r.supplierRelief).toBe(0n);
    expect(r.recipientReversal).toBe(0n);
  });
  it("a month end that does not exist is clamped and flagged", () => {
    const r = badDebtRelief({ ...base, supplyDate: "2026-08-31",
      asOf: "2027-03-01" });
    expect(r.eligibleFrom).toBe("2027-03-01");
    expect(codes(r)).toContain("MONTH_END_CLAMP");
  });
  it("partial write-off: relief rounds down, reversal rounds up", () => {
    const r = badDebtRelief({ ...base, amountOutstanding: F(1) });
    expect(r.supplierRelief).toBe(0n);
    expect(r.recipientReversal).toBe(1n);
  });
  it("refuses an outstanding amount above the consideration", () => {
    expect(() => badDebtRelief({ ...base, amountOutstanding:
      F(105001) })).toThrow(expect.objectContaining(
      { code: "INVALID_AMOUNT" }));
  });
});

describe("cash payments (ER 54(3), register SP03)", () => {
  const pay = (method: "cash" | "electronic", v: number) =>
    ({ method, value: F(v), onDate: "2026-11-29" });
  it("the limit is empty: cash is flagged, nothing is blocked", () => {
    const r = cashPaymentCheck(pay("cash", 99_999_999_900));
    expect(r).toMatchObject({ flagged: true, limitKnown: false,
      blocksInputTax: false });
    expect(codes(r)).toEqual(["CASH_LIMIT_NOT_FOUND"]);
  });
  it("an electronic payment is not flagged", () => {
    const r = cashPaymentCheck(pay("electronic", 5_000_000));
    expect(r).toMatchObject({ flagged: false, blocksInputTax: false });
    expect(r.unverified).toEqual([]);
  });
  it("a configured limit blocks only a cash payment above it", () => {
    expect(cashPaymentCheck(pay("cash", 1000), 1000n)).toMatchObject({
      limitKnown: true, blocksInputTax: false, unverified: [] });
    expect(cashPaymentCheck(pay("cash", 1001), 1000n).blocksInputTax)
      .toBe(true);
    expect(cashPaymentCheck(pay("electronic", 1001), 1000n)
      .blocksInputTax).toBe(false);
  });
});
