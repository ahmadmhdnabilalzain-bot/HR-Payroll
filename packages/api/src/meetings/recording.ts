import type { Recording } from "@payroll/contract";
import { Refuse, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { requireAccess, type Access } from "./access";
import { canStartRecording } from "./consent-rules";
import { assertMeetingsOn } from "./gate";
import { audit } from "./meetings";
import { mediaError } from "./outcome";
import {
  activeRecording,
  admittedIds,
  meetingConsent,
  recordingsOf,
  recordingView,
  toRow,
  type RecordingRow,
} from "./recording-rows";
import { stopActive } from "./stop";

async function checkStart(ctx: ReqCtx, a: Access): Promise<string[]> {
  const c = a.meeting.company_id;
  const s = await assertMeetingsOn(ctx.tx, ctx.deps, c);
  if (!s.recordingAllowed) {
    throw new ApiError("SETTING_DEPENDENCY", undefined,
      { field: "recordingAllowed" });
  }
  if (s.retentionDays === null) throw new ApiError("RETENTION_REQUIRED");
  if (!ctx.deps.meetings.media.recordingSupported) {
    throw new ApiError("MEETING_PROVIDER_NOT_CONFIGURED", undefined,
      { provider: "recording" });
  }
  if (a.meeting.status !== "live") throw new ApiError("MEETING_NOT_OPEN");
  const admitted = await admittedIds(ctx.tx, c, a.meeting.id);
  const ok = canStartRecording({ mode: a.meeting.recording_mode,
    admittedUserIds: admitted,
    consent: await meetingConsent(ctx.tx, c, a.meeting.id) });
  if (!ok.ok) {
    // A count only: who said no is never shown (Ruling 3).
    throw new ApiError(ok.code, undefined, ok.code === "RECORDING_MODE_OFF"
      ? undefined : { count: String(ok.missing.length) });
  }
  if (await activeRecording(ctx.tx, c, a.meeting.id) !== null) {
    throw new ApiError("RECORDING_ACTIVE");
  }
  return admitted;
}

async function setStatus(ctx: ReqCtx, r: { company_id: string;
  id: string }, status: string, providerId: string | null = null) {
  await ctx.tx.query(
    `UPDATE meeting_recordings SET status = $3,
       provider_recording_id = coalesce($4, provider_recording_id)
     WHERE company_id = $1 AND id = $2`,
    [r.company_id, r.id, status, providerId]);
}

async function insertStarting(ctx: ReqCtx, a: Access, admitted: string[])
  : Promise<RecordingRow> {
  const [r] = await ctx.tx.query<RecordingRow>(
    `INSERT INTO meeting_recordings (id, company_id, meeting_id, provider,
       status, started_by, started_at, participant_user_ids)
     VALUES ($1, $2, $3, $4, 'starting', $5, $6, $7::uuid[]) RETURNING *`,
    [ctx.deps.newId(), a.meeting.company_id, a.meeting.id,
      ctx.deps.meetings.media.id, ctx.user!.id,
      ctx.deps.now().toISOString(), `{${admitted.join(",")}}`]);
  return toRow(r!);
}

async function fail(ctx: ReqCtx, a: Access, r: RecordingRow,
  err: ApiError): Promise<Refuse> {
  await setStatus(ctx, r, "failed");
  await ctx.deps.meetings.media.broadcast(a.meeting.room_name,
    { type: "recording-state", active: false });
  await audit(ctx, "meeting.recording-stopped", a.meeting.id,
    { stopReason: "provider" });
  return new Refuse(err);
}

/**
 * Host or co-host. Every admitted person must have agreed; the banner
 * goes out before the provider starts (Ruling 13). Every write is made
 * before the provider records, so nothing rolls back after it starts.
 */
export async function startRecording(ctx: ReqCtx, id: string)
  : Promise<Recording | Refuse> {
  const a = await requireAccess(ctx, id, { host: true, lock: true });
  const admitted = await checkStart(ctx, a);
  const r = await insertStarting(ctx, a, admitted);
  await audit(ctx, "meeting.recording-started", id,
    { participantCount: admitted.length });
  const media = ctx.deps.meetings.media;
  const banner = mediaError(await media.broadcast(a.meeting.room_name,
    { type: "recording-state", active: true }));
  if (banner !== null) return fail(ctx, a, r, banner);
  const s = await media.startAudioRecording(a.meeting.room_name);
  if (s.status !== "ok") return fail(ctx, a, r, mediaError(s)!);
  await setStatus(ctx, r, "active", s.providerRecordingId);
  return recordingView({ ...r, status: "active",
    provider_recording_id: s.providerRecordingId });
}

/** Host or co-host stops the running recording. */
export async function stopRecording(ctx: ReqCtx, id: string)
  : Promise<Recording | Refuse> {
  const a = await requireAccess(ctx, id, { host: true, lock: true });
  const r = await activeRecording(ctx.tx, a.meeting.company_id, id);
  if (r === null) throw new ApiError("RECORDING_NOT_ACTIVE");
  const err = await stopActive({ tx: ctx.tx, deps: ctx.deps,
    actorUserId: ctx.user!.id }, a.meeting, r, "host");
  if (err !== null) return new Refuse(err);
  return recordingView({ ...r, status: "stopping", stop_reason: "host" });
}

export async function listRecordings(ctx: ReqCtx, id: string)
  : Promise<{ items: Recording[] }> {
  const a = await requireAccess(ctx, id);
  const rows = await recordingsOf(ctx.tx, a.meeting.company_id, id);
  return { items: rows.map(recordingView) };
}
