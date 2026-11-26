import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

/** A uuid made from a 2-hex-digit slot and the company id. */
const rowId = (c: string, slot: string) => `${slot}${c.slice(2)}`;

/**
 * One row in every Plan 12 tenant table for company `c` (admin
 * handle, past RLS). Each task adds its tables here.
 */
export async function seedTaxRows(admin: Db, c: string, user: string)
  : Promise<void> {
  await admin.query(
    `INSERT INTO tax_profiles (company_id, version, body, updated_by,
       updated_at) VALUES ($1, 1, '{}', $2, $3)`, [c, user, AT]);
  await admin.query(
    `INSERT INTO tax_categories (id, company_id, code, name, treatment,
       direction, status, created_by, created_at)
     VALUES ($1, $2, 'std-sales', 'Sales', 'standard', 'sale', 'active',
       $3, $4)`, [rowId(c, "d1"), c, user, AT]);
}
