import { appendAudit } from "../audit/audit";
import { canonicalJson, sha256Hex } from "../audit/canonical";
import type { Db } from "../db/db";
import type { Stamp } from "./grants";
import type { Principal } from "./principal";

/** The export target of a client's own GL until Setup names another. */
export const DEFAULT_GL_TARGET = "client-gl";

interface Row {
  journal_id: string;
  line_no: number;
  account_code: string;
  account_class: string;
  debit: bigint;
  credit: bigint;
  department_id: string | null;
  series: string;
  number: bigint;
  source_type: string;
  source_id: string;
  posting_date: string;
  rule_id: string | null;
  rule_version: number | null;
  ext_code: string | null;
}

/**
 * Builds one immutable GL batch from journals already posted, in the
 * caller's transaction (spec 3.14). Sub-ledger entities only: the
 * client's GL holds the cash, so a journal that touches a clearing
 * account (the cash side) is not exported as a cash posting. Each line
 * carries the client's export code, or an empty one that is counted:
 * a batch with unmapped lines cannot be released. The narrative names
 * the series and rule, never a person; pay lines are already
 * aggregates. Returns the batch id, or null when nothing exports.
 */
export async function buildGlBatch(tx: Db, p: Principal, s: Stamp,
  journalIds: readonly string[], target: string = DEFAULT_GL_TARGET)
  : Promise<string | null> {
  const [mode] = await tx.query<{ mode: string }>(
    `SELECT mode FROM ledger_entities WHERE company_id = $1 AND id = $2`,
    [p.companyId, p.entityId]);
  if (mode?.mode !== "sub-ledger") return null;
  const rows = await tx.query<Row>(
    `SELECT l.journal_id, l.line_no, l.account_code, l.account_class,
       l.debit, l.credit, l.department_id, j.series, j.number,
       j.source_type, j.source_id, j.posting_date, j.rule_id,
       j.rule_version,
       (SELECT m.ext_code FROM ledger_ext_map m
         WHERE m.company_id = l.company_id AND m.entity_id = l.entity_id
           AND m.account_code = l.account_code AND m.target = $3
         ORDER BY m.version DESC LIMIT 1) AS ext_code
     FROM journal_lines l JOIN journals j ON j.company_id = l.company_id
       AND j.id = l.journal_id
     WHERE l.company_id = $1 AND l.journal_id = ANY($2::uuid[])
       AND NOT EXISTS (SELECT 1 FROM journal_lines c
         WHERE c.company_id = l.company_id AND c.journal_id = l.journal_id
           AND c.account_class = 'clearing')
       AND NOT EXISTS (SELECT 1 FROM gl_batch_journals b
         WHERE b.company_id = l.company_id AND b.journal_id = l.journal_id)
     ORDER BY j.chain_seq, l.line_no`,
    [p.companyId, `{${journalIds.join(",")}}`, target]);
  if (rows.length < 2) return null;
  const id = s.newId();
  const total = rows.reduce((n, r) => n + r.debit, 0n);
  const unmapped = rows.filter((r) => (r.ext_code ?? "") === "").length;
  const period = rows[rows.length - 1]!.posting_date.slice(0, 7);
  const lines = rows.map((r, i) => ({ no: i + 1, journalId: r.journal_id,
    journalLine: r.line_no, account: r.account_code,
    ext: r.ext_code ?? "", debit: r.debit, credit: r.credit,
    department: r.department_id,
    narrative: `${r.series}-${r.number} ${r.rule_id ?? "manual"}` +
      (r.rule_version === null ? "" : ` v${r.rule_version}`),
    sourceRef: `${r.source_type}:${r.source_id}` }));
  const hash = sha256Hex(canonicalJson({ entity: p.entityId, target,
    period, lines }));
  await tx.query(
    `INSERT INTO gl_batches (id, company_id, entity_id, target, period,
       line_count, total_debit, unmapped_count, hash, created_by,
       created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [id, p.companyId, p.entityId, target, period, rows.length, total,
      unmapped, hash, p.userId, s.at]);
  const perJournal = new Map<string, number>();
  for (const r of rows) {
    perJournal.set(r.journal_id, (perJournal.get(r.journal_id) ?? 0) + 1);
  }
  for (const [journalId, n] of perJournal) {
    await tx.query(
      `INSERT INTO gl_batch_journals (company_id, batch_id, journal_id,
         line_count) VALUES ($1, $2, $3, $4)`,
      [p.companyId, id, journalId, n]);
  }
  for (const l of lines) {
    const r = rows[l.no - 1]!;
    await tx.query(
      `INSERT INTO gl_batch_lines (company_id, batch_id, line_no,
         journal_id, journal_line_no, account_code, account_class,
         ext_code, debit, credit, department_id, narrative, source_ref)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [p.companyId, id, l.no, l.journalId, l.journalLine, l.account,
        r.account_class, l.ext, l.debit, l.credit, l.department,
        l.narrative, l.sourceRef]);
  }
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "ledger.gl-batch-built",
    entityType: "gl-batch", entityId: id,
    data: { lineCount: rows.length, ledgerPeriod: period } });
  return id;
}
