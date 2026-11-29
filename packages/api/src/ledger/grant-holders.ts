import type { GrantHolders } from "../approvals/subjects";
import type { Db } from "../db/db";
import { grantHoldersFor } from "./grants";

/** The entity a finance subject belongs to, or null when unknown. */
export async function subjectEntity(tx: Db, companyId: string,
  type: string, id: string): Promise<string | null> {
  const table = type === "journal" ? "journal_drafts"
    : type === "period-close" ? "period_close_requests"
      : type === "bill" ? "bills"
        : type === "payment-batch" ? "payment_batches"
          : type === "supplier-change" ? "supplier_change_requests"
            : null;
  if (table === null) return null;
  const [r] = await tx.query<{ entity_id: string }>(
    `SELECT entity_id FROM ${table} WHERE company_id = $1 AND id = $2`,
    [companyId, id]);
  return r?.entity_id ?? null;
}

/**
 * The spine's grant resolver for finance subjects: a grant is held on
 * an entity, and the entity is read from the subject. An unknown
 * subject has no holders (the step is refused, never widened).
 */
export function financeGrantHolders(now: () => string): GrantHolders {
  return async (tx, companyId, grant, subject) => {
    if (subject === undefined) return [];
    const entity = await subjectEntity(tx, companyId, subject.type,
      subject.id);
    if (entity === null) return [];
    return grantHoldersFor(entity, now)(tx, companyId, grant);
  };
}
