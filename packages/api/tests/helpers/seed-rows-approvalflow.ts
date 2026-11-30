import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

/** One row in each richer-approval table for company `c` (admin handle).
 * The delegation needs a second user, so it covers the seeded user. */
export async function seedApprovalFlowRows(admin: Db, c: string,
  user: string): Promise<void> {
  await admin.query(
    `INSERT INTO approval_flow_policy_versions (company_id, version,
       richer_chains, set_by, set_at) VALUES ($1, 1, false, $2, $3)`,
    [c, user, AT]);
  await admin.query(
    `INSERT INTO approval_flow_rule_sets (company_id, subject_type,
       version, rule_set, set_by, set_at)
     VALUES ($1, 'seed', 1, '{}', $2, $3)`, [c, user, AT]);
  const other = `${"0".repeat(8)}-0000-4000-8000-${c.slice(-12)}`;
  await admin.query(
    `INSERT INTO users (id, email, display_name, password_hash,
       created_at) VALUES ($1, $2, 'Cover', 'x', $3)`,
    [other, `cover-${c.slice(-12)}@example.com`, AT]);
  await admin.query(
    `INSERT INTO approval_delegations (id, company_id, from_user_id,
       to_user_id, starts_on, ends_on, created_by, created_at)
     VALUES ($1, $2, $3, $4, '2026-03-01', '2026-03-10', $3, $5)`,
    [other.replace(/^0{8}/, "0000000a"), c, user, other, AT]);
}
