import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  actualUseTest,
  adjustDocument,
  annualAdjustment,
  apportionConfigOn,
  badDebtRelief,
  cashPaymentCheck,
  checkCreditNote,
  checkTaxInvoice,
  computeDocumentVat,
  computeLedgerVat201,
  INPUT_TAX_RATIO,
  issueDeadline,
  periodicTimeOfSupply,
  resolveTaxCode,
  timeOfSupply,
  UNVERIFIED,
  UNVERIFIED_CODES,
  VALUE_OF_SUPPLIES,
  VAT_LEDGER_PACKS,
  type Unverified,
  type UnverifiedCode,
} from "../src/index";
import { F, RATES } from "./vat-helpers";

const party = { name: "n", address: "a", trn: "t" };
const cfg = apportionConfigOn("2026-11-29");
const std = [{ id: "a", net: F(100), treatment: "standard" as const }];

/** One scenario per open item; each returns the flags it raised. */
const SCENARIOS: Record<UnverifiedCode, () => readonly Unverified[]> = {
  RATE_SOURCE_SECONDARY: () => computeDocumentVat(std, RATES).unverified,
  ROUNDING_TIE_CONVENTION: () => computeDocumentVat(std, RATES).unverified,
  ROUNDING_LEVEL_NOT_STATED: () => computeDocumentVat(std, RATES)
    .unverified,
  TEXT_VERSION_ER59_60: () => checkCreditNote({ phraseShown: true,
    supplier: party, recipient: party, recipientIsRegistrant: false,
    issueDate: "2026-03-10", originalInvoiceNumber: "1",
    valueOnInvoice: F(2), correctValue: F(1), difference: F(-1),
    taxOnDifference: F(0), explanation: "x", electronic: false })
    .unverified,
  EINVOICE_FIELD_LIST_NOT_APPLIED: () => checkTaxInvoice({
    kind: "simplified", phraseShown: true, supplier: party, recipient: null,
    recipientIsRegistrant: false, number: null, issueDate: "2026-03-02",
    supplyDateDiffers: false, supplyDate: null, lines: [], discountGiven:
    false, discountShown: false, grossAed: null, taxAed: null,
    currency: "AED", exchangeRate: null, reverseChargeApplies: false,
    reverseChargeStatement: null, eInvoiceRequired: true }, "2026-03-02")
    .unverified,
  ER60_8_CLAUSES_NOT_READ: () => checkCreditNote({ phraseShown: true,
    supplier: party, recipient: party, recipientIsRegistrant: false,
    issueDate: "2026-03-10", originalInvoiceNumber: "1",
    valueOnInvoice: null, correctValue: null, difference: null,
    taxOnDifference: null, explanation: "x", electronic: true })
    .unverified,
  CREDIT_NOTE_CHAIN_TEXT_PORTAL_ONLY: () => adjustDocument(adjustDocument(
    computeDocumentVat(std, RATES), { a: F(50) }, RATES).corrected,
  { a: F(20) }, RATES).unverified,
  CREDIT_NOTE_RECIPIENT_PARTICULARS_AMBIGUOUS: () => checkCreditNote(
    { phraseShown: true, supplier: party, recipient: party,
      recipientIsRegistrant: false, issueDate: "2026-03-10",
      originalInvoiceNumber: "1", valueOnInvoice: F(2),
      correctValue: F(1), difference: F(-1), taxOnDifference: F(0),
      explanation: "x", electronic: false }).unverified,
  CONSIDERATION_INCLUDES_TAX_NOT_STATED: () => checkTaxInvoice({
    kind: "simplified", phraseShown: true, supplier: party, recipient: null,
    recipientIsRegistrant: true, number: null, issueDate: "2026-03-02",
    supplyDateDiffers: false, supplyDate: null, lines: [], discountGiven:
    false, discountShown: false, grossAed: F(1), taxAed: F(0),
    currency: "AED", exchangeRate: null, reverseChargeApplies: false,
    reverseChargeStatement: null, eInvoiceRequired: false }, "2026-03-02")
    .unverified,
  ISSUE_DEADLINE_CONFLICT: () => issueDeadline({ kind: "tax-invoice",
    supplyDate: "2026-03-01", eInvoice: true }).unverified,
  DESIGNATED_ZONE_LIST_NOT_READ: () => resolveTaxCode({ code: "zero",
    chosen: null, direction: "sale", designatedZone: true }, RATES)
    .unverified,
  REVERSE_CHARGE_SCOPE_PARTIAL: () => resolveTaxCode({
    code: "reverse-charge", chosen: null, direction: "purchase",
    designatedZone: false }, RATES).unverified,
  VAT201_LAYOUT_2021_GUIDE: () => computeLedgerVat201({
    periodStart: "2026-10-01", periodEnd: "2026-12-31", lines: [],
    box2: { kind: "none" }, box6: { kind: "none" }, box7: { kind: "none" },
    adjustments: {}, refundRequested: false }).unverified,
  APPORTION_FUTURE_TEXT_COMMENCEMENT: () => VALUE_OF_SUPPLIES.propose(F(1),
    { method: "value-of-supplies", taxableSupplies: F(1), allSupplies: F(2),
      excludedFromTaxable: F(0), excludedFromAll: F(0) }, cfg).unverified,
  APPORTION_INPUT_RATIO_FORMULA_SECONDARY: () => INPUT_TAX_RATIO.propose(
    F(1), { method: "input-tax-ratio", deductionBearingInputVat: F(1),
      totalInputVat: F(2) }, cfg).unverified,
  APPORTION_ROUNDING_NOT_STATED: () => INPUT_TAX_RATIO.propose(F(1),
    { method: "input-tax-ratio", deductionBearingInputVat: F(1),
      totalInputVat: F(2) }, cfg).unverified,
  APPORTION_DENOMINATOR_UNRESOLVED: () => VALUE_OF_SUPPLIES.propose(F(1),
    { method: "value-of-supplies", taxableSupplies: F(1), allSupplies: F(2),
      excludedFromTaxable: F(0), excludedFromAll: F(0) }, cfg).unverified,
  APPORTION_ANNUAL_TEXT_COMMENCEMENT: () => [
    ...annualAdjustment([F(1)], F(2)).unverified,
    ...actualUseTest(F(1), F(2), cfg).unverified],
  CASH_LIMIT_NOT_FOUND: () => cashPaymentCheck({ method: "cash",
    value: F(1), onDate: "2026-11-29" }).unverified,
  TAX_POINT_ADVANCE_EXTENT: () => timeOfSupply({
    "payment-received": "2026-03-01" }).unverified,
  TAX_POINT_PERIODIC_YEAR_ANCHOR: () => periodicTimeOfSupply({
    "year-lapsed": "2027-01-01" }).unverified,
  BAD_DEBT_TEXT_PARTIAL: () => bad("2026-01-15"),
  BAD_DEBT_RECIPIENT_CLOCK_START: () => bad("2026-01-15"),
  MONTH_END_CLAMP: () => bad("2026-08-31"),
};

