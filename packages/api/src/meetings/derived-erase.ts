import type { ConsentPurpose } from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import type { Access } from "./access";

/**
 * A withdrawal of `transcribe` erases the transcripts made from
 * recordings that include the person, and of `summarise` the notes
 * made from them (Task 9's purge does it); the jobs' own consent
 * checks stop work not yet run.
 */
export async function eraseDerived(ctx: ReqCtx, a: Access,
  withdrawn: ConsentPurpose[]): Promise<void> {
  const args = [a.meeting.company_id, a.meeting.id, ctx.user!.id,
    ctx.deps.now().toISOString()];
  if (withdrawn.includes("transcribe")) {
    await ctx.tx.query(
      `UPDATE meeting_transcripts t SET status = 'erasing',
         erase_requested_at = coalesce(t.erase_requested_at, $4)
       FROM meeting_recordings r
       WHERE t.company_id = $1 AND t.meeting_id = $2
         AND r.company_id = t.company_id AND r.id = t.recording_id
         AND $3::uuid = ANY (r.participant_user_ids)
         AND t.status <> 'purged'`, args);
  }
  if (withdrawn.includes("transcribe") || withdrawn.includes("summarise")) {
    await ctx.tx.query(
      `UPDATE meeting_summaries s SET status = 'erasing',
         erase_requested_at = coalesce(s.erase_requested_at, $4)
       FROM meeting_transcripts t, meeting_recordings r
       WHERE s.company_id = $1 AND s.meeting_id = $2
         AND t.company_id = s.company_id AND t.id = s.transcript_id
         AND r.company_id = t.company_id AND r.id = t.recording_id
         AND $3::uuid = ANY (r.participant_user_ids)
         AND s.status <> 'purged'`, args);
  }
}
