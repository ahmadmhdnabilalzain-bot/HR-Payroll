import { describe, expect, it } from "vitest";
import { roomName } from "../src/meetings/room-name";
import type { MediaEvent } from "../src/meetings/ports";
import { meetingWorld } from "./helpers/meeting-world";

const HOOK = "/v1/media-webhooks/meetings";

async function post(w: Awaited<ReturnType<typeof meetingWorld>>,
  rawBody: string, authorization?: string) {
  const headers: Record<string, string> = {
    "content-type": "application/json" };
  if (authorization !== undefined) headers.authorization = authorization;
  const r = await w.ctx.app.request(HOOK, { method: "POST", headers,
    body: rawBody });
  return { status: r.status, text: await r.text() };
}

const send = (w: Awaited<ReturnType<typeof meetingWorld>>, e: MediaEvent) => {
  const signed = w.meet.media.event(e);
  return post(w, signed.rawBody, signed.authorization);
};

describe("media webhook", () => {
  it("webhook_signature_required", async () => {
    const w = await meetingWorld();
    const room = roomName(w.s.companyId, w.meetingId);
    const e: MediaEvent = { kind: "room-finished", eventId: "ev-1", room,
      at: w.start };
    const raw = JSON.stringify(e);
    const bad = await post(w, raw, "0".repeat(64));
    const none = await post(w, raw);
    expect(bad.status).toBe(401);
    expect(none.status).toBe(401);
    const strip = (t: string) => JSON.parse(t).error.code;
    expect(strip(bad.text)).toBe("MEDIA_WEBHOOK_INVALID");
    expect(strip(none.text)).toBe(strip(bad.text));
    expect(await w.rows("SELECT 1 FROM inbound_seen")).toEqual([]);
  });

  it("webhook_join_leave_and_replay", async () => {
    const w = await meetingWorld({ lobby: false });
    w.toStart();
    await w.as("manager", "POST", "join");
    const room = roomName(w.s.companyId, w.meetingId);
    const e: MediaEvent = { kind: "participant-joined", eventId: "ev-2",
      room, identity: w.s.manager.userId, at: w.start };
    expect((await send(w, e)).status).toBe(204);
    const at = () => w.rows<{ admitted_at: string | null }>(
      "SELECT admitted_at FROM meeting_participants WHERE user_id = $1",
      [w.s.manager.userId]);
    expect((await at())[0]!.admitted_at).toBe(w.start);
    expect((await send(w, { ...e, at: "2026-03-01T09:00:00.000Z" })).status)
      .toBe(204);
    expect((await at())[0]!.admitted_at).toBe(w.start);
    await send(w, { kind: "participant-left", eventId: "ev-3", room,
      identity: w.s.manager.userId, at: w.start });
    const left = await w.rows<{ left_at: string | null }>(
      "SELECT left_at FROM meeting_participants WHERE user_id = $1",
      [w.s.manager.userId]);
    expect(left[0]!.left_at).toBe(w.start);
  });

  it("webhook_unexpected_participant", async () => {
    const w = await meetingWorld();
    w.toStart();
    await w.as("manager", "POST", "join");
    await w.as("employee", "POST", "join");
    const room = roomName(w.s.companyId, w.meetingId);
    await send(w, { kind: "participant-joined", eventId: "ev-4", room,
      identity: w.s.employee.userId, at: w.start });
    const rm = w.meet.media.calls.filter((c) =>
      c.method === "removeParticipant");
    expect(rm.map((c) => c.args[1])).toEqual([w.s.employee.userId]);
    expect(await w.actions("meeting.unexpected-participant")).toEqual([
      { data: { targetUserId: w.s.employee.userId } }]);
  });

  it("webhook_room_finished_and_unknown_room", async () => {
    const w = await meetingWorld();
    w.toStart();
    await w.as("manager", "POST", "join");
    const room = roomName(w.s.companyId, w.meetingId);
    await send(w, { kind: "room-finished", eventId: "ev-5", room,
      at: w.start });
    expect((await w.as("manager", "GET", "")).body.status).toBe("ended");
    const other = roomName(w.s.companyId,
      "00000000-0000-4000-8000-00000000dead");
    expect((await send(w, { kind: "room-finished", eventId: "ev-6",
      room: other, at: w.start })).status).toBe(204);
    expect((await send(w, { kind: "room-finished", eventId: "ev-7",
      room: "not-ours", at: w.start })).status).toBe(204);
    const seen = await w.rows<{ message_id: string }>(
      "SELECT message_id FROM inbound_seen ORDER BY message_id");
    expect(seen.map((x) => x.message_id)).toEqual(["ev-5"]);
  });
});
