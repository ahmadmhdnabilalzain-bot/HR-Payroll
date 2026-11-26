import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

/** A uuid made from a 2-hex-digit slot and the company id. */
const rowId = (companyId: string, slot: string) =>
  `${slot}${companyId.slice(2)}`;

const LEVELS = JSON.stringify([{ value: 1, label: "Low" },
  { value: 2, label: "High" }]);

async function seedSettings(admin: Db, c: string, user: string) {
  await admin.query(
    `INSERT INTO talent_settings (company_id, version, body, updated_by,
       updated_at) VALUES ($1, 1, '{}', $2, $3)`, [c, user, AT]);
  await admin.query(
    `INSERT INTO rating_scales (id, company_id, name, levels, status,
       created_by, created_at) VALUES ($1, $2, 'Seed', $3, 'active', $4,
       $5)`, [rowId(c, "10"), c, LEVELS, user, AT]);
}

/** One row per Plan 10 tenant table (tenancy suite). */
export async function seedTalentRows(admin: Db, c: string, user: string,
  _emp: string): Promise<void> {
  await seedSettings(admin, c, user);
}
