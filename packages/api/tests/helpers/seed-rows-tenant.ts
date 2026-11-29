import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";
const D1 = `sha256-${"1".repeat(64)}`;

/** A uuid made from a 2-hex-digit slot and the company id. */
const rowId = (companyId: string, slot: string) =>
  `${slot}${companyId.slice(2)}`;

/**
 * One row in each tenant-configuration table (migrations 2001 to 2008).
 * The profile is a sandbox so the sandbox record is allowed (2009); the
 * seeded companies are fictional.
 */
export async function seedTenantConfigRows(admin: Db, c: string,
  user: string): Promise<void> {
  await admin.query(
    `INSERT INTO tenant_profile (company_id, kind, sector, sub_profile,
       base_version, sector_version, created_at, updated_at)
     VALUES ($1, 'sandbox', 'sme', 'hospitality', '1', '1', $2, $2)`,
    [c, AT]);
  const v = rowId(c, "c1");
  await admin.query(
    `INSERT INTO tenant_config_versions (id, company_id, version,
       parent_id, digest, pack, applied_by, created_at)
     VALUES ($1, $2, 1, NULL, $3, '{}', $4, $5)`, [v, c, D1, user, AT]);
  await admin.query(
    `INSERT INTO tenant_config_current (company_id, version_id,
       updated_at) VALUES ($1, $2, $3)`, [c, v, AT]);
  await admin.query(
    `INSERT INTO tenant_module_settings (company_id, module_id,
       schema_version, settings, updated_at)
     VALUES ($1, 'recon', 1, '{"enabled": true}', $2)`, [c, AT]);
  await admin.query(
    `INSERT INTO tenant_pack_reviews (id, company_id, diff_digest, author,
       reviewer, decision, decided_at)
     VALUES ($1, $2, $3, $4, $5, 'approved', $6)`,
    [rowId(c, "c2"), c, D1, user, rowId(c, "c3"), AT]);
  await admin.query(
    `INSERT INTO tenant_onboarding_steps (company_id, step, state,
       updated_at) VALUES ($1, 'identity', 'doing', $2)`, [c, AT]);
  await admin.query(
    `INSERT INTO tenant_role_grants (company_id, role_id, label, grants,
       updated_at) VALUES ($1, 'gm', 'General manager', '{pay.read}', $2)`,
    [c, AT]);
  await admin.query(
    `INSERT INTO tenant_sandboxes (company_id, source_digest, seed_profile,
       seed_rng, expires_at, created_at)
     VALUES ($1, $2, 'hospitality-35', 2026, $3, $3)`, [c, D1, AT]);
}
