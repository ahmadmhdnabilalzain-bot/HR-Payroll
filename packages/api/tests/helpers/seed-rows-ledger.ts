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
  await seedPostingRows(admin, c, user);
  await seedBatchRows(admin, c, user);
  await seedPayablesRows(admin, c, user);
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
    `INSERT INTO period_close_requests (id, company_id, entity_id,
       period_year, period_month, target, requested_by, requested_at)
     VALUES ($1, $2, $3, 2026, 2, 'soft-closed', $4, $5)`,
    [ledgerRowId(c, "fc"), c, e, user, AT]);
  await admin.query(
    `UPDATE period_close_requests SET status = 'approved',
       decided_by = $2, decided_at = $3, step_up_checked = true
     WHERE id = $1`, [ledgerRowId(c, "fc"), other, AT]);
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

/** The rules, outbox, pinned worker, drafts and close request (1806). */
async function seedPostingRows(admin: Db, c: string, user: string)
  : Promise<void> {
  const e = entityOf(c);
  const worker = ledgerRowId(c, "f5");
  const event = ledgerRowId(c, "f6");
  const other = ledgerRowId(c, "e9");
  await admin.query(
    `INSERT INTO users (id, email, display_name, password_hash, kind,
       created_at) VALUES ($1, $2, 'Posting worker', 'x', 'service', $3)`,
    [worker, `worker-${c.slice(-1)}@example.com`, AT]);
  await admin.query(
    `INSERT INTO memberships (company_id, user_id, role, created_at)
     VALUES ($1, $2, 'hr', $3)`, [c, worker, AT]);
  await admin.query(
    `INSERT INTO finance_posting_workers (company_id, user_id, set_by,
       set_at) VALUES ($1, $2, $3, $4)`, [c, worker, user, AT]);
  await admin.query(
    `INSERT INTO posting_rule_versions (company_id, entity_id, rule_id,
       version, event, definition, definition_hash, effective_from,
       builtin, status, proposed_by, proposed_at)
     VALUES ($1, $2, 'pay-run', 1, 'pay-run', '{}', $3, '2000-01-01',
       true, 'active', $4, $5)`, [c, e, HEX_A, user, AT]);
  await admin.query(
    `INSERT INTO posting_events (id, company_id, entity_id, source_type,
       source_id, revision, event, entry_date, payload_enc, prepared_by,
       signed_off_by, created_at)
     VALUES ($1, $2, $3, 'pay-run', $4, 1, 'pay-run', '2026-01-31',
       'v1.k.sealed', $5, $6, $7)`,
    [event, c, e, ledgerRowId(c, "b1"), other, user, AT]);
  await admin.query(
    `INSERT INTO posting_journals (company_id, event_id, journal_id,
       rule_id, rule_version, posted_by, posted_at)
     VALUES ($1, $2, $3, 'pay-run', 1, $4, $5)`,
    [c, event, journalOf(c), worker, AT]);
  await admin.query(
    `INSERT INTO posting_exceptions (id, company_id, entity_id, event_id,
       code, detail, created_at)
     VALUES ($1, $2, $3, $4, 'ACCOUNT_NOT_OPEN', 'seed', $5)`,
    [ledgerRowId(c, "f7"), c, e, event, AT]);
  await admin.query(
    `INSERT INTO payroll_postings (id, company_id, entity_id, pay_run_id,
       kind, revision, event_id, journal_id, posted_at)
     VALUES ($1, $2, $3, $4, 'pay-run', 1, $5, $6, $7)`,
    [ledgerRowId(c, "f8"), c, e, ledgerRowId(c, "b1"), event,
      journalOf(c), AT]);
  await admin.query(
    `INSERT INTO journal_drafts (id, company_id, entity_id, entry,
       entry_hash, total_debit, prepared_by, prepared_at)
     VALUES ($1, $2, $3, '{}', $4, 100, $5, $6)`,
    [ledgerRowId(c, "f9"), c, e, HEX_B, user, AT]);
  await admin.query(
    `INSERT INTO period_close_requests (id, company_id, entity_id,
       period_year, period_month, target, requested_by, requested_at)
     VALUES ($1, $2, $3, 2026, 4, 'soft-closed', $4, $5)`,
    [ledgerRowId(c, "fa"), c, e, user, AT]);
}

