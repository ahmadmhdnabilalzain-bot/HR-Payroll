import type { RoomState } from "@payroll/contract";
import type { Db } from "../db/db";

/**
 * Whether a recording runs and the banner everyone sees. Task 5
 * replaces this with the recording table; until then nothing records.
 */
export async function recordingState(_tx: Db, _companyId: string,
  _meetingId: string)
  : Promise<Pick<RoomState, "recording" | "banner">> {
  return { recording: { active: false, startedAt: null }, banner: null };
}
