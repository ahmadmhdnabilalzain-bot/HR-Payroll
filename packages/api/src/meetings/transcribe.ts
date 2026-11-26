import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { Enter } from "../http/context";
import { audioAad } from "./collect";
import { missingFor } from "./consent-rules";
import { inTenant, jobAudit, meetingCompanies } from "./jobs-common";
import type { TranscriptSegmentRaw } from "./ports";
import { meetingConsent, toRow, type RecordingRow } from "./recording-rows";
import type { StoredSegment, TranscriptRow } from "./transcript-rows";
import { meetingSealer } from "./view";

/** Product defaults: lease while transcribing, attempts before failing. */
const LEASE_MS = 900_000;
const MAX_ATTEMPTS = 3;
export const LANGUAGE_HINTS = ["ar-AE", "en"];

type In = <T>(fn: (tx: Db) => Promise<T>) => Promise<T>;
export interface TranscribeResult { done: number; failed: number;
  retried: number }
interface Work { t: TranscriptRow; r: RecordingRow }

async function claim(t: In, deps: HandlerDeps, c: string, limit: number)
  : Promise<TranscriptRow[]> {
  const now = deps.now();
  return t((tx) => tx.query<TranscriptRow>(
    `UPDATE meeting_transcripts SET status = 'running',
       attempts = attempts + 1, lease_until = $3
     WHERE company_id = $1 AND id IN (SELECT id FROM meeting_transcripts
       WHERE company_id = $1 AND erase_requested_at IS NULL
         AND (status = 'queued' OR status = 'running')
         AND (lease_until IS NULL OR lease_until < $2)
       ORDER BY created_at, id LIMIT $4 FOR UPDATE SKIP LOCKED)
     RETURNING *`, [c, now.toISOString(),
      new Date(now.getTime() + LEASE_MS).toISOString(), limit]));
}

async function fail(tx: Db, deps: HandlerDeps, t: TranscriptRow,
  code: string): Promise<void> {
  await tx.query("UPDATE meeting_transcripts SET status = 'failed', " +
    "lease_until = NULL WHERE company_id = $1 AND id = $2",
  [t.company_id, t.id]);
  await jobAudit(tx, deps, t.company_id, "meeting.transcript-failed",
    t.meeting_id, { failureCode: code });
}

/** Consent checked again: a withdrawal since the request stops it. */
async function prepare(tx: Db, deps: HandlerDeps, t: TranscriptRow)
  : Promise<Work | null> {
  const [row] = await tx.query<RecordingRow>(
    "SELECT * FROM meeting_recordings WHERE company_id = $1 AND id = $2",
    [t.company_id, t.recording_id]);
  const r = toRow(row!);
  const consent = await meetingConsent(tx, t.company_id, t.meeting_id);
  if (missingFor("transcribe", r.participant_user_ids, consent).length > 0
    || r.status !== "stored" || r.erase_requested_at !== null) {
    await fail(tx, deps, t, "CONSENT_WITHDRAWN");
    return null;
  }
  return { t, r };
}

async function audio(tx: Db, deps: HandlerDeps, r: RecordingRow)
  : Promise<Uint8Array | null> {
  const sealed = await deps.blobs.get(r.blob_key!);
  if (sealed === null) return null;
  const [co] = await tx.query<{ dek_wrapped: string }>(
    "SELECT dek_wrapped FROM companies WHERE id = $1", [r.company_id]);
  return deps.keyring.companyKey(co!.dek_wrapped, r.company_id)
    .decryptBytes(audioAad(r.company_id, r.id), sealed);
}

const stored = (raw: TranscriptSegmentRaw[]): StoredSegment[] =>
  raw.map((s, index) => ({ index, startMs: Math.max(0, s.startMs),
    endMs: Math.max(0, s.endMs), label: s.speakerLabel ?? "Speaker ?",
    text: s.text, language: s.language }));

async function save(tx: Db, deps: HandlerDeps, t: TranscriptRow,
  raw: TranscriptSegmentRaw[]): Promise<void> {
  const s = await meetingSealer(tx, deps, t.company_id);
  const segs = stored(raw);
  await tx.query(
    `UPDATE meeting_transcripts SET status = 'done', segments_enc = $3,
       completed_at = $4, lease_until = NULL
     WHERE company_id = $1 AND id = $2 AND erase_requested_at IS NULL`,
    [t.company_id, t.id, s.seal("meeting_transcripts", "segments", t.id,
      JSON.stringify(segs)), deps.now().toISOString()]);
  await jobAudit(tx, deps, t.company_id, "meeting.transcript-completed",
    t.meeting_id, { segmentCount: segs.length });
}

async function runOne(t: In, deps: HandlerDeps, row: TranscriptRow,
  out: TranscribeResult): Promise<void> {
  const w = await t((tx) => prepare(tx, deps, row));
  if (w === null) {
    out.failed += 1;
    return;
  }
  const bytes = await t((tx) => audio(tx, deps, w.r));
  // Outside any transaction; transcript text is never logged.
  const res = bytes === null ? { status: "failed" as const,
    retryable: false, code: "AUDIO_MISSING" }
    : await deps.meetings.transcriber.transcribe({ bytes,
      contentType: w.r.content_type ?? "audio/ogg",
      languageHints: LANGUAGE_HINTS });
  if (res.status === "ok") {
    await t((tx) => save(tx, deps, row, res.segments));
    out.done += 1;
    return;
  }
  const last = res.status === "not-configured" || !res.retryable ||
    row.attempts >= MAX_ATTEMPTS;
  await t((tx) => last ? fail(tx, deps, row, res.status === "failed"
    ? "PROVIDER_FAILED" : "NOT_CONFIGURED")
    : tx.query("UPDATE meeting_transcripts SET status = 'queued', " +
      "lease_until = NULL WHERE company_id = $1 AND id = $2",
    [row.company_id, row.id]).then(() => undefined));
  out[last ? "failed" : "retried"] += 1;
}

/** `main.ts jobs`: transcribes what the organisers asked for. */
export async function runTranscriptions(enter: Enter, deps: HandlerDeps,
  limit = 3): Promise<TranscribeResult> {
  const out: TranscribeResult = { done: 0, failed: 0, retried: 0 };
  for (const c of await meetingCompanies(enter)) {
    const t = inTenant(enter, c);
    for (const row of await claim(t, deps, c, limit)) {
      await runOne(t, deps, row, out);
    }
  }
  return out;
}
