import { ledgerFils, swapSides } from "@payroll/engine";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import { insertJournal } from "./journal-post";
import type {
  JournalIn,
  JournalLineIn,
  JournalOrigin,
  JournalWriter,
  PostedJournal,
} from "./journal-types";
import {
  JOURNAL_COLUMNS,
  LINE_COLUMNS,
  type JournalRow,
  type LineRow,
} from "./seal";

/** A stored journal with its lines, as the reversal needs them. */
export async function loadJournal(tx: Db, companyId: string,
  journalId: string): Promise<{ header: JournalRow; lines: LineRow[] }> {
  const [header] = await tx.query<JournalRow>(
    `SELECT ${JOURNAL_COLUMNS} FROM journals
     WHERE company_id = $1 AND id = $2`, [companyId, journalId]);
  if (header === undefined) {
    throw new CodedError("JOURNAL_NOT_FOUND", "No such journal");
  }
  const lines = await tx.query<LineRow>(
    `SELECT ${LINE_COLUMNS} FROM journal_lines
     WHERE company_id = $1 AND journal_id = $2 ORDER BY line_no`,
    [companyId, journalId]);
  return { header, lines };
}

export interface ReversalPlan {
  postingDate: string;
  originalPeriod: string | null;
  origin: JournalOrigin;
  preparedBy?: string | null;
  signedOffBy?: string | null;
  memo?: string | null;
}

const lineIn = (l: LineRow): JournalLineIn => ({ accountCode: l.account_code,
  debit: ledgerFils(l.debit), credit: ledgerFils(l.credit),
  sourceType: l.source_type, sourceId: l.source_id,
  departmentId: l.department_id, employeeRef: l.employee_ref,
  projectId: l.project_id, businessLine: l.business_line,
  taxCode: l.tax_code,
  vatAmount: l.vat_amount === null ? null : ledgerFils(l.vat_amount),
  taxDecidedBy: l.tax_decided_by });

/**
 * Posts the mirror of a stored journal (debit and credit swapped, same
 * accounts, dimensions and tax codes) and links it with `reverses_id`.
 * A journal is reversed once, and a reversal is not itself reversed:
 * a mistake is a reversal plus a new entry. The sealed detail of the
 * original stays with the original.
 */
export async function insertReversal(tx: Db, w: JournalWriter,
  journalId: string, plan: ReversalPlan): Promise<PostedJournal> {
  const { header, lines } = await loadJournal(tx, w.companyId, journalId);
  if (header.reverses_id !== null) {
    throw new CodedError("REVERSAL_OF_REVERSAL",
      "A reversal is not reversed: post a new entry instead");
  }
  const [done] = await tx.query(
    `SELECT 1 FROM journals WHERE company_id = $1 AND reverses_id = $2`,
    [w.companyId, journalId]);
  if (done !== undefined) {
    throw new CodedError("ALREADY_REVERSED",
      "This journal already has its reversal");
  }
  const j: JournalIn = { entityId: header.entity_id, series: header.series,
    entryDate: plan.postingDate, postingDate: plan.postingDate,
    originalPeriod: plan.originalPeriod, origin: plan.origin,
    sourceType: header.source_type, sourceId: header.source_id,
    reversesId: journalId,
    memo: plan.memo ?? `Reversal of ${header.series}-${header.number}`,
    preparedBy: plan.preparedBy ?? null,
    signedOffBy: plan.signedOffBy ?? null,
    lines: swapSides(lines.map(lineIn)) };
  return insertJournal(tx, w, j);
}
