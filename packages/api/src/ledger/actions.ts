import { CodedError } from "../coded-error";
import type { Db } from "../db/db";

export type FinanceAction = "prepare" | "request" | "sign-off" | "decline"
  | "post" | "close" | "revoke";

export interface ActionIn {
  companyId: string;
  entityId: string;
  subjectType: string;
  subjectId: string;
  action: FinanceAction;
  userId: string;
  contentHash?: string | null;
  /** On a post row: the journal it booked (1806 ties people to it). */
  journalId?: string | null;
  at: string;
  newId: () => string;
}

interface Prior {
  action: string;
  user_id: string;
  bound_hash: string | null;
}

/** Everything done so far on one subject, oldest first. */
export async function actionsOn(tx: Db, companyId: string,
  subjectType: string, subjectId: string): Promise<Prior[]> {
  return tx.query<Prior>(
    `SELECT action, user_id, bound_hash FROM finance_actions
     WHERE company_id = $1 AND subject_type = $2 AND subject_id = $3
     ORDER BY at, id`, [companyId, subjectType, subjectId]);
}

/**
 * The segregation-of-duties rule the log's trigger also enforces: the
 * maker is not the checker. Checked here first so the refusal names the
 * rule ("you prepared this, so you cannot sign it off"); the trigger is
 * the backstop for anything that skips this function.
 */
function refuse(a: ActionIn, prior: readonly Prior[]): void {
  const made = prior.some((p) => (p.action === "prepare"
    || p.action === "request") && p.user_id === a.userId);
  const signed = prior.some((p) => p.action === "sign-off"
    && p.user_id === a.userId);
  if (a.action === "sign-off" && made) {
    throw new CodedError("SOD_REFUSED",
      "You prepared this, so you cannot sign it off");
  }
  if ((a.action === "prepare" || a.action === "request") && signed) {
    throw new CodedError("SOD_REFUSED",
      "You signed this off, so you cannot prepare it");
  }
  if (a.action === "sign-off" && !prior.some((p) =>
    (p.action === "prepare" || p.action === "request")
    && p.bound_hash === (a.contentHash ?? null))) {
    throw new CodedError("NOTHING_TO_SIGN_OFF",
      "Nothing prepared matches what is being signed off");
  }
}

/** Appends one row to the segregation-of-duties log. */
export async function logAction(tx: Db, a: ActionIn): Promise<void> {
  refuse(a, await actionsOn(tx, a.companyId, a.subjectType, a.subjectId));
  await tx.query(
    `INSERT INTO finance_actions (id, company_id, entity_id, subject_type,
       subject_id, action, user_id, bound_hash, at, journal_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [a.newId(), a.companyId, a.entityId, a.subjectType, a.subjectId,
      a.action, a.userId, a.contentHash ?? null, a.at,
      a.journalId ?? null]);
}