/** One GL batch of the seeded journal, and an anchor (1807). */
async function seedBatchRows(admin: Db, c: string, user: string)
  : Promise<void> {
  const e = entityOf(c);
  const batch = ledgerRowId(c, "fb");
  await admin.transaction(async (tx) => {
    await tx.query(
      `INSERT INTO gl_batches (id, company_id, entity_id, target, period,
         line_count, total_debit, unmapped_count, hash, created_by,
         created_at)
       VALUES ($1, $2, $3, 'client-gl', '2026-03', 2, 10000, 2, $4, $5,
         $6)`, [batch, c, e, HEX_A, user, AT]);
    await tx.query(
      `INSERT INTO gl_batch_journals (company_id, batch_id, journal_id,
         line_count) VALUES ($1, $2, $3, 2)`, [c, batch, journalOf(c)]);
    await tx.query(
      `INSERT INTO gl_batch_lines (company_id, batch_id, line_no,
         journal_id, journal_line_no, account_code, account_class,
         ext_code, debit, credit, narrative, source_ref) VALUES
         ($1, $2, 1, $3, 1, '6410', 'normal', '', 10000, 0, 'seed',
           'seed:seed-1'),
         ($1, $2, 2, $3, 2, '1090', 'normal', '', 0, 10000, 'seed',
           'seed:seed-1')`, [c, batch, journalOf(c)]);
  });
  await admin.query(
    `INSERT INTO ledger_anchors (company_id, entity_id, anchor_date,
       chain_seq, head_hash, audit_seq, audit_hash, created_by,
       created_at) VALUES ($1, $2, '2026-03-02', 1, $3, 1, $4, $5, $6)`,
    [c, e, HEX_B, HEX_0, user, AT]);
}

/**
 * One row in every payables table (1809, 1813): a supplier with a
 * change request and a check, a read, a bill taken to booked through
 * its own states, its posting, and a payment proposal holding it.
 */
async function seedPayablesRows(admin: Db, c: string, user: string)
  : Promise<void> {
  const e = entityOf(c);
  const sup = ledgerRowId(c, "f1");
  const bill = ledgerRowId(c, "f2");
  const batch = ledgerRowId(c, "f3");
  const other = ledgerRowId(c, "f4");
  await admin.query(
    `INSERT INTO suppliers (id, company_id, entity_id, name, kind,
       created_by, created_at) VALUES ($1, $2, $3, 'Seed supplier',
       'company', $4, $5)`, [sup, c, e, user, AT]);
  await admin.query(
    `INSERT INTO supplier_change_requests (id, company_id, entity_id,
       supplier_id, new_bank_kind, reason, requested_by, requested_at)
     VALUES ($1, $2, $3, $4, 'none', 'Seed', $5, $6)`,
    [ledgerRowId(c, "f5"), c, e, sup, user, AT]);
  await admin.query(
    `INSERT INTO supplier_verifications (id, company_id, supplier_id,
       outcome, method, checked_by, checked_at)
     VALUES ($1, $2, $3, 'verified', 'printout', $4, $5)`,
    [ledgerRowId(c, "f6"), c, sup, user, AT]);
  await admin.query(
    `INSERT INTO document_reads (id, company_id, entity_id, source,
       reader_id, reader_kind, sha256, fields, created_by, created_at)
     VALUES ($1, $2, $3, 'manual', 'demo', 'demo', $4, '{}', $5, $6)`,
    [ledgerRowId(c, "f7"), c, e, HEX_A, user, AT]);
  await admin.query(
    `INSERT INTO bills (id, company_id, entity_id, supplier_id, number,
       net_total, vat_total, gross_total, created_by, created_at)
     VALUES ($1, $2, $3, $4, 'SEED-1', 100, 5, 105, $5, $6)`,
    [bill, c, e, sup, user, AT]);
  await admin.query(
    `UPDATE bills SET status = 'submitted', content_hash = $3,
       submitted_by = $4, submitted_at = $5 WHERE company_id = $1
       AND id = $2`, [c, bill, HEX_B, user, AT]);
  await admin.query(
    `UPDATE bills SET status = 'signed-off', decided_by = $3,
       decided_at = $4 WHERE company_id = $1 AND id = $2`,
    [c, bill, other, AT]);
  await admin.query(
    `UPDATE bills SET status = 'booked', booked_at = $3
     WHERE company_id = $1 AND id = $2`, [c, bill, AT]);
  await admin.query(
    `INSERT INTO bill_postings (company_id, bill_id, journal_id, rule_id,
       rule_version, posted_at) VALUES ($1, $2, $3, 'bill', 1, $4)`,
    [c, bill, journalOf(c), AT]);
  await admin.query(
    `INSERT INTO payment_batches (id, company_id, entity_id, total,
       content_hash, proposed_by, proposed_at)
     VALUES ($1, $2, $3, 105, $4, $5, $6)`, [batch, c, e, HEX_A, user, AT]);
  await admin.query(
    `INSERT INTO payment_batch_items (company_id, batch_id, line_no,
       bill_id, supplier_id, amount, bank_version)
     VALUES ($1, $2, 1, $3, $4, 105, 0)`, [c, batch, bill, sup]);
}
