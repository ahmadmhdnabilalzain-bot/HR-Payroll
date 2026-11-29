import { isValidIsoDate } from "../dates";
import { EngineError } from "../errors";
import { fils } from "../money";
import { checkDocumentVat } from "../tax/vat-line";
import { tinFromTrn } from "../tax/einvoicing";
import { checkTaxInvoice, type DraftLine } from "../vat/validate";
import { flagsOf, type Unverified } from "../vat/unverified";
import { ledgerFils, ledgerSum, type LedgerFils } from "./money";
import type {
  PostingEventInput,
  PostingEventType,
  PostingGroup,
  PostingTerm,
  RuleLine,
} from "./rules";
import { CODED_ACCOUNT } from "./rules";

/**
 * Supplier bills, pure (finance slice B, spec 3.4 and 3.15). Every
 * check here lists what disagrees; none says a document is valid or
 * that tax may be taken, and none reads a rate except through the
 * rule pack. A bill always carries an explicit tax code (`UND` until a
 * person picks one): the engine never infers a treatment.
 */

/** The tax treatment words `checkDocumentVat` understands. */
export type BillTreatment = "standard" | "zero-rated" | "exempt"
  | "out-of-scope" | "reverse-charge" | "undetermined";

export interface BillLine {
  description: string;
  quantity: string | null;
  unitPrice: LedgerFils | null;
  /** Net of the line, in fils, never negative (a note flips sides). */
  net: LedgerFils;
  /** The tax shown on the document for this line. */
  vat: LedgerFils;
  /** The account the line is coded to, or null until coded. */
  accountCode: string | null;
  /** A code of the company's tax code table; `UND` until decided. */
  taxCode: string;
  treatment: BillTreatment;
}

export interface BillParty {
  name: string | null;
  address: string | null;
  trn: string | null;
}

export interface BillDraft {
  kind: "bill" | "credit-note";
  supplier: BillParty;
  number: string | null;
  issueDate: string | null;
  supplyDate: string | null;
  dueDate: string | null;
  currency: string;
  exchangeRate: string | null;
  /** Names of fields a reader could not turn into an amount. */
  unreadFields?: readonly string[];
  lines: readonly BillLine[];
  /** Totals as printed on the document. */
  stated: { net: LedgerFils; vat: LedgerFils; gross: LedgerFils };
}

/** The tax code a line carries until a person decides its tax. */
export const UNDECIDED_CODE = "UND";

export type BillFindingCode =
  | "LINES_NOT_TOTAL" | "VAT_LINES_NOT_TOTAL" | "GROSS_NOT_NET_PLUS_VAT"
  | "VAT_OFF_RATE" | "VAT_ON_NON_STANDARD" | "TRN_SHAPE" | "NO_LINES"
  | "BAD_DATE" | "PARTICULARS_MISSING" | "UNCODED_LINE"
  | "FOREIGN_RATE_MISSING" | "DUE_BEFORE_ISSUE" | "REVERSE_CHARGE_NOT_BUILT"
  | "UNREADABLE_FIELD" | "TAX_NOT_DECIDED";

export interface BillFinding {
  code: BillFindingCode;
  severity: "error" | "warning";
  /** Where on the draft, e.g. `lines[2].accountCode`. */
  path: string;
}

export interface BillCheck {
  status: "proposed";
  findings: BillFinding[];
  /** Open items of the VAT engine, carried through unchanged. */
  unverified: readonly Unverified[];
  /** The taxpayer's own particulars (recipient) are not read here. */
  recipientNotChecked: true;
}

const add = (list: BillFinding[], code: BillFindingCode,
  severity: BillFinding["severity"], path: string): void => {
  list.push({ code, severity, path });
};

function arithmetic(d: BillDraft, out: BillFinding[]): void {
  if (d.lines.length === 0) add(out, "NO_LINES", "error", "lines");
  const net = ledgerSum(d.lines.map((l) => l.net));
  const vat = ledgerSum(d.lines.map((l) => l.vat));
  if (net !== d.stated.net) add(out, "LINES_NOT_TOTAL", "error", "stated.net");
  if (vat !== d.stated.vat) {
    add(out, "VAT_LINES_NOT_TOTAL", "error", "stated.vat");
  }
  if (d.stated.net + d.stated.vat !== d.stated.gross) {
    add(out, "GROSS_NOT_NET_PLUS_VAT", "error", "stated.gross");
  }
}

