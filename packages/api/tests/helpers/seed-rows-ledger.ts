import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

/** A uuid made from a 2-hex-digit slot and the company id. */
export const ledgerRowId = (c: string, slot: string) =>
  `${slot}${c.slice(2)}`;

/** The seeded entity of a company. */
export const entityOf = (c: string) => ledgerRowId(c, "e5");

/**
 * One row in every finance A0 tenant table for company `c` (admin
 * handle, past RLS): an entity, a tax code, two accounts (one with a
 * default tax code), an export code and a dimension value.
 */
export async function seedLedgerRows(admin: Db, c: string,
  user: string): Promise<void> {
  const e = entityOf(c);
  await admin.query(
    `INSERT INTO ledger_entities (id, company_id, code, name, mode,
       fiscal_year_start_month, created_by, created_at)
     VALUES ($1, $2, 'MAIN', 'Main entity', 'sub-ledger', 1, $3, $4)`,
    [e, c, user, AT]);
  await admin.query(
    `INSERT INTO tax_codes (company_id, code, name, name_ar, direction,
       treatment, created_by, created_at, updated_at)
     VALUES ($1, 'UND', 'Not decided', 'لم يُحدد', 'both', 'undetermined',
       $2, $3, $3)`, [c, user, AT]);
  await admin.query(
    `INSERT INTO ledger_accounts (company_id, entity_id, code, name,
       name_ar, type, normal_side, class, modes, ct_tag, default_tax_code,
       created_by, created_at, updated_at)
     VALUES ($1, $2, '6410', 'Government and PRO fees', 'رسوم', 'expense',
       'debit', 'normal', '{sub-ledger,books}', 'deductible', 'UND', $3,
       $4, $4)`, [c, e, user, AT]);
  await admin.query(
    `INSERT INTO ledger_accounts (company_id, entity_id, code, name,
       name_ar, type, normal_side, contra, class, modes, presentation,
       wrong_side, created_by, created_at, updated_at)
     VALUES ($1, $2, '1090', 'Payments released, not yet cleared', 'دفعات',
       'asset', 'credit', true, 'clearing', '{sub-ledger,books}',
       '{"sub-ledger":{"kind":"own-line"}}', 'block-close', $3, $4, $4)`,
    [c, e, user, AT]);
  await admin.query(
    `INSERT INTO ledger_ext_map (company_id, entity_id, account_code,
       target, version, ext_code, set_by, set_at)
     VALUES ($1, $2, '6410', 'client-gl', 1, '', $3, $4)`,
    [c, e, user, AT]);
  await admin.query(
    `INSERT INTO ledger_dimension_values (id, company_id, kind, code, name,
       name_ar, created_by, created_at)
     VALUES ($1, $2, 'business-line', 'life', 'Life', 'حياة', $3, $4)`,
    [ledgerRowId(c, "e6"), c, user, AT]);
}
