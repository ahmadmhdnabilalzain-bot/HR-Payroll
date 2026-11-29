import { appendAudit } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import type { Stamp } from "./grants";
import type { Principal } from "./principal";

/**
 * A manual reversal of the journal a bill was booked into must reach
 * the bill (LEDGER 24bq): the bill stops being `booked`, so it cannot
 * enter a payment proposal, and a bill already in a live proposal
 * blocks the reversal until that proposal is declined.
 */
export async function assertBillReversible(tx: Db, companyId: string,
  journalId: string): Promise<void> {
  const held = await tx.query(
    `SELECT 1 FROM bill_postings bp
     JOIN payment_batch_items i ON i.company_id = bp.company_id
       AND i.bill_id = bp.bill_id AND i.live
     WHERE bp.company_id = $1 AND bp.journal_id = $2 LIMIT 1`,
    [companyId, journalId]);
  if (held.length > 0) {
    throw new CodedError("BILL_IN_PAYMENT_BATCH",
      "The bill is in a payment proposal; decline the proposal first");
  }
}

/** Moves the bill of a reversed journal to `reversed`, once. */
export async function markBillReversed(tx: Db, p: Principal, s: Stamp,
  journalId: string): Promise<void> {
  const rows = await tx.query<{ bill_id: string }>(
    `UPDATE bills SET status = 'reversed'
     WHERE company_id = $1 AND status = 'booked'
       AND id IN (SELECT bill_id FROM bill_postings
         WHERE company_id = $1 AND journal_id = $2)
     RETURNING id AS bill_id`, [p.companyId, journalId]);
  for (const r of rows) {
    await appendAudit(tx, { companyId: p.companyId, at: s.at,
      actorUserId: p.userId, action: "payables.bill-reversed",
      entityType: "bill", entityId: r.bill_id,
      data: { journalOrigin: "manual" } });
  }
}
