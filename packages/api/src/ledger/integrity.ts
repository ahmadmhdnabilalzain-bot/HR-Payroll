import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import {
  detailDigest,
  GENESIS_HASH,
  headerOf,
  journalHash,
  JOURNAL_COLUMNS,
  LINE_COLUMNS,
  sealLineOf,
  type JournalRow,
  type LineRow,
} from "./seal";

export interface LedgerIntegrity {
  ok: boolean;
  checked: number;
  /** The chain position of the first journal that does not verify. */
  firstBadSeq: number | null;
}

const BATCH = 200;

interface Stored extends JournalRow {
  body_digest: string | null;
}

/** The sealed text's digest as stored now, beside the header's digest. */
async function batch(tx: Db, companyId: string, entityId: string,
  after: bigint): Promise<Stored[]> {
  return tx.query<Stored>(
    `SELECT ${JOURNAL_COLUMNS.replaceAll("\n", " ")},
       (SELECT d.digest FROM journal_detail d
         WHERE d.company_id = journals.company_id
           AND d.journal_id = journals.id) AS body_digest
     FROM journals WHERE company_id = $1 AND entity_id = $2
       AND chain_seq > $3 ORDER BY chain_seq LIMIT ${BATCH}`,
    [companyId, entityId, after]);
}

async function linesOf(tx: Db, companyId: string, ids: string[])
  : Promise<Map<string, LineRow[]>> {
  const rows = await tx.query<LineRow & { journal_id: string }>(
    `SELECT journal_id, ${LINE_COLUMNS} FROM journal_lines
     WHERE company_id = $1 AND journal_id = ANY($2::uuid[])
     ORDER BY journal_id, line_no`, [companyId, `{${ids.join(",")}}`]);
  const out = new Map<string, LineRow[]>();
  for (const r of rows) {
    out.set(r.journal_id, [...(out.get(r.journal_id) ?? []), r]);
  }
  return out;
}

/**
 * Recomputes one entity's chain from the rows as stored: positions run
 * 1, 2, 3 with no gap, every previous hash is the one before, every
 * hash matches its journal and lines, every sealed detail still has the
 * digest the header carries, the line count and total match, and the
 * head is the last journal. Returns the first bad position.
 */
export async function verifyEntityChain(tx: Db, companyId: string,
  entityId: string): Promise<LedgerIntegrity> {
  let prev = GENESIS_HASH;
  let seq = 0n;
  let checked = 0;
  for (;;) {
    const rows = await batch(tx, companyId, entityId, seq);
    if (rows.length === 0) break;
    const lines = await linesOf(tx, companyId, rows.map((r) => r.id));
    for (const r of rows) {
      const own = lines.get(r.id) ?? [];
      const bad = r.chain_seq !== seq + 1n || r.prev_hash !== prev ||
        own.length !== r.line_count ||
        (r.detail_digest ?? null) !== (r.body_digest ?? null) ||
        r.hash !== journalHash(prev, headerOf(r), own.map(sealLineOf));
      if (r.detail_digest !== null && r.body_digest !== null) {
        const [d] = await tx.query<{ body_enc: string }>(
          `SELECT body_enc FROM journal_detail
           WHERE company_id = $1 AND journal_id = $2`, [companyId, r.id]);
        if (d === undefined || detailDigest(d.body_enc) !== r.body_digest) {
          return { ok: false, checked, firstBadSeq: Number(r.chain_seq) };
        }
      }
      if (bad) {
        return { ok: false, checked, firstBadSeq: Number(r.chain_seq) };
      }
      prev = r.hash;
      seq = r.chain_seq;
      checked += 1;
    }
  }
  const gaps = await tx.query(
    `SELECT 1 FROM journal_series s WHERE s.company_id = $1
       AND s.entity_id = $2 AND (s.last_number <>
         (SELECT count(*) FROM journals j WHERE j.company_id = s.company_id
            AND j.entity_id = s.entity_id AND j.series = s.series)
       OR s.last_number <> COALESCE((SELECT max(j.number) FROM journals j
         WHERE j.company_id = s.company_id AND j.entity_id = s.entity_id
           AND j.series = s.series), 0))`, [companyId, entityId]);
  if (gaps.length > 0) {
    return { ok: false, checked, firstBadSeq: checked + 1 };
  }
  const [head] = await tx.query<{ seq: bigint; hash: string }>(
    `SELECT seq, hash FROM ledger_heads
     WHERE company_id = $1 AND entity_id = $2`, [companyId, entityId]);
  const headSeq = head === undefined ? 0n : head.seq;
  if (headSeq !== seq || (head !== undefined && head.hash !== prev)) {
    return { ok: false, checked, firstBadSeq: checked + 1 };
  }
  return { ok: true, checked, firstBadSeq: null };
}

/** The same, for every entity of the company; the first failure wins. */
export async function verifyLedger(tx: Db, companyId: string)
  : Promise<LedgerIntegrity> {
  const entities = await tx.query<{ id: string }>(
    `SELECT id FROM ledger_entities WHERE company_id = $1 ORDER BY code`,
    [companyId]);
  let checked = 0;
  for (const e of entities) {
    const r = await verifyEntityChain(tx, companyId, e.id);
    checked += r.checked;
    if (!r.ok) return { ...r, checked };
  }
  return { ok: true, checked, firstBadSeq: null };
}

/** Writes the verification result to the audit chain (counts only). */
export async function recordIntegrityCheck(tx: Db, companyId: string,
  userId: string, at: string, r: LedgerIntegrity): Promise<void> {
  await appendAudit(tx, { companyId, at, actorUserId: userId,
    action: "ledger.integrity-checked", entityType: "ledger",
    entityId: null, data: { checkedCount: r.checked,
      integrityOk: r.ok } });
}
