import type { MeetingSummary } from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { requireAccess } from "./access";
import { missingFor } from "./consent-rules";
import { assertMeetingsOn } from "./gate";
import { audit } from "./meetings";
import { meetingConsent, toRow, type RecordingRow } from "./recording-rows";
import {
  latestSummary,
  summaryView,
  type SummaryRow,
} from "./summary-rows";
import { latestTranscript } from "./transcript-rows";

/**
 * The organiser asks for notes (Ruling 15) once the transcript is done
 * and every person in the recording agreed to summaries.
 */
export async function requestSummary(ctx: ReqCtx, id: string)
  : Promise<MeetingSummary> {
  const a = await requireAccess(ctx, id, { organiser: true, lock: true });
  const c = a.meeting.company_id;
  const s = await assertMeetingsOn(ctx.tx, ctx.deps, c);
  if (!s.summariesAllowed) {
    throw new ApiError("SETTING_DEPENDENCY", undefined,
      { field: "summariesAllowed" });
  }
  if (!ctx.deps.meetings.language.configured) {
    throw new ApiError("MEETING_PROVIDER_NOT_CONFIGURED", undefined,
      { provider: "language" });
  }
  const t = await latestTranscript(ctx.tx, c, id);
  if (t === null || t.status !== "done") {
    throw new ApiError("SUMMARY_NOT_READY");
  }
  const [r] = await ctx.tx.query<RecordingRow>(
    "SELECT * FROM meeting_recordings WHERE company_id = $1 AND id = $2",
    [c, t.recording_id]);
  const missing = missingFor("summarise", toRow(r!).participant_user_ids,
    await meetingConsent(ctx.tx, c, id));
  if (missing.length > 0) {
    throw new ApiError("SUMMARY_CONSENT_MISSING", undefined,
      { count: String(missing.length) });
  }
  const [row] = await ctx.tx.query<SummaryRow>(
    `INSERT INTO meeting_summaries (id, company_id, meeting_id,
       transcript_id, status, provider, created_by, created_at)
     VALUES ($1, $2, $3, $4, 'queued', $5, $6, $7)
     ON CONFLICT (transcript_id) DO NOTHING RETURNING *`,
    [ctx.deps.newId(), c, id, t.id, ctx.deps.meetings.language.id,
      ctx.user!.id, ctx.deps.now().toISOString()]);
  if (row === undefined) throw new ApiError("SUMMARY_EXISTS");
  await audit(ctx, "meeting.summary-requested", id);
  return summaryView(ctx.tx, ctx.deps, row);
}

/** Participants only: items in transcript order, each with its words. */
export async function getSummary(ctx: ReqCtx, id: string)
  : Promise<MeetingSummary> {
  const a = await requireAccess(ctx, id);
  const r = await latestSummary(ctx.tx, a.meeting.company_id, id);
  if (r === null) throw new ApiError("NOT_FOUND");
  return summaryView(ctx.tx, ctx.deps, r);
}
