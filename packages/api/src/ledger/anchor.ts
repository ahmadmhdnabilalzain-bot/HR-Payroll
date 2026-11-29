import { dubaiDate } from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import type { Stamp } from "./grants";
import { lockHead } from "./journal-post";
import { assertAuditReader, type Principal } from "./principal";

export interface AnchorResult {
  anchored: boolean;
  date: string;
  chainSeq: number;
  headHash: string;
}

/**
 * Writes the entity's ledger head into the audit chain, once per Dubai
 * calendar day (spec 3.3, 3.12). Idempotent: a second call the same day
 * changes nothing and returns the day's anchor. The audit event carries
 * the head's position and hash; `ledger_anchors` holds the pair, and
 * the integrity check reads both back, so a head rewound after the
 * anchor is found. Needs the audit-read grant (or an owner).
 */
export async function anchorHead(tx: Db, p: Principal, s: Stamp)
  : Promise<AnchorResult> {
  assertAuditReader(p);
  const date = dubaiDate(s.at);
  const head = await lockHead(tx, p.companyId, p.entityId);
  const [have] = await tx.query<{ chain_seq: bigint; head_hash: string }>(
    `SELECT chain_seq, head_hash FROM ledger_anchors
     WHERE company_id = $1 AND entity_id = $2 AND anchor_date = $3`,
    [p.companyId, p.entityId, date]);
  if (have !== undefined) {
    return { anchored: false, date, chainSeq: Number(have.chain_seq),
      headHash: have.head_hash };
  }
  const event = await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "ledger.head-anchored",
    entityType: "ledger-entity", entityId: p.entityId,
    data: { ledgerHeadSeq: Number(head.seq), ledgerHeadHash: head.hash,
      ledgerAnchorDate: date } });
  await tx.query(
    `INSERT INTO ledger_anchors (company_id, entity_id, anchor_date,
       chain_seq, head_hash, audit_seq, audit_hash, created_by, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [p.companyId, p.entityId, date, head.seq, head.hash, event.seq,
      event.hash, p.userId, s.at]);
  return { anchored: true, date, chainSeq: Number(head.seq),
    headHash: head.hash };
}
