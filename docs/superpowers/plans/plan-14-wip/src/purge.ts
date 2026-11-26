import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { Enter } from "../http/context";
import { inTenant, jobAudit, meetingCompanies } from "./jobs-common";
import { whatToPurge } from "./purge-rules";
import { settingsRow } from "./settings-row";

type In = <T>(fn: (tx: Db) => Promise<T>) => Promise<T>;

interface Rec { id: string; blob_key: string | null;
  provider_recording_id: string | null; provider_deleted_at: string | null;
  erase: boolean }
interface Plan { meetingId: string; reason: "retention" | "consent-withdrawn";
  recordings: Rec[]; transcripts: string[]; summaries: string[] }

const ids = (rows: { id: string }[]) => rows.map((r) => r.id);

/** Meetings in this company that still hold content to purge. */
async function candidates(tx: Db, c: string, limit: number) {
  return tx.query<{ id: string; starts_at: string; duration_minutes: number;
    ended_at: string | null }>(
    `SELECT m.id, m.starts_at, m.duration_minutes, m.ended_at
     FROM meetings m WHERE m.company_id = $1 AND (
       EXISTS (SELECT 1 FROM meeting_recordings r WHERE r.company_id = $1
         AND r.meeting_id = m.id AND r.purged_at IS NULL
         AND r.status NOT IN ('starting', 'active'))
       OR EXISTS (SELECT 1 FROM meeting_transcripts t
         WHERE t.company_id = $1 AND t.meeting_id = m.id
         AND t.purged_at IS NULL)
       OR EXISTS (SELECT 1 FROM meeting_summaries s
         WHERE s.company_id = $1 AND s.meeting_id = m.id
         AND s.purged_at IS NULL))
     ORDER BY m.starts_at, m.id LIMIT $2`, [c, limit]);
}

async function planFor(tx: Db, deps: HandlerDeps, c: string, m: {
  id: string; starts_at: string; duration_minutes: number;
  ended_at: string | null }, retentionDays: number | null)
  : Promise<Plan | null> {
  const due = whatToPurge({ endedAt: m.ended_at, startsAt: m.starts_at,
    durationMinutes: m.duration_minutes, now: deps.now().toISOString(),
    retentionDays, eraseRequested: { recording: false, transcript: false,
      summary: false } }).recording;
  const recs = (await tx.query<Rec>(
    `SELECT id, blob_key, provider_recording_id, provider_deleted_at,
       erase_requested_at IS NOT NULL AS erase FROM meeting_recordings
     WHERE company_id = $1 AND meeting_id = $2 AND purged_at IS NULL
       AND status NOT IN ('starting', 'active')`, [c, m.id]))
    .filter((r) => due || r.erase);
  const recIds = recs.map((r) => r.id);
  const transcripts = ids(await tx.query<{ id: string }>(
    `SELECT id FROM meeting_transcripts WHERE company_id = $1
     AND meeting_id = $2 AND purged_at IS NULL AND ($3 OR
       erase_requested_at IS NOT NULL OR recording_id = ANY ($4::uuid[]))`,
    [c, m.id, due, `{${recIds.join(",")}}`]));
  const summaries = ids(await tx.query<{ id: string }>(
    `SELECT id FROM meeting_summaries WHERE company_id = $1
     AND meeting_id = $2 AND purged_at IS NULL AND ($3 OR
       erase_requested_at IS NOT NULL OR transcript_id = ANY ($4::uuid[]))`,
    [c, m.id, due, `{${transcripts.join(",")}}`]));
  if (recs.length + transcripts.length + summaries.length === 0) {
    return null;
  }
  return { meetingId: m.id, reason: due ? "retention" : "consent-withdrawn",
    recordings: recs, transcripts, summaries };
}

/** Blob and provider copies go first; a failure keeps that recording. */
async function eraseFiles(deps: HandlerDeps, recs: Rec[]): Promise<Rec[]> {
  const done: Rec[] = [];
  for (const r of recs) {
    try {
      if (r.blob_key !== null) await deps.blobs.delete(r.blob_key);
      if (r.provider_recording_id !== null && r.provider_deleted_at === null) {
        const o = await deps.meetings.media.deleteRecording(
          r.provider_recording_id);
        if (o.status === "failed") continue;
      }
      done.push(r);
    } catch {
      // Retried on the next run; the row stays unpurged.
    }
  }
  return done;
}

const SQL = {
  recording: `UPDATE meeting_recordings SET status = 'purged',
    blob_key = NULL, sha256 = NULL, purged_at = $3
    WHERE company_id = $1 AND id = ANY ($2::uuid[])`,
  transcript: `UPDATE meeting_transcripts SET status = 'purged',
    segments_enc = NULL, speaker_map = '{}', purged_at = $3
    WHERE company_id = $1 AND id = ANY ($2::uuid[])`,
  summary: `UPDATE meeting_summaries SET status = 'purged',
    points_enc = NULL, purged_at = $3
    WHERE company_id = $1 AND id = ANY ($2::uuid[])`,
  // Confirmed items keep their text and task; the evidence goes.
  items: `UPDATE meeting_action_items SET quote_enc = NULL,
    segment_text_enc = NULL, suggested_assignee_enc = NULL,
    suggested_due_enc = NULL, purged_at = $3,
    text_enc = CASE WHEN status = 'confirmed' THEN text_enc ELSE NULL END,
    status = CASE WHEN status = 'confirmed' THEN status ELSE 'purged' END
    WHERE company_id = $1 AND summary_id = ANY ($2::uuid[])
      AND purged_at IS NULL`,
};

async function apply(tx: Db, deps: HandlerDeps, c: string, p: Plan,
  recs: Rec[]): Promise<void> {
  const at = deps.now().toISOString();
  const arr = (xs: string[]) => `{${xs.join(",")}}`;
  // A recording whose files could not go yet keeps what was made of it.
  const kept = p.recordings.length - recs.length;
  const transcripts = kept === 0 ? p.transcripts : [];
  const summaries = kept === 0 ? p.summaries : [];
  const kinds: string[] = [];
  const run = async (kind: keyof typeof SQL, xs: string[]) => {
    if (xs.length === 0) return;
    await tx.query(SQL[kind], [c, arr(xs), at]);
    kinds.push(kind);
  };
  await run("recording", recs.map((r) => r.id));
  await run("transcript", transcripts);
  await run("summary", summaries);
  await run("items", summaries);
  if (kinds.length > 0) {
    await jobAudit(tx, deps, c, "meeting.data-purged", p.meetingId,
      { purgedKinds: kinds, purgeReason: p.reason });
  }
}

/**
 * `main.ts jobs` (Task 9): purges meeting content past each company's
 * retention and what a consent withdrawal asked to erase. Meeting
 * rows, participants, consent records and audit rows are kept
 * (Ruling 18). Idempotent: purged rows are never picked again.
 */
export async function purgeMeetingData(enter: Enter, deps: HandlerDeps,
  limit = 50): Promise<{ meetings: number }> {
  let n = 0;
  for (const c of await meetingCompanies(enter)) {
    const t: In = inTenant(enter, c);
    const plans = await t(async (tx) => {
      const days = (await settingsRow(tx, c)).body.retentionDays;
      const out: Plan[] = [];
      for (const m of await candidates(tx, c, limit)) {
        const p = await planFor(tx, deps, c, m, days);
        if (p !== null) out.push(p);
      }
      return out;
    });
    for (const p of plans) {
      const recs = await eraseFiles(deps, p.recordings);
      await t((tx) => apply(tx, deps, c, p, recs));
      n += 1;
    }
  }
  return { meetings: n };
}
