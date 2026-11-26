import type { Recording } from "@payroll/contract";
import type { Db } from "../db/db";
import { currentConsent, type ConsentRow, type Purposes } from
  "./consent-rules";

export interface RecordingRow {
  id: string;
  company_id: string;
  meeting_id: string;
  provider: string;
  provider_recording_id: string | null;
  status: Recording["status"];
  started_by: string;
  started_at: string;
  stopped_at: string | null;
  stop_reason: Recording["stopReason"];
  participant_user_ids: string[];
  blob_key: string | null;
  content_type: "audio/ogg" | "audio/mp4" | null;
  bytes: number | null;
  sha256: string | null;
  duration_seconds: number | null;
  attempts: number;
  lease_until: string | null;
  provider_deleted_at: string | null;
  erase_requested_at: string | null;
  purged_at: string | null;
}

/** uuid[] comes back as an array (pg) or text (older drivers). */
const ids = (v: unknown): string[] => Array.isArray(v) ? v as string[]
  : String(v ?? "").replace(/^\{|\}$/g, "").split(",").filter(Boolean);

export const toRow = (r: RecordingRow): RecordingRow =>
  ({ ...r, participant_user_ids: ids(r.participant_user_ids) });

export function recordingView(r: RecordingRow): Recording {
  return { id: r.id, meetingId: r.meeting_id, status: r.status,
    startedAt: r.started_at, stoppedAt: r.stopped_at,
    stopReason: r.stop_reason,
    participantCount: r.participant_user_ids.length,
    durationSeconds: r.duration_seconds, bytes: r.bytes };
}

/** The recording starting or running in a meeting, if any. */
export async function activeRecording(tx: Db, c: string,
  meetingId: string): Promise<RecordingRow | null> {
  const [r] = await tx.query<RecordingRow>(
    `SELECT * FROM meeting_recordings WHERE company_id = $1
     AND meeting_id = $2 AND status IN ('starting', 'active')
     FOR UPDATE`, [c, meetingId]);
  return r === undefined ? null : toRow(r);
}

export async function recordingsOf(tx: Db, c: string, meetingId: string)
  : Promise<RecordingRow[]> {
  const rows = await tx.query<RecordingRow>(
    `SELECT * FROM meeting_recordings WHERE company_id = $1
     AND meeting_id = $2 ORDER BY started_at, id`, [c, meetingId]);
  return rows.map(toRow);
}

/** Everyone's current consent in a meeting (latest row wins). */
export async function meetingConsent(tx: Db, c: string, meetingId: string)
  : Promise<Map<string, Purposes>> {
  const rows = await tx.query<ConsentRow>(
    `SELECT user_id, purpose, action FROM meeting_consents
     WHERE company_id = $1 AND meeting_id = $2 ORDER BY seq`,
    [c, meetingId]);
  return currentConsent(rows);
}

/** People admitted now (the host included). */
export async function admittedIds(tx: Db, c: string, meetingId: string)
  : Promise<string[]> {
  const rows = await tx.query<{ user_id: string }>(
    `SELECT user_id FROM meeting_participants WHERE company_id = $1
     AND meeting_id = $2 AND status = 'admitted' ORDER BY user_id`,
    [c, meetingId]);
  return rows.map((r) => r.user_id);
}

/** Someone admitted while it runs (only with consent) joins its list. */
export async function addToActive(tx: Db, c: string, meetingId: string,
  userId: string): Promise<void> {
  await tx.query(
    `UPDATE meeting_recordings SET participant_user_ids =
       array_append(participant_user_ids, $3::uuid)
     WHERE company_id = $1 AND meeting_id = $2
       AND status IN ('starting', 'active')
       AND NOT ($3::uuid = ANY (participant_user_ids))`,
    [c, meetingId, userId]);
}
