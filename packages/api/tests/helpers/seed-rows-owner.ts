import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";
const H = "0".repeat(64);

/** A uuid made from a 2-hex-digit slot ("1x" for Plan 11). */
const rowId = (c: string, slot: string) => `${slot}${c.slice(2)}`;

/**
 * One row in every Plan 11 tenant table for company `c` (admin handle,
 * past RLS). `emp` is a seeded employee, `run` the seeded pay run.
 */
export async function seedOwnerRows(admin: Db, c: string, emp: string,
  run: string): Promise<void> {
  await admin.query(
    `INSERT INTO contract_salaries (id, company_id, employee_id, basic_enc,
       total_enc, effective_from, source, created_by, created_at)
     VALUES ($1, $2, $3, 'x', 'x', '2026-01-01', 'other', $3, $4)`,
    [rowId(c, "11"), c, emp, AT]);
  await admin.query(
    `INSERT INTO gate_acknowledgements (company_id, run_id, fingerprint,
       acknowledged_by, acknowledged_at, note_enc)
     VALUES ($1, $2, $3, $4, $5, 'x')`, [c, run, H, emp, AT]);
  await admin.query(
    `INSERT INTO filings (company_id, kind, year, month, done_on,
       recorded_by, recorded_at)
     VALUES ($1, 'wps-salary', 2026, 1, '2026-02-01', $2, $3)`,
    [c, emp, AT]);
  const kid = c.replace(/-/g, "").slice(0, 16);
  await admin.query(
    `INSERT INTO verification_keys (company_id, kid, status, public_key,
       seed_enc, created_at) VALUES ($1, $2, 'active', 'x', 'x', $3)`,
    [c, kid, AT]);
  await admin.query(
    `INSERT INTO payslip_seals (company_id, payslip_id, kid, issued_at,
       body_hash, token, status) VALUES ($1, $2, $3, $4, $5, 'x',
       'current')`, [c, rowId(c, "b2"), kid, AT, H]);
  await admin.query(
    `INSERT INTO pay_run_corrections (id, company_id, original_run_id,
       correction_run_id, category, reason_enc, employee_ids,
       base_payslip_ids, status, created_by, created_at)
     VALUES ($1, $2, $3, $3, 'other', 'x', '{}', '{}', 'cancelled', $4,
       $5)`, [rowId(c, "12"), c, run, emp, AT]);
  const def = rowId(c, "13");
  await admin.query(
    `INSERT INTO report_definitions (id, company_id, name, spec, status,
       created_by, created_at, updated_at) VALUES ($1, $2, 'r', '{}',
       'active', $3, $4, $4)`, [def, c, emp, AT]);
  await admin.query(
    `INSERT INTO report_schedules (id, company_id, definition_id, cadence,
       format, active, next_run_on, created_by, created_at)
     VALUES ($1, $2, $3, '{}', 'csv', false, '2026-04-01', $4, $5)`,
    [rowId(c, "14"), c, def, emp, AT]);
  await admin.query(
    `INSERT INTO report_exports (id, company_id, definition_id, run_on,
       format, row_count, created_by, created_at)
     VALUES ($1, $2, $3, '2026-03-01', 'csv', 0, $4, $5)`,
    [rowId(c, "15"), c, def, emp, AT]);
  const file = rowId(c, "d1");
  const ev = rowId(c, "16");
  await admin.query(
    `INSERT INTO evidence_items (id, company_id, category, label, file_id,
       added_by, added_at) VALUES ($1, $2, 'other', 'e', $3, $4, $5)`,
    [ev, c, file, emp, AT]);
  await admin.query(
    `INSERT INTO readiness_confirmations (company_id, item_id,
       evidence_ids, confirmed_by, confirmed_at)
     VALUES ($1, 'trade-licence-on-file', '{}', $2, $3)`, [c, emp, AT]);
  await admin.query(
    `INSERT INTO inspection_packs (id, company_id, from_date, to_date,
       parts, employee_count, file_id, size, sha256, kid, evidence_id,
       created_by, created_at) VALUES ($1, $2, '2026-01-01', '2026-01-31',
       '{audit}', 0, $3, 1, $4, 'x', $5, $6, $7)`,
    [rowId(c, "17"), c, file, H, ev, emp, AT]);
}