function bad(supplyDate: string): readonly Unverified[] {
  return badDebtRelief({ supplyDate, asOf: "2027-09-01", vatOnSupply: F(5),
    consideration: F(100), amountOutstanding: F(100),
    conditions: { taxCharged: true, writtenOff: true,
      recipientNotified: true } }).unverified;
}

describe("every open item surfaces (advisor gate, LEDGER 24t)", () => {
  it("has a scenario for each registry code, and no extra", () => {
    expect(Object.keys(SCENARIOS).sort()).toEqual(
      [...UNVERIFIED_CODES].sort());
  });
  for (const code of UNVERIFIED_CODES) {
    it(`${code} appears in a result, with its basis and reference`, () => {
      const hit = SCENARIOS[code]().find((u) => u.code === code);
      expect(hit).toBeDefined();
      expect(hit!.basis).toBe(UNVERIFIED[code].basis);
      expect(hit!.ref).toMatch(/note|register|second pass|spec|pack/);
    });
  }
  it("no basis or reference claims lawfulness", () => {
    for (const c of UNVERIFIED_CODES) {
      const text = `${UNVERIFIED[c].basis} ${UNVERIFIED[c].ref}`;
      expect(text).not.toMatch(/\b(compliant|lawful|approved|certified)\b/i);
    }
  });
});

describe("the pack and the sources hold the statutory values", () => {
  const SRC = join(import.meta.dirname, "..", "src", "vat");
  const files = readdirSync(SRC).filter((f) => f.endsWith(".ts"));
  it("the ledger pack rows are pinned", () => {
    const pack = VAT_LEDGER_PACKS[0]!;
    const rows = Object.entries(pack.params).map(([k, p]) =>
      [k, p.value, p.status]);
    expect(rows).toEqual([
      ["invoiceIssueDays", 14, "official"],
      ["summaryInvoiceDaysAfterMonthEnd", 14, "official"],
      ["simplifiedInvoiceLimitFils", 1000000, "official"],
      ["badDebtMonths", 6, "official"],
      ["actualUseThresholdFils", 25000000, "secondary"],
      ["valueOfSuppliesAfter", "2027-10-01", "secondary"],
      ["percentRounding", "HALF_UP", "convention"],
      ["cashPaymentLimitFils", null, "unsourced"],
    ]);
    for (const p of Object.values(pack.params)) {
      if (p.status !== "unsourced") expect(p.source).not.toBeNull();
    }
  });
  it("no source file holds a rate, a limit or a banned phrase", () => {
    const banned = [/compliant/i, /fta[\s-]*approved/i, /certified/i,
      /recoverable/i, /claimable/i, /(?<![\d.])5\s*%/, /\b0\.05\b/,
      /\b500n\b/, /\b25000000\b/, /\b1000000\b/];
    for (const f of files.filter((n) => n !== "pack.ts")) {
      const text = readFileSync(join(SRC, f), "utf8");
      for (const re of banned) expect(text, `${f} ${re}`).not.toMatch(re);
    }
  });
});
