import type { ParticipantStatus, RoomState } from "@payroll/contract";
import { Refuse, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { requireAccess, type Access } from "./access";
import { audit } from "./meetings";
import { mediaError } from "./outcome";
import type { MediaOutcome, MeetingRole } from "./ports";
import { roomStateOf } from "./room";
import { addToActive } from "./recording-rows";

interface Target { userId: string; role: MeetingRole;
  status: ParticipantStatus }

async function target(ctx: ReqCtx, a: Access, userId: string)
  : Promise<Target> {
  const [t] = await ctx.tx.query<Target>(
    `SELECT user_id AS "userId", role, status FROM meeting_participants
     WHERE company_id = $1 AND meeting_id = $2 AND user_id = $3`,
    [a.meeting.company_id, a.meeting.id, userId]);
  if (t === undefined) throw new ApiError("NOT_FOUND");
  return t;
}

/** The host is never acted on; a co-host cannot act on a co-host. */
function protect(a: Access, t: Target): void {
  if (t.role === "host" || t.userId === a.meeting.organiser_user_id ||
    (a.role === "cohost" && t.role === "cohost")) {
    throw new ApiError("CANNOT_ACT_ON_HOST");
  }
}

const host = (ctx: ReqCtx, id: string) =>
  requireAccess(ctx, id, { host: true, lock: true });

async function setTarget(ctx: ReqCtx, a: Access, userId: string,
  status: ParticipantStatus): Promise<void> {
  await ctx.tx.query(
    `UPDATE meeting_participants SET status = $4 WHERE company_id = $1
     AND meeting_id = $2 AND user_id = $3`,
    [a.meeting.company_id, a.meeting.id, userId, status]);
}

/** Room state, or commit and answer 502 when the provider failed. */
async function reply(ctx: ReqCtx, a: Access, o: MediaOutcome[] = [])
  : Promise<RoomState | Refuse> {
  const err = o.map(mediaError).find((e) => e !== null);
  return err ? new Refuse(err) : roomStateOf(ctx, a);
}

/** Admit hook for Task 5 (a person without consent while recording). */
export type AdmitCheck = (ctx: ReqCtx, a: Access, userId: string) =>
  Promise<void>;

export async function admit(ctx: ReqCtx, id: string, userId: string,
  check: AdmitCheck = async () => undefined) {
  const a = await host(ctx, id);
  const t = await target(ctx, a, userId);
  if (t.status !== "waiting") throw new ApiError("PARTICIPANT_NOT_WAITING");
  await check(ctx, a, userId);
  await setTarget(ctx, a, userId, "admitted");
  await addToActive(ctx.tx, a.meeting.company_id, id, userId);
  await audit(ctx, "meeting.admitted", id, { targetUserId: userId });
  return reply(ctx, a);
}

export async function deny(ctx: ReqCtx, id: string, userId: string) {
  const a = await host(ctx, id);
  const t = await target(ctx, a, userId);
  if (t.status !== "waiting") throw new ApiError("PARTICIPANT_NOT_WAITING");
  await setTarget(ctx, a, userId, "denied");
  await audit(ctx, "meeting.denied", id, { targetUserId: userId });
  return reply(ctx, a);
}

/** Disconnects them; `join` refuses new tokens (Ruling 11). */
export async function remove(ctx: ReqCtx, id: string, userId: string) {
  const a = await host(ctx, id);
  protect(a, await target(ctx, a, userId));
  await setTarget(ctx, a, userId, "removed");
  await audit(ctx, "meeting.removed", id, { targetUserId: userId });
  const o = await ctx.deps.meetings.media.removeParticipant(
    a.meeting.room_name, userId);
  return reply(ctx, a, [o]);
}

export async function mute(ctx: ReqCtx, id: string, userId: string) {
  const a = await host(ctx, id);
  protect(a, await target(ctx, a, userId));
  await audit(ctx, "meeting.muted", id, { targetUserId: userId });
  const o = await ctx.deps.meetings.media.muteParticipant(
    a.meeting.room_name, userId);
  return reply(ctx, a, [o]);
}

/** Every admitted person but the host and the caller. */
export async function muteAll(ctx: ReqCtx, id: string) {
  const a = await host(ctx, id);
  const rows = await ctx.tx.query<{ user_id: string }>(
    `SELECT user_id FROM meeting_participants WHERE company_id = $1
     AND meeting_id = $2 AND status = 'admitted' AND role <> 'host'
     AND user_id <> $3 ORDER BY user_id`,
    [a.meeting.company_id, id, ctx.user!.id]);
  await audit(ctx, "meeting.muted", id);
  const out: MediaOutcome[] = [];
  for (const r of rows) {
    out.push(await ctx.deps.meetings.media.muteParticipant(
      a.meeting.room_name, r.user_id));
  }
  return reply(ctx, a, out);
}

export async function lock(ctx: ReqCtx<{ locked: boolean }>, id: string) {
  const a = await host(ctx, id);
  await ctx.tx.query("UPDATE meetings SET locked = $3 WHERE company_id = " +
    "$1 AND id = $2", [a.meeting.company_id, id, ctx.body.locked]);
  await audit(ctx, "meeting.locked", id);
  return reply(ctx, a);
}

/** Leaving is the caller's own status; anyone in the meeting may. */
export async function leave(ctx: ReqCtx, id: string) {
  const a = await requireAccess(ctx, id, { lock: true });
  await ctx.tx.query(
    `UPDATE meeting_participants SET status = 'left', left_at = $4
     WHERE company_id = $1 AND meeting_id = $2 AND user_id = $3`,
    [a.meeting.company_id, id, ctx.user!.id,
      ctx.deps.now().toISOString()]);
  return roomStateOf(ctx, a);
}
