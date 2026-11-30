import { EngineError } from "@payroll/engine";
import type { Db } from "../db/db";
import { place, reverseSystemJournal } from "./entry";
import { buildGlBatch } from "./gl-batch";
import type { Stamp } from "./grants";
import type { Principal } from "./principal";

/**
 * The posting of an `expense-claim-void` event (LEDGER 24bn): it has no
 * rule and no lines. It reverses the journal of the revision it follows
 * and is itself recorded against that reversal, so the event is posted
 * exactly once and the close checklist counts nothing unposted. When the
 * claim's own entry has not posted (an exception is open on it), the
 * void waits: it is raised as `CLAIM_NOT_POSTED` and posts on the run
 * after the claim's entry does.
 */
export interface VoidEvent {
  id: string;
  entry_date: string;
  revision: number;
}

export interface VoidRefusal {
  code: string;
  detail: string;
}

export const VOID_RULE = "expense-claim-void";

export async function postClaimVoid(tx: Db, p: Principal, s: Stamp,
  e: VoidEvent, prior: { journalId: string } | null)
  : Promise<VoidRefusal | null> {
  if (prior === null) {
    return { code: "CLAIM_NOT_POSTED", detail: "post the claim first" };
  }
  try {
    const [j] = await tx.query<{ posting_date: string }>(
      `SELECT posting_date FROM journals WHERE company_id = $1
         AND id = $2`, [p.companyId, prior.journalId]);
    await place(tx, p, s, "reversal", j!.posting_date, prior.journalId);
  } catch (x) {
    if (x instanceof EngineError) {
      return { code: x.code, detail: e.entry_date.slice(0, 7) };
    }
    throw x;
  }
  const rev = await reverseSystemJournal(tx, p, s, prior.journalId,
    `Expense claim voided ${e.entry_date.slice(0, 7)}`);
  await tx.query(
    `INSERT INTO posting_journals (company_id, event_id, journal_id,
       rule_id, rule_version, posted_by, posted_at)
     VALUES ($1, $2, $3, $4, 1, $5, $6)`,
    [p.companyId, e.id, rev.id, VOID_RULE, p.userId, s.at]);
  await buildGlBatch(tx, p, s, [rev.id]);
  await tx.query(
    `UPDATE posting_exceptions SET status = 'resolved', resolved_at = $3
     WHERE company_id = $1 AND event_id = $2 AND status = 'open'`,
    [p.companyId, e.id, s.at]);
  return null;
}
