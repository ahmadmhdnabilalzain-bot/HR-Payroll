import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

/** A uuid made from a 2-hex-digit slot and the company id. */
const rowId = (c: string, slot: string) => `${slot}${c.slice(2)}`;

/** One row per helpdesk table for a company (the tenancy suite needs
 * it). */
export async function seedHelpdeskRows(admin: Db, c: string, user: string)
  : Promise<void> {
  const policy = rowId(c, "f2");
  const queue = rowId(c, "f3");
  const ticket = rowId(c, "f4");
  await admin.query(
    `INSERT INTO helpdesk_settings (company_id, ticket_seq, updated_at)
     VALUES ($1, 1, $2)`, [c, AT]);
  await admin.query(
    `INSERT INTO helpdesk_policies (id, company_id, name_en, calendar,
       targets, created_by, created_at, updated_at)
     VALUES ($1, $2, 'Seed', 'business', '{"low":{},"normal":{},` +
    `"high":{},"urgent":{}}', $3, $4, $4)`, [policy, c, user, AT]);
  await admin.query(
    `INSERT INTO helpdesk_queues (id, company_id, name_en, kind, members,
       lead, auto, policy_id, created_by, created_at, updated_at)
     VALUES ($1, $2, 'Seed', 'staff', ARRAY[$3::uuid], $3, 'manual', $4,
       $3, $5, $5)`, [queue, c, user, policy, AT]);
  await admin.query(
    `INSERT INTO helpdesk_tickets (id, company_id, ref, subject, body,
       channel, kind, queue_id, priority, status, created_by, created_at,
       updated_at)
     VALUES ($1, $2, 'HD-0001', 'Seed', 'Seed', 'web', 'staff', $3,
       'normal', 'new', $4, $5, $5)`, [ticket, c, queue, user, AT]);
  await admin.query(
    `INSERT INTO helpdesk_messages (id, company_id, ticket_id, kind,
       by_user, created_at, body)
     VALUES ($1, $2, $3, 'customer', $4, $5, 'Seed')`,
    [rowId(c, "f5"), c, ticket, user, AT]);
  await admin.query(
    `INSERT INTO helpdesk_audit (id, company_id, ticket_id, by_user,
       action, created_at) VALUES ($1, $2, $3, $4, 'ticket-created', $5)`,
    [rowId(c, "f6"), c, ticket, user, AT]);
}
