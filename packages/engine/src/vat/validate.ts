import { isValidIsoDate } from "../dates";
import type { LedgerFils } from "../ledger/money";
import { selectPack } from "../rules/select";
import type { RulePack } from "../rules/types";
import { intParam } from "../tax/params";
import { VAT_LEDGER_PACKS } from "./pack";
import { flagsOf, type Proposed, type UnverifiedCode } from "./unverified";

/** One particular the draft does not carry, with its source clause. */
export interface Missing {
  code: string;
  ref: string;
  path: string;
}

/**
 * The result of a particulars check. It lists what is absent against
 * the clauses read; it is not a verdict that a document is valid, and
 * it adds nothing that the clauses do not say (no number formats).
 */
export interface Particulars extends Proposed {
  checkedAgainst: string;
  missing: Missing[];
  /** Why the chosen document type cannot be used, if it cannot. */
  routeProblems: Missing[];
}

export interface PartyParticulars {
  name: string | null;
  address: string | null;
  trn: string | null;
}

export interface DraftLine {
  description: string | null;
  unitPrice: LedgerFils | null;
  quantity: string | null;
  rateShown: boolean;
  amountPayableAed: LedgerFils | null;
}

export interface TaxInvoiceDraft {
  kind: "tax-invoice" | "simplified";
  phraseShown: boolean;
  supplier: PartyParticulars;
  recipient: PartyParticulars | null;
  recipientIsRegistrant: boolean;
  number: string | null;
  issueDate: string | null;
  /** Needed when the supply date differs from the issue date. */
  supplyDateDiffers: boolean;
  supplyDate: string | null;
  lines: readonly DraftLine[];
  discountGiven: boolean;
  discountShown: boolean;
  grossAed: LedgerFils | null;
  taxAed: LedgerFils | null;
  /** "AED", or the currency the document was converted from. */
  currency: string;
  exchangeRate: string | null;
  reverseChargeApplies: boolean;
  reverseChargeStatement: string | null;
  /** E-invoicing applies to this supply (ER 59(16)). */
  eInvoiceRequired: boolean;
}

export interface CreditNoteDraft {
  phraseShown: boolean;
  supplier: PartyParticulars;
  recipient: PartyParticulars | null;
  recipientIsRegistrant: boolean;
  issueDate: string | null;
  originalInvoiceNumber: string | null;
  valueOnInvoice: LedgerFils | null;
  correctValue: LedgerFils | null;
  difference: LedgerFils | null;
  taxOnDifference: LedgerFils | null;
  explanation: string | null;
  /** Issued as an electronic credit note (ER 60(8)). */
  electronic: boolean;
}

const blank = (s: string | null | undefined): boolean =>
  s === null || s === undefined || s.trim() === "";

class Sink {
  readonly missing: Missing[] = [];
  readonly route: Missing[] = [];
  need(ok: boolean, code: string, ref: string, path: string): void {
    if (!ok) this.missing.push({ code, ref, path });
  }
  bar(bad: boolean, code: string, ref: string): void {
    if (bad) this.route.push({ code, ref, path: "kind" });
  }
}

/** Which of a party's particulars a clause asks for. */
interface Want { name: boolean; address: boolean; trn: boolean }
const ALL: Want = { name: true, address: true, trn: true };
const NONE: Want = { name: false, address: false, trn: false };

function party(s: Sink, p: PartyParticulars | null, ref: string,
  path: string, want: Want): void {
  if (want.name) s.need(!blank(p?.name), "NAME", ref, `${path}.name`);
  if (want.address) {
    s.need(!blank(p?.address), "ADDRESS", ref, `${path}.address`);
  }
  if (want.trn) s.need(!blank(p?.trn), "TRN", ref, `${path}.trn`);
}

function dateOk(s: string | null): boolean {
  return s !== null && isValidIsoDate(s);
}

function simplifiedRoute(s: Sink, d: TaxInvoiceDraft, limit: bigint): void {
  const ref = "ER 59(5), 59(16)";
  s.bar(d.recipientIsRegistrant && (d.grossAed === null ||
    d.grossAed > limit), "SIMPLIFIED_ABOVE_LIMIT", ref);
  s.bar(d.reverseChargeApplies, "SIMPLIFIED_REVERSE_CHARGE", ref);
  s.bar(d.eInvoiceRequired, "SIMPLIFIED_NOT_FOR_EINVOICE", ref);
}

function checkLines(s: Sink, d: TaxInvoiceDraft, full: boolean): void {
  const ref = full ? "ER 59(1)(g)" : "ER 59(2)";
  s.need(d.lines.length > 0, "LINES", ref, "lines");
  d.lines.forEach((l, i) => {
    s.need(!blank(l.description), "DESCRIPTION", ref,
      `lines[${i}].description`);
    if (!full) return;
    s.need(l.unitPrice !== null, "UNIT_PRICE", "ER 59(1)(h)",
      `lines[${i}].unitPrice`);
    s.need(!blank(l.quantity), "QUANTITY", "ER 59(1)(h)",
      `lines[${i}].quantity`);
    s.need(l.rateShown, "RATE", "ER 59(1)(h)", `lines[${i}].rateShown`);
    s.need(l.amountPayableAed !== null, "AMOUNT_PAYABLE", "ER 59(1)(h)",
      `lines[${i}].amountPayableAed`);
  });
}

