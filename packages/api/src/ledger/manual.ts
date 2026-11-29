import { checkBalanced, ledgerFils } from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import { canonicalJson } from "../audit/canonical";
import { CodedError } from "../coded-error";
import type { CompanyKey } from "../crypto/keyring";
import type { Db } from "../db/db";
import { logAction } from "./actions";
import {
  contentHash,
  postManual,
  type EntryBody,
  type ManualContent,
} from "./entry";
import type { Stamp } from "./grants";
import { loadJournal } from "./journal-reverse";
import type { JournalLineIn, PostedJournal } from "./journal-types";
import { assertGrant, type Principal } from "./principal";

const SUBJECT = "manual-journal";

/** The stored form: amounts as decimal strings, keys in any order. */
export const contentToWire = (c: ManualContent): unknown =>
  JSON.parse(canonicalJson(c));

interface WireLine {
  accountCode: string;
  debit: string;
  credit: string;
  vatAmount?: string | null;
  [k: string]: unknown;
}

/** The content as it was prepared (the same canonical text, so hash). */
export function contentFromWire(w: unknown): ManualContent {
  const c = w as { kind: "entry" | "reversal"; journal?: Record<string,
    unknown> & { lines: WireLine[] } } & Record<string, unknown>;
  if (c.kind === "reversal") return c as unknown as ManualContent;
  const j = c.journal!;
  const lines = j.lines.map((l): JournalLineIn => ({ ...l,
    debit: ledgerFils(BigInt(l.debit)), credit: ledgerFils(BigInt(l.credit)),
    ...(l.vatAmount === undefined || l.vatAmount === null ? {}
      : { vatAmount: ledgerFils(BigInt(l.vatAmount)) }) }) as JournalLineIn);
  return { kind: "entry", journal: { ...j, lines } as unknown as EntryBody };
}

export interface DraftRow {
  id: string;
  entity_id: string;
  entry: unknown;
  entry_hash: string;
  total_debit: bigint;
  status: string;
  prepared_by: string;
  journal_id: string | null;
}

const COLS = `id, entity_id, entry, entry_hash, total_debit, status,
  prepared_by, journal_id`;

export async function loadDraft(tx: Db, companyId: string, id: string,
  lock = false): Promise<DraftRow> {
  const [r] = await tx.query<DraftRow>(
    `SELECT ${COLS} FROM journal_drafts WHERE company_id = $1 AND id = $2
     ${lock ? "FOR UPDATE" : ""}`, [companyId, id]);
  if (r === undefined) {
    throw new CodedError("DRAFT_NOT_FOUND", "No such journal draft");
  }
  return r;
}

async function totalOf(tx: Db, p: Principal, c: ManualContent)
  : Promise<bigint> {
  if (c.kind === "entry") return checkBalanced(c.journal.lines);
  const { header, lines } = await loadJournal(tx, p.companyId,
    c.journalId);
  if (header.entity_id !== p.entityId) {
    throw new CodedError("ENTITY_MISMATCH", "Wrong entity");
  }
  if (lines.some((l) => l.account_class === "pay-confidential") &&
    !p.grants.has("view-pay-cost")) {
    throw new CodedError("GRANT_REQUIRED",
      "Reversing a pay journal needs the view-pay-cost grant",
      { grant: "view-pay-cost" });
  }
  return header.total_debit;
}

/**
 * Step one of a manual journal: a holder of prepare stores the content
 * as a draft and logs the prepare, bound to the content's hash. The
 * approval (spine subject `journal`, grant approve, someone else)
 * signs off exactly this content; a holder of post, in a step-up
 * session, books it.
 */
export async function prepareDraft(tx: Db, p: Principal, s: Stamp,
  c: ManualContent): Promise<string> {
  assertGrant(p, "prepare");
  const entity = c.kind === "entry" ? c.journal.entityId : c.entityId;
  if (entity !== p.entityId) {
    throw new CodedError("ENTITY_MISMATCH", "Wrong entity for this principal");
  }
  const total = await totalOf(tx, p, c);
  const id = s.newId();
  const hash = contentHash(c);
  await tx.query(
    `INSERT INTO journal_drafts (id, company_id, entity_id, entry,
       entry_hash, total_debit, prepared_by, prepared_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, p.companyId, p.entityId, JSON.stringify(contentToWire(c)), hash,
      total, p.userId, s.at]);
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: id, action: "prepare",
    userId: p.userId, contentHash: hash, at: s.at, newId: s.newId });
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "ledger.journal-prepared",
    entityType: "journal-draft", entityId: id,
    data: { journalOrigin: "manual" } });
  return id;
}

/** The spine's decision on a draft: signed off, or declined. */
export async function decideDraft(tx: Db, p: Principal, s: Stamp,
  id: string, approved: boolean): Promise<void> {
  const d = await loadDraft(tx, p.companyId, id, true);
  if (d.status !== "prepared") {
    throw new CodedError("DRAFT_NOT_WAITING", "This draft is not waiting");
  }
  if (approved) {
    await logAction(tx, { companyId: p.companyId, entityId: d.entity_id,
      subjectType: SUBJECT, subjectId: id, action: "sign-off",
      userId: p.userId, contentHash: d.entry_hash, at: s.at,
      newId: s.newId });
  }
  await tx.query(
    `UPDATE journal_drafts SET status = $3, decided_by = $4, decided_at = $5
     WHERE company_id = $1 AND id = $2`,
    [p.companyId, id, approved ? "signed-off" : "declined", p.userId,
      s.at]);
}

/** Step three: books a signed-off draft (post grant, step-up session). */
export async function postDraft(tx: Db, p: Principal, s: Stamp, id: string,
  key?: CompanyKey): Promise<PostedJournal> {
  const d = await loadDraft(tx, p.companyId, id, true);
  if (d.status !== "signed-off") {
    throw new CodedError("DRAFT_NOT_SIGNED_OFF",
      "This draft is not signed off");
  }
  const posted = await postManual(tx, p, s, id,
    contentFromWire(d.entry), key);
  await tx.query(
    `UPDATE journal_drafts SET status = 'posted', journal_id = $3
     WHERE company_id = $1 AND id = $2`, [p.companyId, id, posted.id]);
  return posted;
}

/**
 * Does this stored draft carry pay: a reversal of a journal with a
 * pay-confidential line, or an entry with a line on a pay-confidential
 * account? Its approver then sees no total (the viewer's grant is not
 * known when the summary is stored, so the safe side wins).
 */
export async function touchesPay(tx: Db, companyId: string,
  d: Pick<DraftRow, "entry" | "entity_id">): Promise<boolean> {
  const c = d.entry as { kind?: string; journalId?: string;
    journal?: { lines?: { accountCode: string }[] } };
  if (c.kind === "reversal") {
    if (c.journalId === undefined) return false;
    const [r] = await tx.query(
      `SELECT 1 FROM journal_lines WHERE company_id = $1
         AND journal_id = $2 AND account_class = 'pay-confidential'
       LIMIT 1`, [companyId, c.journalId]);
    return r !== undefined;
  }
  const codes = (c.journal?.lines ?? []).map((l) => l.accountCode);
  if (codes.length === 0) return false;
  const [r] = await tx.query(
    `SELECT 1 FROM ledger_accounts WHERE company_id = $1
       AND entity_id = $2 AND code = ANY($3::text[])
       AND class = 'pay-confidential' LIMIT 1`,
    [companyId, d.entity_id, codes]);
  return r !== undefined;
}
