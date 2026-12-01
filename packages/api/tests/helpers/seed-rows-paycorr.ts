import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

/** A uuid made from a 2-hex-digit slot and the company id. */
const rowId = (c: string, slot: string) => `${slot}${c.slice(2)}`;

const CHAIN = JSON.stringify([{ who: "hr", mfaStepUp: false },
  { who: "owner", mfaStepUp: true }]);

/**
 * One row per pay correction table (migration 2101) on the seed pay
 * run (slot b1), taken through its life: a line, two signatures, then
 * signed off. Also the per-group chain version (2102) and the leaver
 * setting (2104). `emp` is the seed employee (slot f1); the correction
 * and its line use slots f9 and fa.
 */
export async function seedPayCorrectionRows(admin: Db, c: string,
  user: string, emp: string): Promise<void> {
  const id = rowId(c, "f9");
  await admin.query(
    `INSERT INTO pay_corrections (id, company_id, pay_run_id, status,
       reason_enc, chain, line_count, changes_salary_file, prepared_by,
       prepared_at) VALUES ($1, $2, $3, 'draft', 'x', $4::jsonb, 1, false,
       $5, $6)`, [id, c, rowId(c, "b1"), CHAIN, user, AT]);
  await admin.query(
    `INSERT INTO pay_correction_lines (id, company_id, correction_id,
       position, employee_id, kind, direction, on_file, body_enc)
     VALUES ($1, $2, $3, 1, $4, 'other', 'owed-to-person', true, 'x')`,
    [rowId(c, "fa"), c, id, emp]);
  await admin.query(
    `INSERT INTO pay_correction_signoffs (company_id, correction_id, step,
       signed_by, signed_at) VALUES ($1, $2, 1, $3, $5), ($1, $2, 2, $4, $5)`,
    [c, id, user, emp, AT]);
  await admin.query(
    `UPDATE pay_corrections SET status = 'signed-off', decided_by = $3,
       decided_at = $4, effects_enc = 'x'
     WHERE company_id = $1 AND id = $2`, [c, id, emp, AT]);
  await admin.query(
    `INSERT INTO pay_group_chain_versions (company_id, pay_group, version,
       steps, set_by, set_at) VALUES ($1, 'seed-group', 1, $2::jsonb, $3,
       $4)`, [c, CHAIN, user, AT]);
  await admin.query(
    `INSERT INTO pay_leaver_settings (company_id, version,
       settlement_in_file, set_by, set_at) VALUES ($1, 1, false, $2, $3)`,
    [c, user, AT]);
}
