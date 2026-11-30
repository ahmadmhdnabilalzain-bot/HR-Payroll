import type { ProFlag } from "@payroll/contract";
import type { Db } from "../db/db";

/**
 * The PRO share portal's rows (migration 2140). Every function runs in
 * the caller's transaction as payroll_app, so row-level security keeps
 * one company to itself; the company id is still passed and checked in
 * each statement. Only the token's hash is ever stored.
 */
export interface CaseRow {
  id: string; seq: number; ref: string; paper_kind: string;
  request_type: string; holder_name: string | null; request: string;
  needed_by: string | null; state: string; raised_by: string;
  raised_at: string; paid_total: bigint | null; paid_on: string | null;
  paid_method: string | null; closed_at: string | null;
}

export interface LinkRow {
  id: string; case_id: string; scope: string; token_hash: string;
  created_at: string; expires_at: string; revoked_at: string | null;
  opened: number; last_opened_at: string | null;
}

export interface SubmissionRow {
  id: string; case_id: string; kind: string; total: bigint;
  days: number | null; reference: string | null; note: string;
  flags: string[]; submitted_at: string;
}

const CASE_COLS = `id, seq, ref, paper_kind, request_type, holder_name,
  request, needed_by, state, raised_by, raised_at, paid_total, paid_on,
  paid_method, closed_at`;
const LINK_COLS = `id, case_id, scope, token_hash, created_at, expires_at,
  revoked_at, opened, last_opened_at`;
const SUB_COLS = `id, case_id, kind, total, days, reference, note,
  array_to_json(flags) AS flags, submitted_at`;

export interface NewCase {
  id: string; paperKind: string; requestType: string;
  holderName: string | null; request: string; neededBy: string | null;
  raisedBy: string; raisedAt: string;
}

/** The next reference, counted per company; serialised by a lock. */
export async function insertCase(tx: Db, company: string, c: NewCase)
  : Promise<CaseRow> {
  await tx.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 11))",
    [company]);
  const [row] = await tx.query<CaseRow>(
    `INSERT INTO pro_cases (company_id, id, seq, ref, paper_kind,
       request_type, holder_name, request, needed_by, state, raised_by,
       raised_at)
     SELECT $1, $2, n, 'PRO-' || lpad(n::text, 4, '0'), $3, $4, $5, $6,
       $7, 'requested', $8, $9
     FROM (SELECT coalesce(max(seq), 0) + 1 AS n FROM pro_cases
       WHERE company_id = $1) x
     RETURNING ${CASE_COLS}`,
    [company, c.id, c.paperKind, c.requestType, c.holderName, c.request,
      c.neededBy, c.raisedBy, c.raisedAt]);
  return row!;
}

export async function listCases(tx: Db, company: string)
  : Promise<CaseRow[]> {
  return tx.query<CaseRow>(
    `SELECT ${CASE_COLS} FROM pro_cases WHERE company_id = $1
     ORDER BY seq DESC`, [company]);
}

export async function getCase(tx: Db, company: string, id: string,
  lock = false): Promise<CaseRow | undefined> {
  const [row] = await tx.query<CaseRow>(
    `SELECT ${CASE_COLS} FROM pro_cases WHERE company_id = $1 AND id = $2
     ${lock ? "FOR UPDATE" : ""}`, [company, id]);
  return row;
}

export async function setState(tx: Db, company: string, id: string,
  state: string): Promise<void> {
  await tx.query("UPDATE pro_cases SET state = $3 WHERE company_id = $1 " +
    "AND id = $2", [company, id, state]);
}

export async function setPayment(tx: Db, company: string, id: string,
  p: { total: bigint; paidOn: string; method: string; by: string })
  : Promise<void> {
  await tx.query(
    `UPDATE pro_cases SET paid_total = $3, paid_on = $4, paid_method = $5,
       paid_by = $6 WHERE company_id = $1 AND id = $2`,
    [company, id, String(p.total), p.paidOn, p.method, p.by]);
}

