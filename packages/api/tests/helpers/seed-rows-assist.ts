import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

/** A uuid made from a 2-hex-digit slot ("5x" and "6x": Plan 17). */
const rowId = (c: string, slot: string) => `${slot}${c.slice(2)}`;

/**
 * One row in every Plan 17 tenant table for company `c` (admin
 * handle, past RLS). `emp` is a seeded employee, `user` a seeded
 * user. Each task adds its tables.
 */
export async function seedAssistRows(admin: Db, c: string, emp: string,
  user: string): Promise<void> {
  await admin.query(
    `INSERT INTO import_batches (id, company_id, kind, format, file_name,
       sha256, blob_key, row_count, columns, suggested, status, created_by,
       created_at) VALUES ($1, $2, 'employees', 'csv', 'x.csv', 'h', 'k', 1,
       '[]', '{}', 'uploaded', $3, $4)`, [rowId(c, "51"), c, user, AT]);
  await admin.query(
    `INSERT INTO import_rows (company_id, batch_id, row, entity_type,
       action) VALUES ($1, $2, 2, 'employee', 'skip')`,
    [c, rowId(c, "51")]);
  await admin.query(
    `INSERT INTO parallel_runs (id, company_id, import_id, year, month,
       measured, result_enc, created_by, created_at)
     VALUES ($1, $2, $3, 2026, 3, '{}', 'x', $4, $5)`,
    [rowId(c, "52"), c, rowId(c, "51"), user, AT]);
  await seedIntranetRows(admin, c, emp, user);
  await seedChatRows(admin, c, user);
}

async function seedChatRows(admin: Db, c: string, user: string) {
  const ch = rowId(c, "55");
  const msg = rowId(c, "56");
  await admin.query(
    `INSERT INTO chat_channels (id, company_id, kind, name, created_by,
       created_at) VALUES ($1, $2, 'public', 'seed', $3, $4)`,
    [ch, c, user, AT]);
  await admin.query(
    `INSERT INTO chat_members (company_id, channel_id, user_id, joined_at)
     VALUES ($1, $2, $3, $4)`, [c, ch, user, AT]);
  await admin.query(
    `INSERT INTO chat_messages (id, company_id, channel_id, seq,
       author_user_id, client_id, state, created_at)
     VALUES ($1, $2, $3, 1, $4, 'seed', 'deleted', $5)`,
    [msg, c, ch, user, AT]);
  await admin.query(
    `INSERT INTO chat_events (company_id, seq, channel_id, type, at)
     VALUES ($1, 1, $2, 'message', $3)`, [c, ch, AT]);
  await admin.query(
    "INSERT INTO chat_heads (company_id, seq) VALUES ($1, 1)", [c]);
  await admin.query(
    `INSERT INTO chat_reports (id, company_id, message_id, channel_id,
       reported_by, reason, status, created_at)
     VALUES ($1, $2, $3, $4, $5, 'r', 'dismissed', $6)`,
    [rowId(c, "57"), c, msg, ch, user, AT]);
  await admin.query(
    `INSERT INTO chat_settings (company_id, version, body)
     VALUES ($1, 1, '{}')`, [c]);
}

async function seedIntranetRows(admin: Db, c: string, emp: string,
  user: string) {
  await admin.query(
    `INSERT INTO intranet_posts (id, company_id, title, body, audience,
       pinned, status, author_user_id, created_at, updated_at)
     VALUES ($1, $2, 't', 'b', '{}', false, 'draft', $3, $4, $4)`,
    [rowId(c, "53"), c, user, AT]);
  await admin.query(
    `INSERT INTO intranet_pages (id, company_id, slug, current_version,
       audience, is_policy, status) VALUES ($1, $2, 'p', 1, '{}', false,
       'draft')`, [rowId(c, "54"), c]);
  await admin.query(
    `INSERT INTO intranet_page_versions (company_id, page_id, version,
       title, body, updated_by, updated_at)
     VALUES ($1, $2, 1, 't', 'b', $3, $4)`, [c, rowId(c, "54"), user, AT]);
  await admin.query(
    `INSERT INTO directory_prefs (company_id, employee_id, body)
     VALUES ($1, $2, '{}')`, [c, emp]);
  await admin.query(
    `INSERT INTO intranet_settings (company_id, version, body)
     VALUES ($1, 1, '{}')`, [c]);
}
