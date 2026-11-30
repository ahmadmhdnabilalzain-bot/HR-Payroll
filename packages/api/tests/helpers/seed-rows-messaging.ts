import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

const rowId = (companyId: string, slot: string) =>
  `${slot}${companyId.slice(2)}`;

/** One row in each messaging and removal table (migration 2096). */
export async function seedMessagingRows(admin: Db, c: string, emp: string,
  user: string): Promise<void> {
  await admin.query(
    `INSERT INTO messaging_settings (company_id, version, channel, notices,
       unreachable, set_by, set_at) VALUES ($1, 1, 'demo', '{}', '[]', $2,
       $3)`, [c, user, AT]);
  await admin.query(
    `INSERT INTO messaging_opt_events (id, company_id, employee_id,
       opted_in, phone_hash, reachable, by_user, at)
     VALUES ($1, $2, $3, true, $4, true, $5, $6)`,
    [rowId(c, "6a"), c, emp, "a".repeat(64), user, AT]);
  await admin.query(
    `INSERT INTO messaging_send_log (id, company_id, seq, idem_key,
       reference, employee_id, kind, channel, simulated, state, reason,
       sent_by, at) VALUES ($1, $2, 1, $3, 'MSG-0001', $4, 'test-notice',
       'demo', true, 'delivered', '', $5, $6)`,
    [rowId(c, "6b"), c, rowId(c, "6c"), emp, user, AT]);
  await admin.query(
    `INSERT INTO privacy_removal_requests (id, company_id, employee_id,
       reason, raised_by, raised_at)
     VALUES ($1, $2, $3, 'other', $4, $5)`,
    [rowId(c, "6d"), c, emp, user, AT]);
  await admin.query(
    `INSERT INTO privacy_removal_decisions (request_id, company_id,
       verdict, report, decided_by, decided_at)
     VALUES ($1, $2, 'decline', NULL, $3, $4)`,
    [rowId(c, "6d"), c, user, AT]);
}
