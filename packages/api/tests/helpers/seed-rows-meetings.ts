import type { Db } from "../../src/db/db";

const AT = "2026-03-01T08:00:00.000Z";

/** A uuid made from a 2-hex-digit slot and the company id. */
const rowId = (c: string, slot: string) => `${slot}${c.slice(2)}`;

/**
 * One row in every Plan 14 tenant table for company `c` (admin handle,
 * past RLS). `user` is a seeded user. Each task adds its tables.
 */
export async function seedMeetingRows(admin: Db, c: string, user: string)
  : Promise<void> {
  await admin.query(
    `INSERT INTO meeting_settings (company_id, version, body, updated_by,
       updated_at) VALUES ($1, 1, '{}', $2, $3)`, [c, user, AT]);
  const m = rowId(c, "41");
  await admin.query(
    `INSERT INTO meetings (id, company_id, organiser_user_id, title_enc,
       starts_at, duration_minutes, status, recording_mode, lobby,
       room_name, created_at) VALUES ($1, $2, $3, 'x', $4, 30,
       'scheduled', 'off', true, $5, $4)`, [m, c, user, AT, `seed-${m}`]);
  await admin.query(
    `INSERT INTO meeting_participants (company_id, meeting_id, user_id,
       role, status) VALUES ($1, $2, $3, 'host', 'admitted')`, [c, m, user]);
  await admin.query(
    `INSERT INTO meeting_joins (id, company_id, meeting_id, user_id, role,
       issued_at, expires_at) VALUES ($1, $2, $3, $4, 'host', $5, $5)`,
    [rowId(c, "42"), c, m, user, AT]);
  await admin.query(
    `INSERT INTO meeting_consents (id, company_id, meeting_id, user_id,
       purpose, action, notice_version, notice_hash, at)
     VALUES ($1, $2, $3, $4, 'record', 'granted', 'meetings-consent-v1',
       $5, $6)`, [rowId(c, "43"), c, m, user, "a".repeat(64), AT]);
  await admin.query(
    `INSERT INTO meeting_recordings (id, company_id, meeting_id, provider,
       status, started_by, started_at, participant_user_ids)
     VALUES ($1, $2, $3, 'seed', 'failed', $4, $5, ARRAY[$4]::uuid[])`,
    [rowId(c, "44"), c, m, user, AT]);
  await admin.query(
    `INSERT INTO meeting_transcripts (id, company_id, meeting_id,
       recording_id, status, provider, created_by, created_at)
     VALUES ($1, $2, $3, $4, 'failed', 'seed', $5, $6)`,
    [rowId(c, "45"), c, m, rowId(c, "44"), user, AT]);
  await admin.query(
    `INSERT INTO meeting_summaries (id, company_id, meeting_id,
       transcript_id, status, provider, created_by, created_at)
     VALUES ($1, $2, $3, $4, 'failed', 'seed', $5, $6)`,
    [rowId(c, "46"), c, m, rowId(c, "45"), user, AT]);
  await admin.query(
    `INSERT INTO meeting_action_items (id, company_id, meeting_id,
       summary_id, status, segment_from, segment_to, start_ms, end_ms,
       created_at) VALUES ($1, $2, $3, $4, 'rejected', 0, 0, 0, 0, $5)`,
    [rowId(c, "47"), c, m, rowId(c, "46"), AT]);
}
