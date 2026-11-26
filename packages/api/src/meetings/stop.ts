import type { StopReason } from "@payroll/contract";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { ApiError } from "../http/errors";
import type { MeetingRow } from "./access";
import { meetingAudit } from "./audit";
import { mediaError } from "./outcome";
import type { RecordingRow } from "./recording-rows";

export interface StopCtx {
  tx: Db;
  deps: HandlerDeps;
  actorUserId: string | null;
}

/**
 * Stops a running recording at the provider, then takes the banner
 * down. When the provider will not stop, the row stays active (the
 * banner stays true) and the caller gets the error to answer with.
 */
export async function stopActive(c: StopCtx, m: MeetingRow,
  r: RecordingRow, reason: StopReason): Promise<ApiError | null> {
  const media = c.deps.meetings.media;
  if (r.provider_recording_id !== null) {
    const err = mediaError(await media.stopRecording(
      r.provider_recording_id));
    if (err !== null) return err;
  }
  await c.tx.query(
    `UPDATE meeting_recordings SET status = 'stopping', stop_reason = $3
     WHERE company_id = $1 AND id = $2`, [m.company_id, r.id, reason]);
  await media.broadcast(m.room_name, { type: "recording-state",
    active: false });
  await meetingAudit(c.tx, { companyId: m.company_id,
    at: c.deps.now().toISOString(), actorUserId: c.actorUserId,
    action: "meeting.recording-stopped", entityType: "meeting",
    entityId: m.id, data: { stopReason: reason } });
  return null;
}
