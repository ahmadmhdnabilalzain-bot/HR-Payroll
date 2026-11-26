import { markSeen } from "../channels/seen";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { meetingAudit } from "./audit";
import type { MediaEvent } from "./ports";
import { parseRoomName } from "./room-name";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

type RoomEvent = Exclude<MediaEvent, { kind: "other" }>;
type PersonEvent = Extract<MediaEvent, { identity: string }>;

/** Hook for Task 5 (`recording-ended`). */
export type RecordingEnded = (tx: Db, deps: HandlerDeps, c: string,
  meetingId: string, e: Extract<MediaEvent, { kind: "recording-ended" }>)
  => Promise<void>;

interface Hook { tx: Db; deps: HandlerDeps; c: string; meetingId: string }

async function joined(h: Hook, e: PersonEvent, room: string)
  : Promise<void> {
  const [p] = UUID.test(e.identity) ? await h.tx.query<{ status: string }>(
    `SELECT status FROM meeting_participants WHERE company_id = $1
     AND meeting_id = $2 AND user_id = $3`, [h.c, h.meetingId, e.identity])
    : [];
  if (p?.status === "admitted") {
    await h.tx.query(
      `UPDATE meeting_participants SET admitted_at = $4 WHERE
       company_id = $1 AND meeting_id = $2 AND user_id = $3`,
      [h.c, h.meetingId, e.identity, e.at]);
    return;
  }
  // Someone in the room who is not admitted here: out again (Ruling 11).
  await h.deps.meetings.media.removeParticipant(room, e.identity);
  await meetingAudit(h.tx, { companyId: h.c,
    at: h.deps.now().toISOString(), actorUserId: null,
    action: "meeting.unexpected-participant", entityType: "meeting",
    entityId: h.meetingId,
    data: p === undefined ? {} : { targetUserId: e.identity } });
}

async function apply(h: Hook, e: RoomEvent, onEnded: RecordingEnded)
  : Promise<void> {
  if (e.kind === "participant-joined" || e.kind === "participant-left") {
    if (e.kind === "participant-joined") return joined(h, e, e.room);
    if (!UUID.test(e.identity)) return;
    await h.tx.query(
      `UPDATE meeting_participants SET left_at = $4 WHERE company_id = $1
       AND meeting_id = $2 AND user_id = $3`,
      [h.c, h.meetingId, e.identity, e.at]);
    return;
  }
  if (e.kind === "room-finished") {
    await h.tx.query(
      `UPDATE meetings SET status = 'ended', ended_at = $3
       WHERE company_id = $1 AND id = $2 AND status = 'live'`,
      [h.c, h.meetingId, e.at]);
    return;
  }
  if (e.kind === "recording-ended") {
    await onEnded(h.tx, h.deps, h.c, h.meetingId, e);
  }
}

/**
 * POST /v1/media-webhooks/meetings (public). One answer for a bad or
 * missing signature; unknown rooms and replays are ignored (204).
 */
export async function handleMediaWebhook(ctx: ReqCtx,
  onEnded: RecordingEnded = async () => undefined): Promise<null> {
  const media = ctx.deps.meetings.media;
  const raw = ctx.rawBody ?? "";
  if (!media.verifyWebhook(raw, ctx.rawHeader?.("authorization"))) {
    throw new ApiError("MEDIA_WEBHOOK_INVALID");
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return null;
  }
  const e = media.parseWebhook(json);
  if (e.kind === "other") return null;
  const r = parseRoomName(e.room);
  if (r === null) return null;
  await ctx.enter({ companyId: r.companyId, userId: null }, async (tx) => {
    const [m] = await tx.query("SELECT 1 FROM meetings WHERE company_id = " +
      "$1 AND id = $2", [r.companyId, r.meetingId]);
    if (m === undefined) return;
    if (!await markSeen(tx, r.companyId, media.id, e.eventId,
      ctx.deps.now())) return;
    await apply({ tx, deps: ctx.deps, c: r.companyId,
      meetingId: r.meetingId }, e, onEnded);
  });
  return null;
}
