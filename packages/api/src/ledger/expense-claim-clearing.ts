import { clearingEvent, ledgerFils, paidEventOf } from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { claimEntity, CLAIM_SOURCE } from "./expense-claim-posting";
import { companyKeyOf, payloadOf, writePostingEvent } from "./outbox";

/**
 * Claims repaid through the pay file (LEDGER 24bn residual). The seam
 * with the pay file's own clearing (`file-clearing.ts`, which this file
 * never touches or imports) is two calls, both made by the code that
 * owns the file, in its own transaction, right after its own step:
 *
 *   1. the file is marked paid  -> `repayClaimsViaFile`
 *      (the claims of the file's run that reached the ledger are repaid:
 *      Dr 2130, Cr 1090, event `expense-paid`; the claim is "repaid");
 *   2. a statement line is matched to the file -> `matchClaimsStatementLine`
 *      (1090 clears to the mode's cash side, event `statement-match`
 *      under its own source type, so it never meets the file's own
 *      statement step; the claim is "closed").
 *
 * Both are idempotent and queue only: the posting worker posts. A
 * company with no ledger entity does nothing. A claim whose entry never
 * reached the ledger (signed off before finance was on) is not repaid
 * here, because nothing was ever credited to 2130 for it.
 */
export interface ClaimsFilePaid {
  /** The pay file, as the file's owner names it. */
  fileId: string;
  /** The run whose claims the file pays. */
  payRunId: string;
  /** YYYY-MM-DD the file was marked paid. */
  date: string;
  by: string;
  signedOffBy: string;
}

export interface ClaimsStatementLine {
  fileId: string;
  /** The statement line's own reference: the idempotency key. */
  lineRef: string;
  /** The line's amount for the claims, fils; when given it must match. */
  amount?: bigint;
  date: string;
  by: string;
  signedOffBy: string;
}

export interface ClaimsStep {
  count: number;
  /** Fils. */
  total: bigint;
}

const NONE: ClaimsStep = { count: 0, total: 0n };

const detailOf = (rows: readonly { claim_id: string; gross: bigint }[]) =>
  ({ employees: rows.map((r) => ({ ref: r.claim_id,
    terms: { "bill.gross": BigInt(r.gross).toString() } })) });

/** Step 1: the file was marked paid; its claims are repaid. */
export async function repayClaimsViaFile(tx: Db, deps: HandlerDeps,
  companyId: string, f: ClaimsFilePaid, at: string): Promise<ClaimsStep> {
  const entityId = await claimEntity(tx, companyId);
  if (entityId === null) return NONE;
  const rows = await tx.query<{ claim_id: string; gross: bigint }>(
    `INSERT INTO expense_claim_repayments (company_id, claim_id, entity_id,
       pay_run_id, file_id, gross, repaid_on, repaid_by, repaid_at)
     SELECT c.company_id, c.id, $2::uuid, c.pay_run_id, $4::text, c.total,
       $5::date, $6::uuid, $7::timestamptz
     FROM expense_claims c
     WHERE c.company_id = $1 AND c.pay_run_id = $3
       AND c.status = 'reimbursed' AND c.total > 0
       AND EXISTS (SELECT 1 FROM posting_events e
         WHERE e.company_id = c.company_id AND e.source_type = $8::text
           AND e.source_id = c.id::text AND e.revision = 1)
     ORDER BY c.id
     ON CONFLICT (company_id, claim_id) DO NOTHING
     RETURNING claim_id, gross`,
    [companyId, entityId, f.payRunId, f.fileId, f.date, f.by, at,
      CLAIM_SOURCE]);
  if (rows.length === 0) return NONE;
  const total = rows.reduce((n, r) => n + BigInt(r.gross), 0n);
  const [seq] = await tx.query<{ n: string }>(
    `SELECT count(*)::text AS n FROM posting_events
     WHERE company_id = $1 AND source_type = 'expense-paid'
       AND starts_with(source_id, $2)`, [companyId, `${f.fileId}:`]);
  await writePostingEvent(tx, await companyKeyOf(tx, deps, companyId), {
    companyId, entityId, sourceType: "expense-paid",
    sourceId: `${f.fileId}:${Number(seq!.n) + 1}`, revision: 1,
    event: "expense-paid", entryDate: f.date,
    payload: payloadOf(paidEventOf(total).groups, detailOf(rows)),
    preparedBy: f.by, signedOffBy: f.signedOffBy, at, newId: deps.newId });
  await appendAudit(tx, { companyId, at, actorUserId: f.by,
    action: "ledger.expense-claims-repaid", entityType: "expense-claim",
    entityId: null, data: { count: rows.length } });
  return { count: rows.length, total };
}

