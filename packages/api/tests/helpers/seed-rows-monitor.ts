import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

const rowId = (companyId: string, slot: string) =>
  `${slot}${companyId.slice(2)}`;

/** One row in each error monitoring table (migration 2093). */
export async function seedMonitorRows(admin: Db, c: string,
  user: string): Promise<void> {
  const report = rowId(c, "5a");
  await admin.query(
    `INSERT INTO monitor_error_reports (id, company_id, fingerprint,
       message, route, release, tenant_tag, user_hash, seat, at, count,
       received_at)
     VALUES ($1, $2, '0123456789abcdef', 'Cannot load', '/pay', 'demo',
       'seed', 'fedcba9876543210', 'hr', $3, 1, $3)`, [report, c, AT]);
  await admin.query(
    `INSERT INTO monitor_alert_rule_sets (company_id, version, rules,
       signed_by, signed_at) VALUES ($1, 1, '[]', $2, $3)`, [c, user, AT]);
  await admin.query(
    `INSERT INTO monitor_alerts (id, company_id, report_id, rule_id,
       rule_version, fingerprint, reason, notify_kind, notify_id, total,
       at) VALUES ($1, $2, $3, 'new-error', 1, '0123456789abcdef', 'new',
       'seat', 'it', 1, $4)`, [rowId(c, "5b"), c, report, AT]);
}
