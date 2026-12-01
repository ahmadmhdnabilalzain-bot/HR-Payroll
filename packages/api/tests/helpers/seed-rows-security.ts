import type { Db } from "../../src/db/db";

/** A uuid made from a 2-hex-digit slot and the company id. */
const rowId = (companyId: string, slot: string) =>
  `${slot}${companyId.slice(2)}`;

const AT = "2026-03-01T08:00:00.000Z";
const AT_MS = Date.parse(AT);
const DAY_MS = 24 * 60 * 60 * 1000;

/** One row per B1 security table for one company (fictional data). */
export async function seedSecurityRows(admin: Db, c: string): Promise<void> {
  await admin.query(
    `INSERT INTO security_ip_allow_list (company_id, enabled, entries,
       version, updated_by, updated_at)
     VALUES ($1, false, $2::jsonb, 1, 'Seed HR', $3)`,
    [c, JSON.stringify([{ cidr: "10.20.0.0/24", label: "Head office" }]),
      AT]);
  await admin.query(
    `INSERT INTO security_sign_in_code_settings (company_id, enabled)
     VALUES ($1, false)`, [c]);
  await admin.query(
    `INSERT INTO security_sign_in_challenges (id, company_id, user_id,
       body, issued_at)
     VALUES ($1, $2, $3, $4::jsonb, $5)`,
    [`sc-${c}`, c, rowId(c, "e1"),
      JSON.stringify({ id: "sc", digest: "0".repeat(64), attempts: 0,
        issuedAt: AT_MS, expiresAt: AT_MS + 300000, usedAt: null }),
      AT_MS]);
  await admin.query(
    `INSERT INTO security_sign_in_phones (company_id, user_id, phone_enc,
       updated_by, updated_at)
     VALUES ($1, $2, 'sealed-seed-value', 'Seed HR', $3)`,
    [c, rowId(c, "e1"), AT]);
  await admin.query(
    `INSERT INTO security_support_seats (company_id, id, scopes, from_ms,
       to_ms, granted_by, reason, revoked_at)
     VALUES ($1, $2, ARRAY['reports-read']::text[], $3, $4, 'Seed HR',
       'Seed support window', NULL)`,
    [c, `sup-${c}`, AT_MS, AT_MS + 7 * DAY_MS]);
  await admin.query(
    `INSERT INTO security_support_access_log (company_id, at, seat_id,
       scope, route, outcome, reason)
     VALUES ($1, $2, $3, 'reports-read', 'reports', 'opened', 'OPENED')`,
    [c, AT_MS, `sup-${c}`]);
}