/** VAT once per document and treatment group, against the pack. */
function vatAgainstPack(d: BillDraft, out: BillFinding[],
  reasoned: boolean): void {
  const on = d.supplyDate ?? d.issueDate;
  if (on === null || !isValidIsoDate(on)) return;
  const groups = new Map<BillTreatment, { net: bigint; vat: bigint }>();
  for (const l of d.lines) {
    if (l.treatment === "undetermined") continue;
    const g = groups.get(l.treatment) ?? { net: 0n, vat: 0n };
    g.net += l.net;
    g.vat += l.vat;
    groups.set(l.treatment, g);
  }
  for (const [treatment, g] of groups) {
    if (g.net < 0n || g.vat < 0n) continue;
    const found = checkDocumentVat({ treatment: treatment as never,
      net: fils(g.net), vat: fils(g.vat) }, on);
    for (const f of found) {
      // Standard VAT off the rate is an error, unless a reason is given
      // (a second person then signs the bill with that reason in view).
      const off = f.code !== "VAT_ON_NON_STANDARD";
      add(out, off ? "VAT_OFF_RATE" : "VAT_ON_NON_STANDARD",
        off && !reasoned ? "error" : f.severity,
        `lines[treatment=${treatment}]`);
    }
  }
}

function particulars(d: BillDraft, out: BillFinding[]):
  readonly Unverified[] {
  const on = d.issueDate;
  if (on === null || !isValidIsoDate(on)) return [];
  const lines: DraftLine[] = d.lines.map((l) => ({
    description: l.description, unitPrice: l.unitPrice,
    quantity: l.quantity, rateShown: true,
    amountPayableAed: ledgerFils(l.net + l.vat) }));
  const r = checkTaxInvoice({ kind: "tax-invoice", phraseShown: true,
    supplier: d.supplier, recipient: null, recipientIsRegistrant: false,
    number: d.number, issueDate: d.issueDate,
    supplyDateDiffers: d.supplyDate !== null &&
      d.supplyDate !== d.issueDate, supplyDate: d.supplyDate, lines,
    discountGiven: false, discountShown: false,
    grossAed: d.currency === "AED" ? d.stated.gross : null,
    taxAed: d.stated.vat, currency: d.currency,
    exchangeRate: d.exchangeRate, reverseChargeApplies:
      d.lines.some((l) => l.treatment === "reverse-charge"),
    reverseChargeStatement: null, eInvoiceRequired: false }, on);
  for (const m of r.missing) {
    // The document type word is not on a bill's own screen; and the
    // amount in AED of an overseas bill is the rate's job below.
    if (m.code === "PHRASE" || m.code === "GROSS_AMOUNT" ||
      m.code === "REVERSE_CHARGE_STATEMENT" ||
      m.code === "EXCHANGE_RATE") continue;
    add(out, "PARTICULARS_MISSING", "warning", `${m.path} (${m.ref})`);
  }
  return r.unverified;
}

/**
 * The checks that never use a reader: lines against totals, VAT
 * against the pack, the supplier's TRN shape, particulars of the
 * document (ER 59, supplier side only), dates, coding.
 */
export function checkBill(d: BillDraft,
  opts: { reason?: boolean } = {}): BillCheck {
  const findings: BillFinding[] = [];
  arithmetic(d, findings);
  vatAgainstPack(d, findings, opts.reason === true);
  for (const [path, v] of [["issueDate", d.issueDate],
    ["supplyDate", d.supplyDate], ["dueDate", d.dueDate]] as const) {
    if (v !== null && !isValidIsoDate(v)) add(findings, "BAD_DATE",
      "error", path);
  }
  // The journal needs a date: without an issue date nothing can post.
  if (d.issueDate === null) add(findings, "BAD_DATE", "error", "issueDate");
  if (d.issueDate !== null && d.dueDate !== null &&
    isValidIsoDate(d.issueDate) && isValidIsoDate(d.dueDate) &&
    d.dueDate < d.issueDate) {
    add(findings, "DUE_BEFORE_ISSUE", "warning", "dueDate");
  }
  if (d.supplier.trn !== null && !trnOk(d.supplier.trn)) {
    add(findings, "TRN_SHAPE", "warning", "supplier.trn");
  }
  if (d.currency !== "AED" && (d.exchangeRate === null ||
    d.exchangeRate.trim() === "")) {
    add(findings, "FOREIGN_RATE_MISSING", "error", "exchangeRate");
  }
  for (const f of d.unreadFields ?? []) {
    add(findings, "UNREADABLE_FIELD", "error", f);
  }
  d.lines.forEach((l, i) => {
    // Reverse charge is analysis only in this mode (spec 3.7): it is not
    // posted to the payable or to held input VAT, so it is not built.
    if (l.treatment === "reverse-charge") {
      add(findings, "REVERSE_CHARGE_NOT_BUILT", "error",
        `lines[${i}].treatment`);
    }
    // A line whose tax is not decided never goes forward (LEDGER 24bq).
    if (l.treatment === "undetermined" || l.taxCode === UNDECIDED_CODE) {
      add(findings, "TAX_NOT_DECIDED", "error", `lines[${i}].taxCode`);
    }
    if (l.accountCode === null) {
      add(findings, "UNCODED_LINE", "warning", `lines[${i}].accountCode`);
    }
  });
  const unverified = particulars(d, findings);
  return { status: "proposed", findings, unverified: flagsOf(
    unverified.map((u) => u.code)), recipientNotChecked: true };
}

