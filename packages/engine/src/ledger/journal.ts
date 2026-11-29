import { EngineError } from "../errors";
import {
  LEDGER_ZERO,
  ledgerSum,
  type LedgerFils,
} from "./money";

/**
 * The pure journal core (spec 3.1 principle 4, 3.3): the balance check,
 * the reversal of sides and the canonical text that is hashed. No
 * database, clock or crypto: the API computes the SHA-256 of the text.
 */
export interface SideLine {
  debit: LedgerFils;
  credit: LedgerFils;
}

/**
 * A journal needs two lines or more; each line has exactly one side
 * above zero (never negative); debits equal credits. Returns the total
 * debit. Every sum is range-checked, so an overflow throws.
 */
export function checkBalanced(lines: readonly SideLine[]): LedgerFils {
  if (lines.length < 2) {
    throw new EngineError("JOURNAL_TOO_FEW_LINES",
      "A journal needs at least two lines");
  }
  lines.forEach((l, i) => {
    const oneSide = l.debit >= LEDGER_ZERO && l.credit >= LEDGER_ZERO &&
      (l.debit > LEDGER_ZERO) !== (l.credit > LEDGER_ZERO);
    if (!oneSide) {
      throw new EngineError("JOURNAL_LINE_SIDES",
        "A line is a debit or a credit above zero, never both or neither",
        { line: String(i + 1) });
    }
  });
  const debit = ledgerSum(lines.map((l) => l.debit));
  const credit = ledgerSum(lines.map((l) => l.credit));
  if (debit !== credit) {
    throw new EngineError("JOURNAL_UNBALANCED",
      "Debits and credits differ",
      { debit: debit.toString(), credit: credit.toString() });
  }
  return debit;
}

/** The same lines with debit and credit swapped (a reversal). */
export function swapSides<T extends SideLine>(lines: readonly T[]): T[] {
  return lines.map((l) => ({ ...l, debit: l.credit, credit: l.debit }));
}

/** The version of the canonical text; a change is a new number. */
export const SEAL_VERSION = 1;

export interface SealHeader {
  journalId: string;
  companyId: string;
  entityId: string;
  series: string;
  number: bigint;
  entryDate: string;
  postingDate: string;
  originalPeriod: string | null;
  currency: string;
  origin: string;
  sourceType: string;
  sourceId: string;
  ruleId: string | null;
  ruleVersion: number | null;
  reversesId: string | null;
  memo: string | null;
  fileIds: readonly string[];
  createdBy: string;
  preparedBy: string | null;
  signedOffBy: string | null;
  /** ISO 8601 UTC with three fraction digits and "Z". */
  createdAt: string;
  lineCount: number;
  totalDebit: LedgerFils;
  detailDigest: string | null;
  chainSeq: bigint;
}

export interface SealLine {
  lineNo: number;
  accountCode: string;
  debit: LedgerFils;
  credit: LedgerFils;
  accountClass: string;
  sourceType: string;
  sourceId: string;
  departmentId: string | null;
  employeeRef: string | null;
  projectId: string | null;
  businessLine: string | null;
  taxCode: string | null;
  vatAmount: LedgerFils | null;
  taxDecidedBy: string | null;
}

const big = (v: bigint | null): string | null =>
  v === null ? null : v.toString();

/**
 * The text that is hashed for one journal: a fixed-order array of
 * strings, numbers and nulls (so there is one spelling), the lines in
 * line order, the file ids sorted. Everything the spec puts in the
 * hash is here, null where A1a does not use it yet (rule version,
 * files). The previous hash is added by the caller.
 */
export function sealBody(h: SealHeader, lines: readonly SealLine[]): string {
  const ordered = [...lines].sort((a, b) => a.lineNo - b.lineNo);
  return JSON.stringify([
    `ledger-journal/v${SEAL_VERSION}`,
    h.journalId, h.companyId, h.entityId, h.series, h.number.toString(),
    h.entryDate, h.postingDate, h.originalPeriod, h.currency, h.origin,
    h.sourceType, h.sourceId, h.ruleId, h.ruleVersion, h.reversesId,
    h.memo, [...h.fileIds].sort(), h.createdBy, h.preparedBy,
    h.signedOffBy, h.createdAt, h.lineCount, h.totalDebit.toString(),
    h.detailDigest, h.chainSeq.toString(),
    ordered.map((l) => [l.lineNo, l.accountCode, l.debit.toString(),
      l.credit.toString(), l.accountClass, l.sourceType, l.sourceId,
      l.departmentId, l.employeeRef, l.projectId, l.businessLine,
      l.taxCode, big(l.vatAmount), l.taxDecidedBy]),
  ]);
}
