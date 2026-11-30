import type { Db } from "../../src/db/db";
import { entityOf, ledgerRowId } from "./seed-rows-ledger";

const AT = "2026-03-01T08:00:00.000Z";

const rowId = (companyId: string, slot: string) =>
  `${slot}${companyId.slice(2)}`;

/**
 * One row in each table of migrations 2115, 2116, 2117, 2122, 2123,
 * 2130 and 2131. Needs the seeded employee, entity, bill and claim.
 */
export async function seedTask33Rows(admin: Db, c: string, user: string,
  emp: string): Promise<void> {
  const e = entityOf(c);
  const kase = rowId(c, "81");
  await admin.query(
    `INSERT INTO warning_settings (company_id, version, rules, ladder,
       ladder_days, standard_minutes, discover_days, impose_days,
       templates, updated_by, updated_at)
     VALUES ($1, 1, '{}', '[]', 90, 480, 30, 30, '{}', $2, $3)`,
    [c, user, AT]);
  await admin.query(
    `INSERT INTO warning_counters (company_id, last_number)
     VALUES ($1, 1)`, [c]);
  await admin.query(
    `INSERT INTO warning_cases (id, company_id, reference, employee_id,
       rule_id, rung, ladder_ended, evidence, threshold, window_days,
       status, booked_on, booked_by, letter_en, letter_ar, created_at)
     VALUES ($1, $2, 'WC-0001', $3, 'late', 'caution', false, '[]', 3,
       30, 'booked', '2026-03-01', $4, 'x', 'x', $5)`,
    [kase, c, emp, user, AT]);
  await admin.query(
    `INSERT INTO warning_case_events (id, company_id, case_id, seq, kind,
       on_date, by_user, at)
     VALUES ($1, $2, $3, 1, 'booked', '2026-03-01', $4, $5)`,
    [rowId(c, "82"), c, kase, user, AT]);
  await admin.query(
    `INSERT INTO warning_sanction_limits (company_id, version,
       entered_by, entered_at) VALUES ($1, 1, $2, $3)`, [c, user, AT]);
  await admin.query(
    `INSERT INTO warning_sanctions (id, company_id, case_id, kind,
       check_status, entered_by, entered_at)
     VALUES ($1, $2, $3, 'dismissal', 'not-applicable', $4, $5)`,
    [rowId(c, "83"), c, kase, user, AT]);
  await admin.query(
    `INSERT INTO day_justifications (id, company_id, employee_id, day,
       fact_kind, reason, status, submitted_by, submitted_by_role,
       submitted_at)
     VALUES ($1, $2, $3, '2026-03-01', 'late', 'Traffic', 'submitted',
       $4, 'hr', $5)`, [rowId(c, "84"), c, emp, user, AT]);
  await admin.query(
    `INSERT INTO expense_group_accounts (company_id, entity_id,
       group_code, account_code, set_by, set_at)
     VALUES ($1, $2, 'travel', '6410', $3, $4)`, [c, e, user, AT]);
  await admin.query(
    `INSERT INTO expense_claim_repayments (company_id, claim_id,
       entity_id, file_id, gross, repaid_on, repaid_by, repaid_at)
     VALUES ($1, $2, $3, 'FILE-1', 100, '2026-03-01', $4, $5)`,
    [c, rowId(c, "c1"), e, user, AT]);
  await admin.query(
    `INSERT INTO supplier_threshold_settings (company_id, entity_id,
       updated_by, updated_at) VALUES ($1, $2, $3, $4)`,
    [c, e, user, AT]);
  await admin.query(
    `INSERT INTO bill_field_reviews (id, company_id, entity_id, bill_id,
       field_key, outcome, reviewed_by, reviewed_at)
     VALUES ($1, $2, $3, $4, 'total', 'confirmed', $5, $6)`,
    [rowId(c, "85"), c, e, ledgerRowId(c, "f2"), user, AT]);
  await admin.query(
    `INSERT INTO einvoicing_readiness (company_id, entity_id,
       updated_by, updated_at) VALUES ($1, $2, $3, $4)`,
    [c, e, user, AT]);
}
