import { RECORDING_BANNER, type RoomState } from "@payroll/contract";
import type { Db } from "../db/db";

/**
 * Whether a recording is starting or running, and the banner everyone
 * in the room sees while it does (Ruling 13).
 */
export async function recordingState(tx: Db, companyId: string,
  meetingId: string)
  : Promise<Pick<RoomState, "recording" | "banner">> {
  const [r] = await tx.query<{ started_at: string }>(
    `SELECT started_at FROM meeting_recordings WHERE company_id = $1
     AND meeting_id = $2 AND status IN ('starting', 'active')`,
    [companyId, meetingId]);
  if (r === undefined) {
    return { recording: { active: false, startedAt: null }, banner: null };
  }
  return { recording: { active: true, startedAt: r.started_at },
    banner: { ...RECORDING_BANNER } };
}
