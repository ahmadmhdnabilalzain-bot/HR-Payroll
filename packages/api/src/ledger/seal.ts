import {
  ledgerFils,
  sealBody,
  type SealHeader,
  type SealLine,
} from "@payroll/engine";
import { GENESIS_HASH, sha256Hex } from "../audit/canonical";
import { isoTimestamp } from "../db/db";

/** The first previous hash of every entity's chain. */
export { GENESIS_HASH };

/** sha256(prev || "\n" || the engine's canonical text of the journal). */
export function journalHash(prev: string, h: SealHeader,
  lines: readonly SealLine[]): string {
  return sha256Hex(`${prev}\n${sealBody(h, lines)}`);
}

/** The digest of a sealed detail text (the cipher text, not the plain). */
export const detailDigest = (bodyEnc: string): string => sha256Hex(bodyEnc);

/** What the database returns for a journal row (see 1803). */
export interface JournalRow {
  id: string;
  company_id: string;
  entity_id: string;
  series: string;
  number: bigint;
  entry_date: string;
  posting_date: string;
  original_period: string | null;
  currency: string;
  origin: string;
  source_type: string;
  source_id: string;
  rule_id: string | null;
  rule_version: number | null;
  reverses_id: string | null;
  memo: string | null;
  file_ids: string[];
  created_by: string;
  prepared_by: string | null;
  signed_off_by: string | null;
  line_count: number;
  total_debit: bigint;
  detail_digest: string | null;
  chain_seq: bigint;
  prev_hash: string;
  hash: string;
  created_at: string;
}

export interface LineRow {
  line_no: number;
  account_code: string;
  debit: bigint;
  credit: bigint;
  account_class: string;
  source_type: string;
  source_id: string;
  department_id: string | null;
  employee_ref: string | null;
  project_id: string | null;
  business_line: string | null;
  tax_code: string | null;
  vat_amount: bigint | null;
  tax_decided_by: string | null;
}

/** The columns to select for a `JournalRow` (arrays as JSON). */
export const JOURNAL_COLUMNS = `id, company_id, entity_id, series, number,
  entry_date, posting_date, original_period, currency, origin, source_type,
  source_id, rule_id, rule_version, reverses_id, memo,
  to_json(file_ids) AS file_ids, created_by, prepared_by, signed_off_by,
  line_count, total_debit, detail_digest, chain_seq, prev_hash, hash,
  created_at`;

export const LINE_COLUMNS = `line_no, account_code, debit, credit,
  account_class, source_type, source_id, department_id, employee_ref,
  project_id, business_line, tax_code, vat_amount, tax_decided_by`;

export function headerOf(r: JournalRow): SealHeader {
  return { journalId: r.id, companyId: r.company_id, entityId: r.entity_id,
    series: r.series, number: r.number, entryDate: r.entry_date,
    postingDate: r.posting_date, originalPeriod: r.original_period,
    currency: r.currency, origin: r.origin, sourceType: r.source_type,
    sourceId: r.source_id, ruleId: r.rule_id, ruleVersion: r.rule_version,
    reversesId: r.reverses_id, memo: r.memo, fileIds: r.file_ids,
    createdBy: r.created_by, preparedBy: r.prepared_by,
    signedOffBy: r.signed_off_by, createdAt: isoTimestamp(r.created_at),
    lineCount: r.line_count, totalDebit: ledgerFils(r.total_debit),
    detailDigest: r.detail_digest, chainSeq: r.chain_seq };
}

export function sealLineOf(r: LineRow): SealLine {
  return { lineNo: r.line_no, accountCode: r.account_code,
    debit: ledgerFils(r.debit), credit: ledgerFils(r.credit),
    accountClass: r.account_class, sourceType: r.source_type,
    sourceId: r.source_id, departmentId: r.department_id,
    employeeRef: r.employee_ref, projectId: r.project_id,
    businessLine: r.business_line, taxCode: r.tax_code,
    vatAmount: r.vat_amount === null ? null : ledgerFils(r.vat_amount),
    taxDecidedBy: r.tax_decided_by };
}
