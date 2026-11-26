import type { Meeting, MeetingUpdate } from "@payroll/contract";
import { emitEvent } from "../channels/events";
import { eventCtx } from "../channels/notify";
import type { ReqCtx } from "../http/context";
import type { MeetingRow } from "./access";
import { assertMeetingsOn } from "./gate";
import {
  assertModeAllowed,
  assertNotPast,
  audit,
  editable,
  getMeeting,
} from "./meetings";
import {
  assertMembers,
  currentInvitees,
  invitees,
  roleOf,
  upsertInvitee,
} from "./participants";
import { meetingSealer } from "./view";

interface Diff { added: string[]; removed: string[] }

/** Replaces the invitee list; returns who was added and removed. */
async function replaceInvitees(ctx: ReqCtx<MeetingUpdate>, m: MeetingRow)
  : Promise<Diff> {
  const c = ctx.tenant!.companyId;
  const b = ctx.body;
  const before = await currentInvitees(ctx.tx, c, m.id, m.organiser_user_id);
  if (b.participantUserIds === undefined) return { added: [], removed: [] };
  const after = invitees(m.organiser_user_id, b.participantUserIds);
  const added = after.filter((u) => !before.includes(u));
  const removed = before.filter((u) => !after.includes(u));
  await assertMembers(ctx.tx, c, added);
  for (const u of removed) {
    await ctx.tx.query(
      `UPDATE meeting_participants SET status = 'removed'
       WHERE company_id = $1 AND meeting_id = $2 AND user_id = $3`,
      [c, m.id, u]);
  }
  for (const u of after) {
    await upsertInvitee(ctx.tx, c, m.id, u, roleOf(b.cohostUserIds, u));
  }
  return { added, removed };
}

const COLUMNS: [keyof MeetingUpdate, string][] = [
  ["startsAt", "starts_at"], ["durationMinutes", "duration_minutes"],
  ["recordingMode", "recording_mode"], ["lobby", "lobby"],
];

async function writeFields(ctx: ReqCtx<MeetingUpdate>, m: MeetingRow)
  : Promise<string[]> {
  const c = ctx.tenant!.companyId;
  const b = ctx.body;
  const changed: string[] = [];
  if (b.title !== undefined) {
    const s = await meetingSealer(ctx.tx, ctx.deps, c);
    await ctx.tx.query("UPDATE meetings SET title_enc = $3 WHERE " +
      "company_id = $1 AND id = $2",
    [c, m.id, s.seal("meetings", "title", m.id, b.title)]);
    changed.push("title");
  }
  for (const [k, col] of COLUMNS) {
    if (b[k] === undefined) continue;
    await ctx.tx.query(`UPDATE meetings SET ${col} = $3 WHERE company_id =
      $1 AND id = $2`, [c, m.id, b[k]]);
    changed.push(k);
  }
  return changed;
}

/** Organiser only; scheduled only; the ICS sequence goes up by one. */
export async function updateMeeting(ctx: ReqCtx<MeetingUpdate>, id: string)
  : Promise<Meeting> {
  const c = ctx.tenant!.companyId;
  const m = await editable(ctx, id);
  const settings = await assertMeetingsOn(ctx.tx, ctx.deps, c);
  if (ctx.body.startsAt !== undefined) assertNotPast(ctx, ctx.body.startsAt);
  assertModeAllowed(settings, ctx.body.recordingMode);
  const diff = await replaceInvitees(ctx, m);
  const changed = await writeFields(ctx, m);
  if (ctx.body.participantUserIds !== undefined) {
    changed.push("participantUserIds");
  }
  await ctx.tx.query("UPDATE meetings SET sequence = sequence + 1 " +
    "WHERE company_id = $1 AND id = $2", [c, id]);
  await audit(ctx, "meeting.updated", id, { changed });
  const startsAt = ctx.body.startsAt ?? m.starts_at;
  const ev = { meetingId: id, organiserUserId: m.organiser_user_id,
    startsAt };
  if (diff.removed.length > 0) {
    await emitEvent(eventCtx(ctx), { type: "meeting.cancelled", ...ev,
      userIds: diff.removed });
  }
  if (diff.added.length > 0) {
    await emitEvent(eventCtx(ctx), { type: "meeting.invited", ...ev,
      userIds: diff.added });
  }
  return getMeeting(ctx, id);
}
