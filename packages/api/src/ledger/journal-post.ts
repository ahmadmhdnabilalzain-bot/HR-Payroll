import {
  checkBalanced,
  type SealHeader,
  type SealLine,
} from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import { CodedError } from "../coded-error";
import { isoTimestamp, type Db } from "../db/db";
import type {
  JournalIn,
  JournalLineIn,
  JournalWriter,
  PostedJournal,
} from "./journal-types";
import { detailDigest, GENESIS_HASH, journalHash } from "./seal";

const arrayLiteral = (xs: readonly string[]) => `{${xs.join(",")}}`;

/**
 * Takes the entity's head lock. Every posting and every period change
 * takes it first, so a close cannot slip between a post's period check
 * and its commit.
 */
export async function lockHead(tx: Db, companyId: string, entityId: string)
  : Promise<{ seq: bigint; hash: string }> {
  await tx.query(
    `INSERT INTO ledger_heads (company_id, entity_id, seq, hash)
     VALUES ($1, $2, 0, $3) ON CONFLICT (company_id, entity_id) DO NOTHING`,
    [companyId, entityId, GENESIS_HASH]);
  const [head] = await tx.query<{ seq: bigint; hash: string }>(
    `SELECT seq, hash FROM ledger_heads
     WHERE company_id = $1 AND entity_id = $2 FOR UPDATE`,
    [companyId, entityId]);
  return head!;
}

/**
 * Takes the entity's head, then its series, in that order always (so two
 * posts on one entity serialise on the head and never deadlock), and
 * returns the next chain position and journal number.
 */
async function nextPosition(tx: Db, w: JournalWriter, entityId: string,
  series: string): Promise<{ seq: bigint; prev: string; number: bigint }> {
  const head = await lockHead(tx, w.companyId, entityId);
  await tx.query(
    `INSERT INTO journal_series (company_id, entity_id, series)
     VALUES ($1, $2, $3)
     ON CONFLICT (company_id, entity_id, series) DO NOTHING`,
    [w.companyId, entityId, series]);
  const [counter] = await tx.query<{ last_number: bigint }>(
    `UPDATE journal_series SET last_number = last_number + 1
     WHERE company_id = $1 AND entity_id = $2 AND series = $3
     RETURNING last_number`, [w.companyId, entityId, series]);
  return { seq: head.seq + 1n, prev: head.hash,
    number: counter!.last_number };
}

/** The class of each account the lines use (active, in this entity). */
async function accountClasses(tx: Db, w: JournalWriter, entityId: string,
  lines: readonly JournalLineIn[]): Promise<Map<string, string>> {
  const codes = [...new Set(lines.map((l) => l.accountCode))];
  const rows = await tx.query<{ code: string; class: string }>(
    `SELECT code, class FROM ledger_accounts
     WHERE company_id = $1 AND entity_id = $2 AND active
       AND code = ANY($3::text[])`,
    [w.companyId, entityId, arrayLiteral(codes)]);
  const out = new Map(rows.map((r) => [r.code, r.class]));
  for (const c of codes) {
    if (!out.has(c)) {
      throw new CodedError("ACCOUNT_NOT_OPEN",
        "Account does not exist or is not active in this entity",
        { accountCode: c });
    }
  }
  return out;
}

function sealedLines(j: JournalIn, classes: Map<string, string>)
  : SealLine[] {
  return j.lines.map((l, i) => ({ lineNo: i + 1,
    accountCode: l.accountCode, debit: l.debit, credit: l.credit,
    accountClass: classes.get(l.accountCode)!,
    sourceType: l.sourceType ?? j.sourceType,
    sourceId: l.sourceId ?? j.sourceId, departmentId: l.departmentId ?? null,
    employeeRef: l.employeeRef ?? null, projectId: l.projectId ?? null,
    businessLine: l.businessLine ?? null, taxCode: l.taxCode ?? null,
    vatAmount: l.vatAmount ?? null, taxDecidedBy: l.taxDecidedBy ?? null }));
}

const INSERT_LINE = `INSERT INTO journal_lines (company_id, journal_id,
    entity_id, line_no, account_code, debit, credit, account_class,
    source_type, source_id, department_id, employee_ref, project_id,
    business_line, tax_code, vat_amount, tax_decided_by)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
    $15, $16, $17)`;

