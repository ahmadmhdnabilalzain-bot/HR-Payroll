import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

/** A uuid made from a 2-hex-digit slot and the company id. */
const rowId = (c: string, slot: string) => `${slot}${c.slice(2)}`;

const CHAIN = JSON.stringify([{ who: "hr", mfaStepUp: false },
  { who: "owner", mfaStepUp: true }]);

/**
 * One row per Other payments table (migration 2100) for a company: a
 * chain version and one payment taken through its whole life (signed
 * by two people, paid, matched to a statement line), so the signature,
 * payment and statement tables each hold a row. `emp` is the seed
 * employee (slot f1); the payment's id uses slot f7.
 */
export async function seedOtherPaymentRows(admin: Db, c: string,
  user: string, emp: string): Promise<void> {
  const id = rowId(c, "f7");
  await admin.query(
    `INSERT INTO other_payment_chain_versions (company_id, version, steps,
       set_by, set_at) VALUES ($1, 1, $2::jsonb, $3, $4)`,
    [c, CHAIN, user, AT]);
  await admin.query(
    `INSERT INTO other_payments (id, company_id, type, employee_id,
       body_enc, reason, chain, chain_version, prepared_by, created_at)
     VALUES ($1, $2, 'bonus', $3, 'x', 'Seed bonus', $4::jsonb, 1, $5, $6)`,
    [id, c, emp, CHAIN, user, AT]);
  await admin.query(
    `INSERT INTO other_payment_signoffs (company_id, other_payment_id,
       step, signed_by, signed_at) VALUES ($1, $2, 1, $3, $5),
       ($1, $2, 2, $4, $5)`, [c, id, user, emp, AT]);
  await admin.query(
    `UPDATE other_payments SET status = 'signed-off', signed_off_by = $3,
       signed_off_at = $4 WHERE company_id = $1 AND id = $2`,
    [c, id, emp, AT]);
  await admin.query(
    `INSERT INTO other_payment_payments (company_id, other_payment_id,
       reference, paid_by, paid_at) VALUES ($1, $2, 'BANK-SEED01', $3, $4)`,
    [c, id, user, AT]);
  await admin.query(
    "UPDATE other_payments SET status = 'paid' WHERE company_id = $1 " +
    "AND id = $2", [c, id]);
  await admin.query(
    `INSERT INTO other_payment_statement_matches (company_id,
       other_payment_id, statement_reference, statement_date, matched_by,
       matched_at) VALUES ($1, $2, 'STMT-SEED01', '2026-03-01', $3, $4)`,
    [c, id, user, AT]);
}
