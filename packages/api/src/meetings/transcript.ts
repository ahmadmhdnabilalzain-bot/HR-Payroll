import type { SpeakerMapUpdate, Transcript } from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { requireAccess, type Access } from "./access";
import { missingFor } from "./consent-rules";
import { assertMeetingsOn } from "./gate";
import { audit } from "./meetings";
import {
  meetingConsent,
  toRow,
  type RecordingRow,
} from "./recording-rows";
import {
  latestTranscript,
  transcriptView,
  type TranscriptRow,
} from "./transcript-rows";

async function storedRecording(ctx: ReqCtx, a: Access, recordingId: string)
  : Promise<RecordingRow> {
  const [r] = await ctx.tx.query<RecordingRow>(
    `SELECT * FROM meeting_recordings WHERE company_id = $1
     AND meeting_id = $2 AND id = $3 FOR UPDATE`,
    [a.meeting.company_id, a.meeting.id, recordingId]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  if (r.status !== "stored" || r.erase_requested_at !== null) {
    throw new ApiError("RECORDING_NOT_STORED");
  }
  return toRow(r);
}

/**
 * The organiser starts it (Ruling 15), only when every person in the
 * recording agreed to transcription; the job does the work.
 */
export async function requestTranscript(ctx: ReqCtx, id: string,
  recordingId: string): Promise<Transcript> {
  const a = await requireAccess(ctx, id, { organiser: true, lock: true });
  const c = a.meeting.company_id;
  const s = await assertMeetingsOn(ctx.tx, ctx.deps, c);
  if (!s.transcriptionAllowed) {
    throw new ApiError("SETTING_DEPENDENCY", undefined,
      { field: "transcriptionAllowed" });
  }
  if (!ctx.deps.meetings.transcriber.configured) {
    throw new ApiError("MEETING_PROVIDER_NOT_CONFIGURED", undefined,
      { provider: "transcription" });
  }
  const r = await storedRecording(ctx, a, recordingId);
  const missing = missingFor("transcribe", r.participant_user_ids,
    await meetingConsent(ctx.tx, c, id));
  if (missing.length > 0) {
    throw new ApiError("TRANSCRIPTION_CONSENT_MISSING", undefined,
      { count: String(missing.length) });
  }
  const [t] = await ctx.tx.query<TranscriptRow>(
    `INSERT INTO meeting_transcripts (id, company_id, meeting_id,
       recording_id, status, provider, speaker_map, created_by, created_at)
     VALUES ($1, $2, $3, $4, 'queued', $5, '{}', $6, $7)
     ON CONFLICT (recording_id) DO NOTHING RETURNING *`,
    [ctx.deps.newId(), c, id, recordingId,
      ctx.deps.meetings.transcriber.id, ctx.user!.id,
      ctx.deps.now().toISOString()]);
  if (t === undefined) throw new ApiError("TRANSCRIPT_EXISTS");
  await audit(ctx, "meeting.transcript-requested", id);
  return transcriptView(ctx.tx, ctx.deps, t);
}

/** The meeting's latest transcript (participants only). */
export async function getTranscript(ctx: ReqCtx, id: string)
  : Promise<Transcript> {
  const a = await requireAccess(ctx, id);
  const t = await latestTranscript(ctx.tx, a.meeting.company_id, id);
  if (t === null) throw new ApiError("NOT_FOUND");
  return transcriptView(ctx.tx, ctx.deps, t);
}

/** The only way a speaker becomes a person (Ruling 14). */
export async function putSpeakerMap(ctx: ReqCtx<SpeakerMapUpdate>,
  id: string): Promise<Transcript> {
  const a = await requireAccess(ctx, id, { organiser: true, lock: true });
  const c = a.meeting.company_id;
  const t = await latestTranscript(ctx.tx, c, id);
  if (t === null) throw new ApiError("NOT_FOUND");
  if (t.status !== "done") throw new ApiError("TRANSCRIPT_NOT_READY");
  const [r] = await ctx.tx.query<RecordingRow>(
    "SELECT * FROM meeting_recordings WHERE company_id = $1 AND id = $2",
    [c, t.recording_id]);
  const inRecording = toRow(r!).participant_user_ids;
  const map: Record<string, string | null> = { ...t.speaker_map };
  for (const m of ctx.body.map) {
    if (m.userId !== null && !inRecording.includes(m.userId)) {
      throw new ApiError("SPEAKER_NOT_PARTICIPANT");
    }
    map[m.label] = m.userId;
  }
  await ctx.tx.query("UPDATE meeting_transcripts SET speaker_map = $3 " +
    "WHERE company_id = $1 AND id = $2", [c, t.id, JSON.stringify(map)]);
  await audit(ctx, "meeting.speakers-mapped", id);
  return transcriptView(ctx.tx, ctx.deps, { ...t, speaker_map: map });
}
