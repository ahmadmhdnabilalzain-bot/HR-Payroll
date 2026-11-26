import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

/** A uuid made from a 2-hex-digit slot and the company id. */
const rowId = (c: string, slot: string) => `${slot}${c.slice(2)}`;

/**
 * One row in every Plan 12 tenant table for company `c` (admin
 * handle, past RLS). Each task adds its tables here.
 */
export async function seedTaxRows(admin: Db, c: string, user: string)
  : Promise<void> {
  await admin.query(
    `INSERT INTO tax_profiles (company_id, version, body, updated_by,
       updated_at) VALUES ($1, 1, '{}', $2, $3)`, [c, user, AT]);
  await admin.query(
    `INSERT INTO tax_categories (id, company_id, code, name, treatment,
       direction, status, created_by, created_at)
     VALUES ($1, $2, 'std-sales', 'Sales', 'standard', 'sale', 'active',
       $3, $4)`, [rowId(c, "d1"), c, user, AT]);
  await admin.query(
    `INSERT INTO vat_documents (id, company_id, direction, kind,
       document_number, issue_date, tax_date, counterparty_name,
       category_id, treatment, emirate, net, vat, source, status,
       findings, created_by, created_at, updated_at)
     VALUES ($1, $2, 'sale', 'tax-invoice', 'S-1', '2026-02-01',
       '2026-02-01', 'Buyer', $3, 'standard', 'DU', 0, 0, 'manual',
       'active', '[]', $4, $5, $5)`,
    [rowId(c, "d2"), c, rowId(c, "d1"), user, AT]);
  await admin.query(
    `INSERT INTO employee_expense_vat (company_id, document_id, case_code,
       attestations, expense_date, outcome, result, assessed_by,
       assessed_at) VALUES ($1, $2, 'parking', '{}', '2026-02-01',
       'not-assessed', '{}', $3, $4)`, [c, rowId(c, "d2"), user, AT]);
  await admin.query(
    `INSERT INTO vat_returns (id, company_id, period_start, period_end,
       due_date, status, version, inputs, result, document_ids,
       snapshot_hash, trn, legal_name, created_at, updated_at)
     VALUES ($1, $2, '2025-10-01', '2025-12-31', '2026-01-28', 'draft', 1,
       '{}', '{}', '[]', $3, '100000000000003', 'Seed LLC', $4, $4)`,
    [rowId(c, "d3"), c, "0".repeat(64), AT]);
  await admin.query(
    `INSERT INTO ct_worksheets (id, company_id, period_start, period_end,
       status, version, created_by, created_at, updated_at)
     VALUES ($1, $2, '2026-01-01', '2026-12-31', 'draft', 0, $3, $4, $4)`,
    [rowId(c, "d4"), c, user, AT]);
  await admin.query(
    `INSERT INTO einvoicing_readiness (company_id, version, body,
       updated_by, updated_at) VALUES ($1, 1, '{}', $2, $3)`,
    [c, user, AT]);
  await seedEinvoiceRows(admin, c, user);
}

async function seedEinvoiceRows(admin: Db, c: string, user: string)
  : Promise<void> {
  await admin.query(
    `INSERT INTO einvoices (id, company_id, direction, type, number,
       issue_date, transaction_date, supplier, buyer, lines, net, vat,
       gross, category_id, status, revision, provider_errors, created_by,
       created_at, updated_at)
     VALUES ($1, $2, 'outbound', 'invoice', 'E-1', '2026-02-01',
       '2026-02-01', '{}', '{}', '[]', 0, 0, 0, $3, 'draft', 1, '[]', $4,
       $5, $5)`, [rowId(c, "d5"), c, rowId(c, "d1"), user, AT]);
  await admin.query(
    `INSERT INTO einvoice_sends (company_id, idempotency_key, einvoice_id,
       request_key, result, created_at) VALUES ($1, 'k', $2, 'r', '{}', $3)`,
    [c, rowId(c, "d5"), AT]);
  await admin.query(
    `INSERT INTO einvoice_cursor (company_id, cursor, updated_at)
     VALUES ($1, null, $2)`, [c, AT]);
}
