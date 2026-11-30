import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";
const DAY = "2026-03-01";

/** A uuid made from a 2-hex-digit slot and the company id. */
const rowId = (companyId: string, slot: string) =>
  `${slot}${companyId.slice(2)}`;

/** One row per CRM table for a company (the tenancy suite needs it). */
export async function seedCrmRows(admin: Db, c: string, user: string)
  : Promise<void> {
  const co = rowId(c, "ba");
  const contact = rowId(c, "bb");
  const lead = rowId(c, "bc");
  const opp = rowId(c, "bd");
  const quote = rowId(c, "be");
  await admin.query(
    `INSERT INTO crm_settings (company_id, template_id, updated_at)
     VALUES ($1, 'generic', $2)`, [c, AT]);
  await admin.query(
    `INSERT INTO crm_seats (company_id, user_id, role, set_by, set_at)
     VALUES ($1, $2, 'sales_rep', $2, $3)`, [c, user, AT]);
  await admin.query(
    `INSERT INTO crm_companies (id, company_id, name, owner, on_day,
       created_at) VALUES ($1, $2, 'Seed Co', $3, $4, $5)`,
    [co, c, user, DAY, AT]);
  await admin.query(
    `INSERT INTO crm_contacts (id, company_id, name, crm_company_id, owner,
       on_day, created_at) VALUES ($1, $2, 'Seed Contact', $3, $4, $5, $6)`,
    [contact, c, co, user, DAY, AT]);
  await admin.query(
    `INSERT INTO crm_leads (id, company_id, name, source, offer_type,
       state, owner, on_day, created_at)
     VALUES ($1, $2, 'Seed Lead', 'web', 'service', 'new', $3, $4, $5)`,
    [lead, c, user, DAY, AT]);
  await admin.query(
    `INSERT INTO crm_opportunities (id, company_id, name, crm_company_id,
       offer_type, stage, value, close_by, owner, on_day, created_at)
     VALUES ($1, $2, 'Seed Opp', $3, 'service', 'lead', 100000, $4, $5,
       $4, $6)`, [opp, c, co, DAY, user, AT]);
  await admin.query(
    `INSERT INTO crm_activities (id, company_id, type, kind, subject,
       record_kind, record_id, owner, by_user, on_day, origin, created_at)
     VALUES ($1, $2, 'task', 'task', 'Seed', 'lead', $3, $4, $4, $5,
       'hand', $6)`, [rowId(c, "bf"), c, lead, user, DAY, AT]);
  await admin.query(
    `INSERT INTO crm_quotes (id, company_id, ref, opp_id, current_version,
       vat_percent, state, by_user, on_day, created_at)
     VALUES ($1, $2, 'Q-0001', $3, '{}', 5, 'draft', $4, $5, $6)`,
    [quote, c, opp, user, DAY, AT]);
  await admin.query(
    `INSERT INTO crm_renewals (id, company_id, opp_id, due_on, remind_on,
       state, owner, on_day, created_at)
     VALUES ($1, $2, $3, $4, $4, 'open', $5, $4, $6)`,
    [rowId(c, "ea"), c, opp, DAY, user, AT]);
  await admin.query(
    `INSERT INTO crm_attachments (id, company_id, kind, name, record_kind,
       record_id, by_user, on_day, created_at)
     VALUES ($1, $2, 'brief', 'Seed.pdf', 'opportunity', $3, $4, $5, $6)`,
    [rowId(c, "eb"), c, opp, user, DAY, AT]);
  await admin.query(
    `INSERT INTO crm_events (id, company_id, record_kind, record_id,
       on_day, by_user, kind, body, created_at)
     VALUES ($1, $2, 'lead', $3, $4, $5, 'lead-created', 'Seed', $6)`,
    [rowId(c, "ec"), c, lead, DAY, user, AT]);
  await admin.query(
    `INSERT INTO crm_invoice_drafts (id, company_id, quote_id, customer_id,
       customer_name, lines, net, vat, total, by_user, on_day, created_at)
     VALUES ($1, $2, $3, 'crm-seed', 'Seed Co', '[]', 0, 0, 0, $4, $5, $6)`,
    [rowId(c, "ed"), c, quote, user, DAY, AT]);
}