/** 15 digits and a TIN that the pack can cut from it. */
export function trnOk(trn: string): boolean {
  try {
    tinFromTrn(trn);
    return true;
  } catch (e) {
    if (e instanceof EngineError) return false;
    throw e;
  }
}

/** A bill may be submitted when no finding is an error. */
export const submittable = (c: BillCheck): boolean =>
  !c.findings.some((f) => f.severity === "error");

/** The bill terms of one coded group, as the rules engine reads them. */
function group(net: bigint, vat: bigint, account: string,
  taxCode: string): PostingGroup {
  const terms: Partial<Record<PostingTerm, bigint>> = {
    "bill.net": net, "bill.vat": vat, "bill.gross": net + vat };
  return { department: null, headcount: 0, terms, account, taxCode };
}

/**
 * The event a bill posts: one group per (account, tax code), so the
 * credit to trade payables is the gross and each expense line keeps
 * its own tax code and the VAT shown for it. Lines not coded yet make
 * a refusal, not a guess.
 */
export function billEvent(d: Pick<BillDraft, "kind" | "lines">):
  PostingEventInput {
  const by = new Map<string, { net: bigint; vat: bigint; account: string;
    taxCode: string }>();
  for (const l of d.lines) {
    if (l.accountCode === null) {
      throw new EngineError("UNCODED_LINE", "A line has no account");
    }
    const key = `${l.accountCode}|${l.taxCode}`;
    const g = by.get(key) ?? { net: 0n, vat: 0n, account: l.accountCode,
      taxCode: l.taxCode };
    g.net += l.net;
    g.vat += l.vat;
    by.set(key, g);
  }
  const event: PostingEventType = d.kind === "bill" ? "bill"
    : "bill-credit-note";
  return { event, groups: [...by.values()].map((g) =>
    group(g.net, g.vat, g.account, g.taxCode)) };
}

/** A sample bill each version of a rule must balance on (dry run). */
export const SAMPLE_BILLS: Record<"bill" | "bill-credit-note",
  PostingEventInput> = {
  bill: { event: "bill", groups: [group(100_000n, 5_000n, "coded", "SR"),
    group(40_000n, 0n, "coded", "ZR")] },
  "bill-credit-note": { event: "bill-credit-note", groups: [
    group(100_000n, 5_000n, "coded", "SR")] },
};

const line = (side: "debit" | "credit", account: string,
  term: PostingTerm, dimension: RuleLine["dimension"]): RuleLine =>
  ({ account, side, term, dimension });

/**
 * The bill rules as data. They are not built in: a person with the
 * manage-rules grant proposes each, and a second person signs it off
 * (spec 3.6), so posting a bill waits for that decision.
 */
export const BILL_RULE_DEFS: readonly { ruleId: string;
  event: "bill" | "bill-credit-note"; series: string;
  lines: readonly RuleLine[] }[] = [
  { ruleId: "bill", event: "bill", series: "AP", lines: [
    line("debit", CODED_ACCOUNT, "bill.net", "coded"),
    line("debit", "1415", "bill.vat", "none"),
    line("credit", "2010", "bill.gross", "none")] },
  { ruleId: "bill-credit-note", event: "bill-credit-note", series: "AP",
    lines: [
      line("debit", "2010", "bill.gross", "none"),
      line("credit", CODED_ACCOUNT, "bill.net", "coded"),
      line("credit", "1415", "bill.vat", "none")] },
];

export const billTotal = (d: Pick<BillDraft, "lines">): LedgerFils =>
  ledgerSum(d.lines.map((l) => ledgerFils(l.net + l.vat)));