function checkFull(s: Sink, d: TaxInvoiceDraft): void {
  // The whole of clause (c) is conditional: "if the recipient is a
  // registrant" (note 1.2).
  party(s, d.recipient, "ER 59(1)(c)", "recipient",
    d.recipientIsRegistrant ? ALL : NONE);
  s.need(!blank(d.number), "NUMBER", "ER 59(1)(d)", "number");
  if (d.supplyDateDiffers) {
    s.need(dateOk(d.supplyDate), "SUPPLY_DATE", "ER 59(1)(f)", "supplyDate");
  }
  s.need(!d.discountGiven || d.discountShown, "DISCOUNT", "ER 59(1)(i)",
    "discountShown");
  s.need(d.grossAed !== null, "GROSS_AMOUNT", "ER 59(1)(j)", "grossAed");
  if (d.currency !== "AED") {
    s.need(!blank(d.exchangeRate), "EXCHANGE_RATE", "ER 59(1)(k), DL 69",
      "exchangeRate");
  }
  s.need(!d.reverseChargeApplies || !blank(d.reverseChargeStatement),
    "REVERSE_CHARGE_STATEMENT", "ER 59(1)(l)", "reverseChargeStatement");
}

/**
 * Tax invoice particulars (ER 59(1)(a)-(l)) or simplified invoice
 * particulars (ER 59(2)), with the simplified route test (ER 59(5),
 * 59(16)) and the TRN on the document (DL 79). The limit is a pack
 * parameter read on `onDate`. The electronic field list is not applied.
 */
export function checkTaxInvoice(
  d: TaxInvoiceDraft,
  onDate: string,
  packs: readonly RulePack[] = VAT_LEDGER_PACKS,
): Particulars {
  const s = new Sink();
  const full = d.kind === "tax-invoice";
  s.need(d.phraseShown, "PHRASE", full ? "ER 59(1)(a)" : "ER 59(2)",
    "phraseShown");
  party(s, d.supplier, full ? "ER 59(1)(b), DL 79" : "ER 59(2), DL 79",
    "supplier", ALL);
  s.need(dateOk(d.issueDate), "ISSUE_DATE", full ? "ER 59(1)(e)"
    : "ER 59(2)", "issueDate");
  checkLines(s, d, full);
  s.need(d.taxAed !== null, "TAX_AMOUNT", full ? "ER 59(1)(k)"
    : "ER 59(2)", "taxAed");
  if (full) checkFull(s, d);
  else {
    s.need(d.grossAed !== null, "TOTAL_CONSIDERATION", "ER 59(2)",
      "grossAed");
    const limit = intParam(selectPack(packs, onDate),
      "simplifiedInvoiceLimitFils", undefined, 0).v;
    simplifiedRoute(s, d, limit);
  }
  const codes: UnverifiedCode[] = ["TEXT_VERSION_ER59_60"];
  if (d.eInvoiceRequired) codes.push("EINVOICE_FIELD_LIST_NOT_APPLIED");
  if (!full && d.recipientIsRegistrant) {
    codes.push("CONSIDERATION_INCLUDES_TAX_NOT_STATED");
  }
  return { status: "proposed", missing: s.missing,
    routeProblems: s.route, unverified: flagsOf(codes),
    checkedAgainst: full ? "ER 59(1), DL 79" : "ER 59(2), 59(5), DL 79" };
}

function valueBlock(s: Sink, d: CreditNoteDraft): void {
  const ref = "ER 60(1)(e)";
  const v = [d.valueOnInvoice, d.correctValue, d.difference,
    d.taxOnDifference];
  s.need(v.every((x) => x !== null), "VALUE_BLOCK", ref, "values");
  if (d.valueOnInvoice !== null && d.correctValue !== null &&
    d.difference !== null) {
    s.need(d.correctValue - d.valueOnInvoice === d.difference,
      "VALUE_BLOCK_INCONSISTENT", ref, "difference");
  }
}

/**
 * Tax credit note particulars (ER 60(1)); an electronic credit note
 * drops item (1)(e) only (ER 60(8) as far as it is read).
 */
export function checkCreditNote(d: CreditNoteDraft): Particulars {
  const s = new Sink();
  s.need(d.phraseShown, "PHRASE", "ER 60(1)", "phraseShown");
  party(s, d.supplier, "ER 60(1), DL 79", "supplier", ALL);
  party(s, d.recipient, "ER 60(1)", "recipient",
    { name: true, address: true, trn: d.recipientIsRegistrant });
  s.need(dateOk(d.issueDate), "ISSUE_DATE", "ER 60(1)", "issueDate");
  s.need(!blank(d.originalInvoiceNumber), "SUPPLY_IDENTIFIED", "ER 60(1)",
    "originalInvoiceNumber");
  s.need(!blank(d.explanation), "EXPLANATION", "ER 60(1)", "explanation");
  if (!d.electronic) valueBlock(s, d);
  const codes: UnverifiedCode[] = ["TEXT_VERSION_ER59_60",
    "CREDIT_NOTE_RECIPIENT_PARTICULARS_AMBIGUOUS"];
  if (d.electronic) {
    codes.push("ER60_8_CLAUSES_NOT_READ", "EINVOICE_FIELD_LIST_NOT_APPLIED");
  }
  return { status: "proposed", missing: s.missing, routeProblems: [],
    unverified: flagsOf(codes), checkedAgainst: "ER 60(1), DL 79" };
}
