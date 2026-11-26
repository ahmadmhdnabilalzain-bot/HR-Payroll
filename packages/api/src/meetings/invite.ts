import { TextReply, type ReqCtx } from "../http/context";
import { requireAccess } from "./access";
import { meetingInviteIcs } from "./ics";
import { endsAt, meetingSealer } from "./view";

async function person(ctx: ReqCtx, id: string) {
  const [u] = await ctx.tx.query<{ display_name: string; email: string }>(
    "SELECT display_name, email FROM users WHERE id = $1", [id]);
  return { name: u?.display_name ?? "", email: u?.email ?? "" };
}

/** The caller's own invite (participants only; Ruling 26). */
export async function getMeetingInvite(ctx: ReqCtx, id: string)
  : Promise<TextReply> {
  const { meeting: m } = await requireAccess(ctx, id);
  const s = await meetingSealer(ctx.tx, ctx.deps, m.company_id);
  const base = ctx.deps.channels.publicAppBaseUrl ?? "";
  const ics = meetingInviteIcs({ id: m.id,
    title: s.open("meetings", "title", m.id, m.title_enc),
    startsAt: m.starts_at, endsAt: endsAt(m), sequence: m.sequence,
    status: m.status, recordingMode: m.recording_mode,
    organiser: await person(ctx, m.organiser_user_id),
    attendee: await person(ctx, ctx.user!.id),
    joinUrl: `${base}/meetings/${m.id}` }, ctx.deps.now());
  const method = m.status === "cancelled" ? "CANCEL" : "REQUEST";
  return new TextReply(ics, {
    "Content-Type": `text/calendar; charset=utf-8; method=${method}`,
    "Cache-Control": "private, no-store" });
}