/** Step 2: the statement line carrying the file was matched. */
export async function matchClaimsStatementLine(tx: Db, deps: HandlerDeps,
  companyId: string, m: ClaimsStatementLine, at: string)
  : Promise<ClaimsStep> {
  const entityId = await claimEntity(tx, companyId);
  if (entityId === null) return NONE;
  const rows = await tx.query<{ claim_id: string; gross: bigint }>(
    `SELECT claim_id, gross FROM expense_claim_repayments
     WHERE company_id = $1 AND file_id = $2 AND matched_at IS NULL
     ORDER BY claim_id FOR UPDATE`, [companyId, m.fileId]);
  if (rows.length === 0) return NONE;
  const total = rows.reduce((n, r) => n + BigInt(r.gross), 0n);
  if (m.amount !== undefined && m.amount !== total) {
    throw new CodedError("CLAIM_LINE_AMOUNT",
      "The statement line is not the amount of the claims repaid with " +
      "this file");
  }
  const w = await writePostingEvent(tx, await companyKeyOf(tx, deps,
    companyId), { companyId, entityId,
    sourceType: "expense-statement-match", sourceId: m.lineRef,
    revision: 1, event: "statement-match", entryDate: m.date,
    payload: payloadOf(clearingEvent("statement-match",
      ledgerFils(total)).groups, detailOf(rows)),
    preparedBy: m.by, signedOffBy: m.signedOffBy, at,
    newId: deps.newId });
  // The same line twice: the first match stands.
  if (!w.inserted) return NONE;
  await tx.query(
    `UPDATE expense_claim_repayments SET matched_line = $3,
       matched_on = $4::date, matched_by = $5, matched_at = $6
     WHERE company_id = $1 AND file_id = $2 AND matched_at IS NULL`,
    [companyId, m.fileId, m.lineRef, m.date, m.by, at]);
  await appendAudit(tx, { companyId, at, actorUserId: m.by,
    action: "ledger.expense-claims-closed", entityType: "expense-claim",
    entityId: null, data: { count: rows.length } });
  return { count: rows.length, total };
}

export type ClaimLedgerState = "queued" | "posted" | "voided" | "repaid"
  | "closed";

export interface ClaimLedgerRow {
  claimId: string;
  state: ClaimLedgerState;
  entryDate: string;
  journalId: string | null;
  fileId: string | null;
  repaidOn: string | null;
  matchedLine: string | null;
  matchedOn: string | null;
}

interface StateRow {
  claim_id: string;
  entry_date: string;
  journal_id: string | null;
  voided: boolean;
  file_id: string | null;
  repaid_on: string | null;
  matched_line: string | null;
  matched_on: string | null;
}

const stateOf = (r: StateRow): ClaimLedgerState => r.voided ? "voided"
  : r.matched_line !== null ? "closed" : r.file_id !== null ? "repaid"
    : r.journal_id !== null ? "posted" : "queued";

/** Where each claim of the entity stands in the ledger, newest first. */
export async function listClaimLedger(tx: Db, companyId: string,
  entityId: string, limit: number): Promise<ClaimLedgerRow[]> {
  const rows = await tx.query<StateRow>(
    `SELECT e.source_id AS claim_id, e.entry_date, pj.journal_id,
       EXISTS (SELECT 1 FROM posting_events v
         WHERE v.company_id = e.company_id AND v.source_type = e.source_type
           AND v.source_id = e.source_id AND v.revision = 2) AS voided,
       r.file_id, r.repaid_on, r.matched_line, r.matched_on
     FROM posting_events e
     LEFT JOIN posting_journals pj ON pj.company_id = e.company_id
       AND pj.event_id = e.id
     LEFT JOIN expense_claim_repayments r ON r.company_id = e.company_id
       AND r.claim_id::text = e.source_id
     WHERE e.company_id = $1 AND e.entity_id = $2 AND e.source_type = $3
       AND e.revision = 1
     ORDER BY e.created_at DESC, e.id LIMIT $4`,
    [companyId, entityId, CLAIM_SOURCE, limit]);
  return rows.map((r) => ({ claimId: r.claim_id, state: stateOf(r),
    entryDate: r.entry_date, journalId: r.journal_id, fileId: r.file_id,
    repaidOn: r.repaid_on, matchedLine: r.matched_line,
    matchedOn: r.matched_on }));
}
