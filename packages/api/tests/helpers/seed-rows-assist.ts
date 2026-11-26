import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

/** A uuid made from a 2-hex-digit slot ("5x" and "6x": Plan 17). */
const rowId = (c: string, slot: string) => `${slot}${c.slice(2)}`;

/**
 * One row in every Plan 17 tenant table for company `c` (admin
 * handle, past RLS). `emp` is a seeded employee, `user` a seeded
 * user. Each task adds its tables.
 */
export async function seedAssistRows(admin: Db, c: string, _emp: string,
  user: string): Promise<void> {
  await admin.query(
    `INSERT INTO import_batches (id, company_id, kind, format, file_name,
       sha256, blob_key, row_count, columns, suggested, status, created_by,
       created_at) VALUES ($1, $2, 'employees', 'csv', 'x.csv', 'h', 'k', 1,
       '[]', '{}', 'uploaded', $3, $4)`, [rowId(c, "51"), c, user, AT]);
  await admin.query(
    `INSERT INTO import_rows (company_id, batch_id, row, entity_type,
       action) VALUES ($1, $2, 2, 'employee', 'skip')`,
    [c, rowId(c, "51")]);
  await admin.query(
    `INSERT INTO parallel_runs (id, company_id, import_id, year, month,
       measured, result_enc, created_by, created_at)
     VALUES ($1, $2, $3, 2026, 3, '{}', 'x', $4, $5)`,
    [rowId(c, "52"), c, rowId(c, "51"), user, AT]);
}