export async function closeCase(tx: Db, company: string, id: string,
  by: string, at: string): Promise<void> {
  await tx.query(
    `UPDATE pro_cases SET state = 'closed', closed_at = $3, closed_by = $4
     WHERE company_id = $1 AND id = $2`, [company, id, at, by]);
}

export async function insertLink(tx: Db, company: string, l: {
  id: string; caseId: string; scope: string; tokenHash: string;
  by: string; at: string; expiresAt: string }): Promise<LinkRow> {
  const [row] = await tx.query<LinkRow>(
    `INSERT INTO pro_share_links (company_id, id, case_id, scope,
       token_hash, created_by, created_at, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING ${LINK_COLS}`,
    [company, l.id, l.caseId, l.scope, l.tokenHash, l.by, l.at,
      l.expiresAt]);
  return row!;
}

export async function linksOf(tx: Db, company: string, caseId: string)
  : Promise<LinkRow[]> {
  return tx.query<LinkRow>(
    `SELECT ${LINK_COLS} FROM pro_share_links
     WHERE company_id = $1 AND case_id = $2 ORDER BY created_at, id`,
    [company, caseId]);
}

export async function getLink(tx: Db, company: string, id: string,
  lock = false): Promise<LinkRow | undefined> {
  const [row] = await tx.query<LinkRow>(
    `SELECT ${LINK_COLS} FROM pro_share_links
     WHERE company_id = $1 AND id = $2 ${lock ? "FOR UPDATE" : ""}`,
    [company, id]);
  return row;
}

export async function revokeLink(tx: Db, company: string, id: string,
  by: string, at: string): Promise<void> {
  await tx.query(
    `UPDATE pro_share_links SET revoked_at = $3, revoked_by = $4
     WHERE company_id = $1 AND id = $2 AND revoked_at IS NULL`,
    [company, id, at, by]);
}

/** Counts an open; true when it was the link's first. */
export async function markOpened(tx: Db, company: string, id: string,
  at: string): Promise<boolean> {
  const [row] = await tx.query<{ opened: number }>(
    `UPDATE pro_share_links SET opened = opened + 1, last_opened_at = $3
     WHERE company_id = $1 AND id = $2 RETURNING opened`,
    [company, id, at]);
  return row?.opened === 1;
}

/** The company and link ids for a token hash, before the company is
 * known (definer function, migration 2140). */
export async function lookupLink(tx: Db, hash: string)
  : Promise<{ company_id: string; link_id: string } | undefined> {
  const [row] = await tx.query<{ company_id: string; link_id: string }>(
    "SELECT company_id, link_id FROM pro_link_lookup($1)", [hash]);
  return row;
}

export async function submissionsOf(tx: Db, company: string,
  caseId: string): Promise<SubmissionRow[]> {
  return tx.query<SubmissionRow>(
    `SELECT ${SUB_COLS} FROM pro_submissions
     WHERE company_id = $1 AND case_id = $2 ORDER BY submitted_at, id`,
    [company, caseId]);
}

export async function insertSubmission(tx: Db, company: string, s: {
  id: string; caseId: string; linkId: string; kind: string; total: bigint;
  days: number | null; reference: string | null; note: string;
  flags: ProFlag[]; at: string }): Promise<void> {
  await tx.query(
    `INSERT INTO pro_submissions (company_id, id, case_id, link_id, kind,
       total, days, reference, note, flags, submitted_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9,
       ARRAY(SELECT jsonb_array_elements_text($10::jsonb)), $11)`,
    [company, s.id, s.caseId, s.linkId, s.kind, String(s.total), s.days,
      s.reference, s.note, JSON.stringify(s.flags), s.at]);
}

/** True when this company already has an invoice with this number. */
export async function invoiceNumberTaken(tx: Db, company: string,
  key: string): Promise<boolean> {
  const rows = await tx.query(
    `SELECT 1 FROM pro_submissions WHERE company_id = $1
       AND kind = 'invoice' AND lower(reference) = $2 LIMIT 1`,
    [company, key]);
  return rows.length > 0;
}
