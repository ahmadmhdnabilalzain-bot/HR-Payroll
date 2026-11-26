import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

/** A uuid made from a 2-hex-digit slot and the company id. */
const rowId = (c: string, slot: string) => `${slot}${c.slice(2)}`;

/**
 * One row in every Plan 14 tenant table for company `c` (admin handle,
 * past RLS). `user` is a seeded user. Each task adds its tables.
 */
export async function seedMeetingRows(admin: Db, c: string, user: string)
  : Promise<void> {
  await admin.query(
    `INSERT INTO meeting_settings (company_id, version, body, updated_by,
       updated_at) VALUES ($1, 1, '{}', $2, $3)`, [c, user, AT]);
  void rowId;
}
