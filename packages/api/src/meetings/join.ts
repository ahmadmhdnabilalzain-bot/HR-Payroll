import type { JoinResult } from "@payroll/contract";
import { MEETING_LIMITS } from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { requireAccess, type Access } from "./access";
import { audit } from "./meetings";
import { assertMeetingsOn } from "./gate";
import { grantFor, joinWindow } from "./grants";
import { mustOk } from "./outcome";
import { addToActive } from "./recording-rows";
import { endsAt } from "./view";

const WAIT_LOBBY: JoinResult = { state: "waiting", reason: "lobby" };

/** Hook for Task 5: may this person enter the room now? */
export type AdmissionCheck = (ctx: ReqCtx, a: Access) =>
  Promise<JoinResult | null>;

function checkWindow(ctx: ReqCtx, a: Access): void {
  const m = a.meeting;
  const w = joinWindow(Date.parse(m.starts_at), Date.parse(endsAt(m)));
  const now = ctx.deps.now().getTime();
  if (m.status === "cancelled" || m.status === "ended" ||
    now > w.closesMs) throw new ApiError("MEETING_CLOSED");
  if (now < w.opensMs) {
    throw new ApiError("MEETING_NOT_OPEN", undefined,
      { opensAt: new Date(w.opensMs).toISOString() });
  }
  if (a.status === "removed") throw new ApiError("PARTICIPANT_REMOVED");
}

async function setStatus(ctx: ReqCtx, a: Access, status: string,
  col: "waiting_since" | "admitted_at" | null): Promise<void> {
  await ctx.tx.query(
    `UPDATE meeting_participants SET status = $4
       ${col === null ? "" : `, ${col} = $5`}
     WHERE company_id = $1 AND meeting_id = $2 AND user_id = $3`,
    [a.meeting.company_id, a.meeting.id, ctx.user!.id, status,
      ...(col === null ? [] : [ctx.deps.now().toISOString()])]);
}

/** The room exists once per meeting; the first entry makes it live. */
async function ensureRoom(ctx: ReqCtx, a: Access): Promise<void> {
  if (a.meeting.status !== "scheduled") return;
  mustOk(await ctx.deps.meetings.media.createRoom({
    room: a.meeting.room_name,
    maxParticipants: MEETING_LIMITS.maxParticipants,
    emptyTimeoutSeconds: MEETING_LIMITS.closeGraceMinutes * 60 }));
  await ctx.tx.query("UPDATE meetings SET status = 'live' WHERE " +
    "company_id = $1 AND id = $2", [a.meeting.company_id, a.meeting.id]);
}

async function admitted(ctx: ReqCtx, a: Access): Promise<JoinResult> {
  await ensureRoom(ctx, a);
  const now = ctx.deps.now();
  const [u] = await ctx.tx.query<{ display_name: string }>(
    "SELECT display_name FROM users WHERE id = $1", [ctx.user!.id]);
  const g = grantFor({ room: a.meeting.room_name, userId: ctx.user!.id,
    displayName: u?.display_name ?? "", role: a.role, nowMs: now.getTime(),
    meetingEndMs: Date.parse(endsAt(a.meeting)) });
  const token = ctx.deps.meetings.media.mintJoinToken(g, now);
  const expiresAt = new Date(now.getTime() + g.ttlSeconds * 1000)
    .toISOString();
  if (a.status !== "admitted") await setStatus(ctx, a, "admitted", null);
  // Only reached past the consent check: they joined with consent.
  await addToActive(ctx.tx, a.meeting.company_id, a.meeting.id,
    ctx.user!.id);
  await ctx.tx.query(
    `INSERT INTO meeting_joins (id, company_id, meeting_id, user_id, role,
       issued_at, expires_at) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [ctx.deps.newId(), a.meeting.company_id, a.meeting.id, ctx.user!.id,
      a.role, now.toISOString(), expiresAt]);
  await audit(ctx, "meeting.joined", a.meeting.id, { meetingRole: a.role });
  return { state: "admitted", serverUrl: ctx.deps.meetings.media.serverUrl,
    token, expiresAt, role: a.role };
}

async function toLobby(ctx: ReqCtx, a: Access): Promise<JoinResult> {
  if (a.status !== "waiting") await setStatus(ctx, a, "waiting",
    "waiting_since");
  return WAIT_LOBBY;
}

/**
 * Task 3 order: gate, access (404), window, removed (403); hosts and
 * people already admitted get a token; otherwise locked (409), the
 * admission check (Task 5), the lobby, or straight in.
 */
export async function joinMeeting(ctx: ReqCtx, id: string,
  check: AdmissionCheck = async () => null): Promise<JoinResult> {
  await assertMeetingsOn(ctx.tx, ctx.deps, ctx.tenant!.companyId);
  const a = await requireAccess(ctx, id, { notRemoved: false, lock: true });
  checkWindow(ctx, a);
  const blocked = await check(ctx, a);
  if (a.role !== "participant" || a.status === "admitted") {
    return blocked ?? admitted(ctx, a);
  }
  if (a.meeting.locked) throw new ApiError("MEETING_LOCKED");
  if (blocked !== null) {
    await toLobby(ctx, a);
    return blocked;
  }
  // Someone a host denied goes back to the lobby, never straight in.
  return a.meeting.lobby || a.status === "denied" ? toLobby(ctx, a)
    : admitted(ctx, a);
}
