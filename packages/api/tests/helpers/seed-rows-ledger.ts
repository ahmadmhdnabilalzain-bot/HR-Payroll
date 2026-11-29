import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

/** A uuid made from a 2-hex-digit slot and the company id. */
export const ledgerRowId = (c: string, slot: string) =>
  `${slot}${c.slice(2)}`;

/** The seeded entity of a company. */
export const entityOf = (c: string) => ledgerRowId(c, "e5");
/** The seeded journal of a company (slice A1a). */
export const journalOf = (c: string) => ledgerRowId(c, "e7");

const HEX_A = "a".repeat(64);
const HEX_B = "b".repeat(64);
const HEX_0 = "0".repeat(64);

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
  await seedJournalRows(admin, c, user);
  await seedControlRows(admin, c, user);
}

/**
 * One balanced journal with its lines, sealed detail, series counter
 * and chain head, in one transaction (the seal and the balance check
 * fire for the admin handle too). The hashes are fixed, so the chain
 * does not verify; the integrity tests post their own.
 */
async function seedJournalRows(admin: Db, c: string, user: string)
  : Promise<void> {
  const e = entityOf(c);
  const j = journalOf(c);
  await admin.transaction(async (tx) => {
    await tx.query(
      `INSERT INTO ledger_heads (company_id, entity_id, seq, hash)
       VALUES ($1, $2, 0, $3)`, [c, e, HEX_0]);
    await tx.query(
      `INSERT INTO journal_series (company_id, entity_id, series)
       VALUES ($1, $2, 'GJ')`, [c, e]);
    await tx.query(
      `INSERT INTO journals (id, company_id, entity_id, series, number,
         entry_date, posting_date, period_year, period_month, origin,
         source_type, source_id, created_by, line_count, total_debit,
         tx_id, detail_digest, chain_seq, prev_hash, hash, created_at)
       VALUES ($1, $2, $3, 'GJ', 1, '2026-03-02', '2026-03-02', 2026, 3,
         'system', 'seed', 'seed-1', $4, 2, 10000, 0, $5, 1, $6, $7, $8)`,
      [j, c, e, user, HEX_A, HEX_0, HEX_B, AT]);
    await tx.query(
      `INSERT INTO journal_lines (company_id, journal_id, entity_id,
         line_no, account_code, debit, credit, account_class, source_type,
         source_id) VALUES
         ($1, $2, $3, 1, '6410', 10000, 0, 'normal', 'seed', 'seed-1'),
         ($1, $2, $3, 2, '1090', 0, 10000, 'normal', 'seed', 'seed-1')`,
      [c, j, e]);
    await tx.query(
      `INSERT INTO journal_detail (company_id, journal_id, body_enc,
         digest) VALUES ($1, $2, 'v1.k.sealed', $3)`, [c, j, HEX_A]);
    await tx.query(
      `UPDATE journal_series SET last_number = 1 WHERE company_id = $1`,
      [c]);
    await tx.query(
      `UPDATE ledger_heads SET seq = 1, hash = $2 WHERE company_id = $1`,
      [c, HEX_B]);
  });
}

/** A period, a lock exception, a grant and a log row (1804, 1805). */
async function seedControlRows(admin: Db, c: string, user: string)
  : Promise<void> {
  const e = entityOf(c);
  const other = ledgerRowId(c, "e9");
  await admin.query(
    `INSERT INTO ledger_periods (company_id, entity_id, year, month,
       status, changed_by, changed_at)
     VALUES ($1, $2, 2026, 2, 'soft-closed', $3, $4)`, [c, e, user, AT]);
  await admin.query(
    `INSERT INTO lock_exceptions (id, company_id, entity_id, kind,
       period_year, period_month, subject_ref, reason, expires_at,
       requested_by, requested_at)
     VALUES ($1, $2, $3, 'reopen', 2026, 2, '2026-02', 'late invoice',
       '2026-04-01T00:00:00Z', $4, $5)`,
    [ledgerRowId(c, "ea"), c, e, user, AT]);
  await admin.query(
    `INSERT INTO finance_grants (id, company_id, entity_id, user_id,
       grant_name, expires_at, proposed_by, proposed_at)
     VALUES ($1, $2, $3, $4, 'prepare', '2027-01-01T00:00:00Z', $5, $6)`,
    [ledgerRowId(c, "eb"), c, e, user, other, AT]);
  await admin.query(
    `INSERT INTO finance_actions (id, company_id, entity_id, subject_type,
       subject_id, action, user_id, at)
     VALUES ($1, $2, $3, 'finance-grant', $4, 'request', $5, $6)`,
    [ledgerRowId(c, "ec"), c, e, ledgerRowId(c, "eb"), other, AT]);
}
