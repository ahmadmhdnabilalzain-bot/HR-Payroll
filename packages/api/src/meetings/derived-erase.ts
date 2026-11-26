import type { ConsentPurpose } from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import type { Access } from "./access";

/**
 * A withdrawal of `transcribe` erases the transcripts made from
 * recordings that include the person (Task 9's purge does it); the
 * job's own consent check stops one not yet run.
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
}
