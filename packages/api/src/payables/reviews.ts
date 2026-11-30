import type { FieldReviewSet } from "@payroll/contract";
import type { z } from "zod";
import { appendAudit } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import type { Stamp } from "../ledger/grants";
import { assertGrant, type Principal } from "../ledger/principal";
import { loadBill } from "./bills";

export type FieldReviewIn = z.infer<typeof FieldReviewSet>;

export interface ReviewMark {
  fieldKey: string;
  outcome: "confirmed" | "needs-fix";
  note: string | null;
  reviewedBy: string;
  reviewedAt: string;
}

export interface ReviewList {
  billId: string;
  items: ReviewMark[];
  unconfirmed: string[];
}

/** Marks may be added while the bill can still change its content. */
const OPEN = new Set(["draft", "submitted"]);

/**
 * A person's mark on one field of a bill: confirmed, or needs a fix.
 * Append-only; the latest mark of a field is the one in force. It does
 * not change the bill and does not stand in for the sign-off on the
 * spine. Needs the `prepare` grant on the bill's entity.
 */
export async function reviewField(tx: Db, p: Principal, s: Stamp,
  billId: string, i: FieldReviewIn): Promise<void> {
  assertGrant(p, "prepare");
  const bill = await loadBill(tx, p.companyId, billId);
  if (bill.entity_id !== p.entityId) {
    throw new CodedError("ENTITY_MISMATCH", "Wrong entity for this caller");
  }
  if (!OPEN.has(bill.status)) {
    throw new CodedError("FIELD_REVIEW_BILL_FINAL",
      "This bill is decided; its fields are no longer reviewed");
  }
  const id = s.newId();
  await tx.query(
    `INSERT INTO bill_field_reviews (id, company_id, entity_id, bill_id,
       field_key, outcome, note, reviewed_by, reviewed_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [id, p.companyId, p.entityId, billId, i.fieldKey, i.outcome,
      i.note ?? null, p.userId, s.at]);
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "payables.field-reviewed",
    entityType: "bill", entityId: billId,
    data: { reviewField: i.fieldKey, reviewOutcome: i.outcome } });
}

interface MarkRow {
  field_key: string;
  outcome: "confirmed" | "needs-fix";
  note: string | null;
  reviewed_by: string;
  reviewed_at: string;
}

/**
 * The latest mark of each field, and the fields still open: a field a
 * reader was not sure of that no one has confirmed, or one whose latest
 * mark says it needs a fix. A reading with no mark is not guessed at.
 */
export async function listReviews(tx: Db, companyId: string,
  billId: string, readId: string | null): Promise<ReviewList> {
  const rows = await tx.query<MarkRow>(
    `SELECT DISTINCT ON (field_key) field_key, outcome, note, reviewed_by,
       reviewed_at FROM bill_field_reviews
     WHERE company_id = $1 AND bill_id = $2
     ORDER BY field_key, reviewed_at DESC, id DESC`,
    [companyId, billId]);
  const items = rows.map((r): ReviewMark => ({ fieldKey: r.field_key,
    outcome: r.outcome, note: r.note, reviewedBy: r.reviewed_by,
    reviewedAt: r.reviewed_at }));
  const state = new Map(items.map((m) => [m.fieldKey, m.outcome]));
  const open = new Set<string>(items.filter((m) =>
    m.outcome === "needs-fix").map((m) => m.fieldKey));
  if (readId !== null) {
    const [rd] = await tx.query<{ fields: Record<string, { mark?: string;
      confidence?: number }> }>(
      `SELECT fields FROM document_reads WHERE company_id = $1
         AND id = $2`, [companyId, readId]);
    for (const [k, f] of Object.entries(rd?.fields ?? {})) {
      const doubtful = f.mark !== undefined ? f.mark !== "sure"
        : (f.confidence ?? 1) < 1;
      if (doubtful && state.get(k) !== "confirmed") open.add(k);
    }
  }
  return { billId, items, unconfirmed: [...open].sort() };
}
