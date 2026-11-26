import { createHash } from "node:crypto";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { Enter } from "../http/context";
import { inTenant, jobAudit, meetingCompanies } from "./jobs-common";
import { toRow, type RecordingRow } from "./recording-rows";

/** Product defaults: lease while fetching, attempts before `failed`. */
const LEASE_MS = 300_000;
const MAX_ATTEMPTS = 5;

export const recordingKey = (c: string, id: string) =>
  `${c}/meetings/${id}`;
export const audioAad = (c: string, id: string) =>
  `${c}:meeting_recordings:audio:${id}`;

type In = <T>(fn: (tx: Db) => Promise<T>) => Promise<T>;
export interface CollectResult { stored: number; failed: number;
  erased: number }

async function claim(t: In, deps: HandlerDeps, c: string, limit: number)
  : Promise<RecordingRow[]> {
  const now = deps.now();
  return t(async (tx) => (await tx.query<RecordingRow>(
    `UPDATE meeting_recordings SET attempts = attempts + 1, lease_until = $3
     WHERE company_id = $1 AND id IN (SELECT id FROM meeting_recordings
       WHERE company_id = $1 AND status = 'stopping'
         AND stopped_at IS NOT NULL AND erase_requested_at IS NULL
         AND (lease_until IS NULL OR lease_until < $2)
       ORDER BY stopped_at, id LIMIT $4 FOR UPDATE SKIP LOCKED)
     RETURNING *`, [c, now.toISOString(),
      new Date(now.getTime() + LEASE_MS).toISOString(), limit]))
    .map(toRow));
}

async function giveUp(t: In, deps: HandlerDeps, r: RecordingRow)
  : Promise<boolean> {
  if (r.attempts < MAX_ATTEMPTS) return false;
  await t(async (tx) => {
    await tx.query("UPDATE meeting_recordings SET status = 'failed' " +
      "WHERE company_id = $1 AND id = $2", [r.company_id, r.id]);
    await jobAudit(tx, deps, r.company_id, "meeting.recording-failed",
      r.meeting_id, { failureCode: "ATTEMPTS_EXHAUSTED" });
  });
  return true;
}

/** Stores the sealed audio unless an erase was asked meanwhile. */
async function record(t: In, deps: HandlerDeps, r: RecordingRow,
  plain: Uint8Array, contentType: string): Promise<boolean> {
  return t(async (tx) => {
    const [cur] = await tx.query<{ erase_requested_at: string | null }>(
      "SELECT erase_requested_at FROM meeting_recordings WHERE " +
      "company_id = $1 AND id = $2 FOR UPDATE", [r.company_id, r.id]);
    if (cur?.erase_requested_at !== null) return false;
    const secs = Math.max(0, Math.round((Date.parse(r.stopped_at!) -
      Date.parse(r.started_at)) / 1000));
    await tx.query(
      `UPDATE meeting_recordings SET status = 'stored', blob_key = $3,
         content_type = $4, bytes = $5, sha256 = $6, duration_seconds = $7,
         lease_until = NULL WHERE company_id = $1 AND id = $2`,
      [r.company_id, r.id, recordingKey(r.company_id, r.id), contentType,
        plain.length, createHash("sha256").update(plain).digest("hex"),
        secs]);
    await jobAudit(tx, deps, r.company_id, "meeting.recording-stored",
      r.meeting_id, { audioBytes: plain.length });
    return true;
  });
}

/** Erased at the provider once we hold it (PDPL Art 8(4)). */
async function deleteAtProvider(t: In, deps: HandlerDeps,
  r: RecordingRow): Promise<boolean> {
  const o = await deps.meetings.media.deleteRecording(
    r.provider_recording_id!);
  if (o.status !== "ok") return false;
  await t((tx) => tx.query("UPDATE meeting_recordings SET " +
    "provider_deleted_at = $3 WHERE company_id = $1 AND id = $2",
  [r.company_id, r.id, deps.now().toISOString()]));
  return true;
}

async function collectOne(t: In, deps: HandlerDeps, r: RecordingRow,
  out: CollectResult): Promise<void> {
  // Outside any transaction: the provider call holds no connection.
  const f = await deps.meetings.media.fetchRecording(
    r.provider_recording_id!);
  if (f.status !== "ok") {
    if (await giveUp(t, deps, r)) out.failed += 1;
    return;
  }
  const key = recordingKey(r.company_id, r.id);
  const sealed = await t((tx) => sealBytes(tx, deps, r, f.bytes));
  await deps.blobs.delete(key);
  await deps.blobs.put(key, sealed);
  if (!await record(t, deps, r, f.bytes, f.contentType)) {
    await deps.blobs.delete(key);
    return;
  }
  out.stored += 1;
  await deleteAtProvider(t, deps, r);
}

async function sealBytes(tx: Db, deps: HandlerDeps, r: RecordingRow,
  plain: Uint8Array): Promise<Uint8Array> {
  const [co] = await tx.query<{ dek_wrapped: string }>(
    "SELECT dek_wrapped FROM companies WHERE id = $1", [r.company_id]);
  return deps.keyring.companyKey(co!.dek_wrapped, r.company_id)
    .encryptBytes(audioAad(r.company_id, r.id), plain);
}

/** Rows to erase are never fetched: the provider copy goes first. */
async function eraseAtProvider(t: In, deps: HandlerDeps, c: string)
  : Promise<number> {
  const rows = await t(async (tx) => (await tx.query<RecordingRow>(
    `SELECT * FROM meeting_recordings WHERE company_id = $1
     AND erase_requested_at IS NOT NULL AND provider_deleted_at IS NULL
     AND provider_recording_id IS NOT NULL
     AND status NOT IN ('starting', 'active', 'purged')
     ORDER BY erase_requested_at, id LIMIT 20`, [c])).map(toRow));
  let n = 0;
  for (const r of rows) if (await deleteAtProvider(t, deps, r)) n += 1;
  return n;
}

/**
 * `main.ts jobs`: copies finished recordings from the provider into
 * the encrypted blob store, then erases them at the provider.
 */
export async function collectRecordings(enter: Enter, deps: HandlerDeps,
  limit = 5): Promise<CollectResult> {
  const out: CollectResult = { stored: 0, failed: 0, erased: 0 };
  for (const c of await meetingCompanies(enter)) {
    const t = inTenant(enter, c);
    out.erased += await eraseAtProvider(t, deps, c);
    for (const r of await claim(t, deps, c, limit)) {
      await collectOne(t, deps, r, out);
    }
  }
  return out;
}
