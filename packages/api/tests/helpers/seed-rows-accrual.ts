import type { Db } from "../../src/db/db";
import { entityOf, ledgerRowId } from "./seed-rows-ledger";

const AT = "2026-03-01T08:00:00.000Z";
const HEX_A = "a".repeat(64);

/**
 * One row in every month-end table (migration 1850) for company `c`:
 * an accrual method, a prepared month end, a settlement release, a
 * schedule and one posting of it. Amounts are sealed or absent.
 */
export async function seedAccrualRows(admin: Db, c: string,
  user: string): Promise<void> {
  const e = entityOf(c);
  const run = ledgerRowId(c, "d1");
  const schedule = ledgerRowId(c, "d2");
  await admin.query(
    `INSERT INTO accrual_methods (company_id, entity_id, version, method,
       set_by, set_at)
     VALUES ($1, $2, 1, 'statutory-entitlement', $3, $4)`,
    [c, e, user, AT]);
  await admin.query(
    `INSERT INTO month_end_runs (id, company_id, entity_id, period_year,
       period_month, method, gratuity_opening, gratuity_closing,
       leave_opening, leave_closing, plan_hash, detail_enc, prepared_by,
       prepared_at)
     VALUES ($1, $2, $3, 2026, 2, 'statutory-entitlement', 0, 0, 0, 0, $4,
       'v1.k.sealed', $5, $6)`, [run, c, e, HEX_A, user, AT]);
  await admin.query(
    `INSERT INTO provision_releases (id, company_id, entity_id, source_id,
       run_id, detail_enc, created_at)
     VALUES ($1, $2, $3, 'seed-run', $4, 'v1.k.sealed', $5)`,
    [ledgerRowId(c, "d3"), c, e, run, AT]);
  await admin.query(
    `INSERT INTO expense_schedules (id, company_id, entity_id, kind, klass,
       amount, start_period, months, description, prepared_by,
       prepared_at)
     VALUES ($1, $2, $3, 'prepaid', 'software', 1200, '2026-02', 12,
       'Seed licence', $4, $5)`, [schedule, c, e, user, AT]);
  await admin.query(
    `INSERT INTO schedule_postings (company_id, entity_id, schedule_id,
       period_year, period_month, amount, run_id)
     VALUES ($1, $2, $3, 2026, 2, 100, $4)`, [c, e, schedule, run]);
}
