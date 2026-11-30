import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

/** A uuid made from a 2-hex-digit slot and the company id. */
const rowId = (companyId: string, slot: string) =>
  `${slot}${companyId.slice(2)}`;

/**
 * One row in each pay-file lifecycle table (migration 2103), on the
 * run and file the pay seed made (slots b1, b3).
 */
export async function seedFileLifeRows(admin: Db, c: string,
  user: string): Promise<void> {
  await admin.query(
    `INSERT INTO file_life_steps (company_id, pay_run_id, step, file_id,
       done_by, done_at) VALUES ($1, $2, 'issued', $3, $4, $5)`,
    [c, rowId(c, "b1"), rowId(c, "b3"), user, AT]);
  await admin.query(
    `INSERT INTO file_issue_refusals (id, company_id, pay_run_id,
       first_file_id, attempted_by, attempted_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [rowId(c, "e7"), c, rowId(c, "b1"), rowId(c, "b3"), user, AT]);
}