const INSERT_JOURNAL = `INSERT INTO journals (id, company_id, entity_id,
    series, number, entry_date, posting_date, period_year, period_month,
    original_period, origin, source_type, source_id, rule_id, rule_version,
    reverses_id, memo, file_ids, created_by, prepared_by, signed_off_by,
    line_count, total_debit, tx_id, detail_digest, chain_seq, prev_hash,
    hash, created_at)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14,
    $15, $16, $17, $18::uuid[], $19, $20, $21, $22, $23, 0, $24, $25, $26,
    $27, $28)`;

/**
 * Writes one journal, its lines, its sealed detail and the new chain
 * head in the caller's transaction. This is the only writer: it does
 * not decide who may post or where the date falls (the entry points
 * do), it only refuses what is wrong in itself. A journal that does not
 * balance never reaches the database; the database refuses it anyway.
 */
export async function insertJournal(tx: Db, w: JournalWriter, j: JournalIn)
  : Promise<PostedJournal> {
  const total = checkBalanced(j.lines);
  const classes = await accountClasses(tx, w, j.entityId, j.lines);
  const pos = await nextPosition(tx, w, j.entityId, j.series);
  const id = w.newId();
  let bodyEnc: string | null = null;
  if (j.detail !== undefined && j.detail !== null) {
    if (w.key === undefined) {
      throw new CodedError("DETAIL_KEY", "Sealed detail needs the company key");
    }
    bodyEnc = w.key.encrypt(`${w.companyId}:journal_detail:body:${id}`,
      j.detail);
  }
  const lines = sealedLines(j, classes);
  const header: SealHeader = { journalId: id, companyId: w.companyId,
    entityId: j.entityId, series: j.series, number: pos.number,
    entryDate: j.entryDate, postingDate: j.postingDate,
    originalPeriod: j.originalPeriod, currency: "AED", origin: j.origin,
    sourceType: j.sourceType, sourceId: j.sourceId,
    ruleId: j.ruleId ?? null, ruleVersion: j.ruleVersion ?? null,
    reversesId: j.reversesId ?? null, memo: j.memo ?? null,
    fileIds: j.fileIds ?? [], createdBy: w.userId,
    preparedBy: j.preparedBy ?? null, signedOffBy: j.signedOffBy ?? null,
    createdAt: isoTimestamp(w.at), lineCount: lines.length,
    totalDebit: total,
    detailDigest: bodyEnc === null ? null : detailDigest(bodyEnc),
    chainSeq: pos.seq };
  const hash = journalHash(pos.prev, header, lines);
  const [year, month] = [Number(j.postingDate.slice(0, 4)),
    Number(j.postingDate.slice(5, 7))];
  await tx.query(INSERT_JOURNAL, [id, w.companyId, j.entityId, j.series,
    pos.number, j.entryDate, j.postingDate, year, month, j.originalPeriod,
    j.origin, j.sourceType, j.sourceId, header.ruleId, header.ruleVersion,
    header.reversesId, header.memo, arrayLiteral(header.fileIds),
    w.userId, header.preparedBy, header.signedOffBy, lines.length, total,
    header.detailDigest, pos.seq, pos.prev, hash, header.createdAt]);
  for (const l of lines) {
    await tx.query(INSERT_LINE, [w.companyId, id, j.entityId, l.lineNo,
      l.accountCode, l.debit, l.credit, l.accountClass, l.sourceType,
      l.sourceId, l.departmentId, l.employeeRef, l.projectId,
      l.businessLine, l.taxCode, l.vatAmount, l.taxDecidedBy]);
  }
  if (bodyEnc !== null) {
    await tx.query(
      `INSERT INTO journal_detail (company_id, journal_id, body_enc, digest)
       VALUES ($1, $2, $3, $4)`,
      [w.companyId, id, bodyEnc, header.detailDigest]);
  }
  await tx.query(
    `UPDATE ledger_heads SET seq = $3, hash = $4
     WHERE company_id = $1 AND entity_id = $2`,
    [w.companyId, j.entityId, pos.seq, hash]);
  await appendAudit(tx, { companyId: w.companyId, at: w.at,
    actorUserId: w.userId, action: "ledger.journal-posted",
    entityType: "journal", entityId: id,
    data: { ledgerSeries: j.series, journalNumber: Number(pos.number),
      lineCount: lines.length, journalOrigin: j.origin } });
  return { id, series: j.series, number: pos.number, chainSeq: pos.seq,
    hash, prevHash: pos.prev, totalDebit: total, lineCount: lines.length,
    postingDate: j.postingDate };
}
