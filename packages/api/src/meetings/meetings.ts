import type {
  Meeting,
  MeetingCreate,
  MeetingListItem,
  MeetingQuery,
  MeetingSettingsBody,
  MeetingUpdate,
} from "@payroll/contract";
import { emitEvent } from "../channels/events";
import { eventCtx } from "../channels/notify";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { requireAccess, type MeetingRow } from "./access";
import { meetingAudit } from "./audit";
import { assertMeetingsOn } from "./gate";
import {
  assertMembers,
  currentInvitees,
  invitees,
  roleOf,
  upsertInvitee,
} from "./participants";
import { roomName } from "./room-name";
import { listItem, meetingSealer, meetingView } from "./view";

const PAST_GRACE_MS = 5 * 60_000;

export function assertNotPast(ctx: ReqCtx, startsAt: string): void {
  if (new Date(startsAt).getTime() < ctx.deps.now().getTime() -
    PAST_GRACE_MS) throw new ApiError("MEETING_IN_PAST");
}

export function assertModeAllowed(s: MeetingSettingsBody,
  mode: string | undefined): void {
  if (mode === "with-consent" && !s.recordingAllowed) {
    throw new ApiError("SETTING_DEPENDENCY", undefined,
      { field: "recordingAllowed" });
  }
}

export async function audit(ctx: ReqCtx, action: string, meetingId: string,
  data: Record<string, unknown> = {}): Promise<void> {
  await meetingAudit(ctx.tx, { companyId: ctx.tenant!.companyId,
    at: ctx.deps.now().toISOString(), actorUserId: ctx.user!.id, action,
    entityType: "meeting", entityId: meetingId, data: data as never });
}

async function insertMeeting(ctx: ReqCtx<MeetingCreate>, id: string,
  lobby: boolean): Promise<void> {
  const c = ctx.tenant!.companyId;
  const b = ctx.body;
  const s = await meetingSealer(ctx.tx, ctx.deps, c);
  await ctx.tx.query(
    `INSERT INTO meetings (id, company_id, organiser_user_id, title_enc,
       starts_at, duration_minutes, status, recording_mode, lobby,
       room_name, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, 'scheduled', $7, $8, $9, $10)`,
    [id, c, ctx.user!.id, s.seal("meetings", "title", id, b.title),
      b.startsAt, b.durationMinutes, b.recordingMode ?? "off", lobby,
      roomName(c, id), ctx.deps.now().toISOString()]);
  await ctx.tx.query(
    `INSERT INTO meeting_participants (company_id, meeting_id, user_id,
       role, status, admitted_at) VALUES ($1, $2, $3, 'host', 'admitted',
       NULL)`, [c, id, ctx.user!.id]);
}

/** Schedules a meeting; the organiser is its host (Task 2). */
export async function createMeeting(ctx: ReqCtx<MeetingCreate>)
  : Promise<Meeting> {
  const c = ctx.tenant!.companyId;
  const settings = await assertMeetingsOn(ctx.tx, ctx.deps, c);
  assertNotPast(ctx, ctx.body.startsAt);
  const inv = invitees(ctx.user!.id, ctx.body.participantUserIds);
  if (inv.length === 0) {
    throw new ApiError("VALIDATION_FAILED", undefined,
      { fields: ["participantUserIds"] });
  }
  await assertMembers(ctx.tx, c, inv);
  assertModeAllowed(settings, ctx.body.recordingMode);
  const id = ctx.deps.newId();
  await insertMeeting(ctx, id, ctx.body.lobby ?? settings.lobbyByDefault);
  for (const u of inv) {
    await upsertInvitee(ctx.tx, c, id, u, roleOf(ctx.body.cohostUserIds, u));
  }
  await audit(ctx, "meeting.created", id, { participantCount: inv.length + 1,
    recordingMode: ctx.body.recordingMode ?? "off" });
  await emitEvent(eventCtx(ctx), { type: "meeting.invited", meetingId: id,
    userIds: inv, organiserUserId: ctx.user!.id,
    startsAt: ctx.body.startsAt });
  return getMeeting(ctx, id);
}

export async function getMeeting(ctx: ReqCtx, id: string): Promise<Meeting> {
  const a = await requireAccess(ctx, id);
  return meetingView(ctx.tx, ctx.deps, a.meeting, a.role);
}

/** Organiser only, scheduled only (409 otherwise). */
export async function editable(ctx: ReqCtx, id: string)
  : Promise<MeetingRow> {
  const a = await requireAccess(ctx, id, { organiser: true, lock: true });
  if (a.meeting.status !== "scheduled") {
    throw new ApiError("MEETING_NOT_EDITABLE");
  }
  return a.meeting;
}

/** Cancels a scheduled meeting and tells every invitee. */
export async function cancelMeeting(ctx: ReqCtx, id: string)
  : Promise<Meeting> {
  const c = ctx.tenant!.companyId;
  const m = await editable(ctx, id);
  await ctx.tx.query(
    `UPDATE meetings SET status = 'cancelled', sequence = sequence + 1
     WHERE company_id = $1 AND id = $2`, [c, id]);
  await audit(ctx, "meeting.cancelled", id);
  await emitEvent(eventCtx(ctx), { type: "meeting.cancelled",
    meetingId: id, organiserUserId: m.organiser_user_id,
    startsAt: m.starts_at,
    userIds: await currentInvitees(ctx.tx, c, id, m.organiser_user_id) });
  return getMeeting(ctx, id);
}

/** Dubai midnight of a date as an instant (UTC+4). */
const dubaiStart = (d: string) => `${d}T00:00:00+04:00`;
const nextDay = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) +
  86_400_000).toISOString().slice(0, 10);

/** Meetings the caller organises or is in (not removed), by start. */
export async function listMeetings(ctx: ReqCtx<unknown, MeetingQuery>)
  : Promise<{ items: MeetingListItem[] }> {
  const c = ctx.tenant!.companyId;
  const q = ctx.query;
  const rows = await ctx.tx.query<MeetingRow & { n: number;
    my_role: string }>(
    `SELECT m.*, p.role AS my_role,
       (SELECT count(*)::int FROM meeting_participants x
        WHERE x.company_id = m.company_id AND x.meeting_id = m.id
          AND x.status <> 'removed') AS n
     FROM meetings m JOIN meeting_participants p
       ON p.company_id = m.company_id AND p.meeting_id = m.id
     WHERE m.company_id = $1 AND p.user_id = $2 AND p.status <> 'removed'
       AND ($3::timestamptz IS NULL OR m.starts_at >= $3)
       AND ($4::timestamptz IS NULL OR m.starts_at < $4)
       AND ($5::text IS NULL OR m.status = $5)
     ORDER BY m.starts_at, m.id`,
    [c, ctx.user!.id, q.from === undefined ? null : dubaiStart(q.from),
      q.to === undefined ? null : dubaiStart(nextDay(q.to)),
      q.status ?? null]);
  const s = await meetingSealer(ctx.tx, ctx.deps, c);
  return { items: rows.map((r) => listItem(s, r,
    r.organiser_user_id === ctx.user!.id ? "host"
      : r.my_role as "cohost" | "participant")) };
}
