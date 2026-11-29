import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

/** A uuid made from a 2-hex-digit slot and the company id. */
const rowId = (companyId: string, slot: string) =>
  `${slot}${companyId.slice(2)}`;

/**
 * One row in the payment channel table (migration 2070), on the run
 * and file the pay seed made (slots b1, b3).
 */
export async function seedPaymentRows(admin: Db, c: string,
  user: string): Promise<void> {
  await admin.query(
    `INSERT INTO payment_submissions (company_id, pay_run_id, file_id,
       channel, simulated, setting, reference, state, file_hash,
       line_count, total, submitted_by, submitted_at)
     VALUES ($1, $2, $3, 'sandbox', true, '{"id":"sandbox","name":""}',
       'SBX-SEED0001', 'accepted', $4, 0, 0, $5, $6)`,
    [c, rowId(c, "b1"), rowId(c, "b3"), "a".repeat(64), user, AT]);
}
