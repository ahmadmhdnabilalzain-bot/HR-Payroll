import type { RoomState } from "@payroll/contract";
import { Refuse, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { requireAccess, type Access } from "./access";
import { audit } from "./meetings";
import { mediaError } from "./outcome";
import { roomStateOf } from "./room";

/** Hook for Task 5: stop a running recording before the room closes. */
export type BeforeEnd = (ctx: ReqCtx, a: Access) => Promise<void>;

/**
 * Host or co-host: the meeting ends, everyone waiting is denied and
 * the room is closed at the provider. A provider failure is answered
 * 502 after the end is committed.
 */
export async function endMeeting(ctx: ReqCtx, id: string,
  before: BeforeEnd = async () => undefined)
  : Promise<RoomState | Refuse> {
  const a = await requireAccess(ctx, id, { host: true, lock: true });
  const m = a.meeting;
  if (m.status === "ended" || m.status === "cancelled") {
    throw new ApiError("MEETING_CLOSED");
  }
  await before(ctx, a);
  await ctx.tx.query(
    `UPDATE meetings SET status = 'ended', ended_at = $3
     WHERE company_id = $1 AND id = $2`,
    [m.company_id, id, ctx.deps.now().toISOString()]);
  await ctx.tx.query(
    `UPDATE meeting_participants SET status = 'denied'
     WHERE company_id = $1 AND meeting_id = $2 AND status = 'waiting'`,
    [m.company_id, id]);
  await audit(ctx, "meeting.ended", id);
  // A provider that is no longer configured has no room to close.
  const o = await ctx.deps.meetings.media.closeRoom(m.room_name);
  return o.status === "failed" ? new Refuse(mediaError(o)!)
    : roomStateOf(ctx, a);
}
