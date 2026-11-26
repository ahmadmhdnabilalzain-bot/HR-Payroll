import type { RoomState } from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import { requireAccess, type Access } from "./access";
import { recordingState } from "./recording-state";
import { participantsOf } from "./view";

async function lobbyOf(ctx: ReqCtx, a: Access): Promise<RoomState["lobby"]> {
  if (a.role === "participant") return [];
  return ctx.tx.query<RoomState["lobby"][number]>(
    `SELECT p.user_id AS "userId", u.display_name AS "displayName",
       p.waiting_since AS since
     FROM meeting_participants p JOIN users u ON u.id = p.user_id
     WHERE p.company_id = $1 AND p.meeting_id = $2 AND p.status = 'waiting'
     ORDER BY p.waiting_since, p.user_id`,
    [a.meeting.company_id, a.meeting.id]);
}

/** The room as the caller sees it (the lobby for hosts only). */
export async function roomStateOf(ctx: ReqCtx, a: Access)
  : Promise<RoomState> {
  const m = a.meeting;
  const [me] = await ctx.tx.query<{ status: RoomState["me"]["status"] }>(
    `SELECT status FROM meeting_participants WHERE company_id = $1
     AND meeting_id = $2 AND user_id = $3`,
    [m.company_id, m.id, ctx.user!.id]);
  const [row] = await ctx.tx.query<{ status: RoomState["status"];
    locked: boolean }>("SELECT status, locked FROM meetings WHERE " +
    "company_id = $1 AND id = $2", [m.company_id, m.id]);
  const rec = await recordingState(ctx.tx, m.company_id, m.id);
  return { meetingId: m.id, status: row!.status, locked: row!.locked,
    recording: rec.recording, banner: rec.banner,
    me: { role: a.role, status: me?.status ?? a.status },
    participants: await participantsOf(ctx.tx, m.company_id, m.id),
    lobby: await lobbyOf(ctx, a) };
}

export async function getMeetingRoom(ctx: ReqCtx, id: string)
  : Promise<RoomState> {
  return roomStateOf(ctx, await requireAccess(ctx, id));
}
