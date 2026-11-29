import { withTenant } from "../../src/db/tenant";
import type { AppDeps } from "../../src/deps";
import { periodBounds } from "../../src/leave/days";
import { dubaiDate } from "../../src/time/dubai";
import { freeze, loadSheet, rebuild } from "../../src/time/timesheets";

/**
 * An approved attendance record (a timesheet) for every person in
 * service in the month who has none. The pay run reads time from
 * attendance records and names a person without one as a missing input
 * (LEDGER 24bo), so a test that makes a run seeds them first. Existing
 * sheets are left alone, so calling it twice is harmless.
 */
export async function seedAttendance(deps: AppDeps, companyId: string,
  period: { year: number; month: number }, approvedBy: string)
  : Promise<void> {
  const { first, last } = periodBounds(period);
  const today = dubaiDate(deps.now());
  await withTenant(deps.db, { companyId, userId: null }, async (tx) => {
    const people = await tx.query<{ id: string }>(
      `SELECT e.id FROM employees e WHERE e.company_id = $1
       AND e.joining_date <= $3 AND (e.last_working_date IS NULL
       OR e.last_working_date >= $2) AND NOT EXISTS (SELECT 1 FROM
       timesheets t WHERE t.company_id = e.company_id AND t.employee_id
       = e.id AND t.year = $4 AND t.month = $5) ORDER BY e.id`,
      [companyId, first, last, period.year, period.month]);
    for (const p of people) {
      const id = deps.newId();
      await tx.query(`INSERT INTO timesheets (id, company_id, employee_id,
        year, month, status, created_at) VALUES ($1, $2, $3, $4, $5,
        'draft', $6)`, [id, companyId, p.id, period.year, period.month,
        deps.now().toISOString()]);
      const built = await rebuild(tx, companyId,
        await loadSheet(tx, companyId, id), today, null);
      await tx.query(`UPDATE timesheets SET status = 'approved',
        days_json = $3, source_hash = $4, approved_at = $5,
        approved_by = $6 WHERE company_id = $1 AND id = $2`,
      [companyId, id, JSON.stringify(freeze(built.days)), built.hash,
        deps.now().toISOString(), approvedBy]);
    }
  });
}
