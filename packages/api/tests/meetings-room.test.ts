import { describe, expect, it } from "vitest";
import { meetingWorld } from "./helpers/meeting-world";

const MIN = 60_000;

describe("meeting room", () => {
  it("host_joins_directly", async () => {
    const w = await meetingWorld();
    w.toStart();
    const r = await w.as("manager", "POST", "join");
    expect(r.status, r.text).toBe(200);
    expect(r.body.state).toBe("admitted");
    expect(r.body.serverUrl).toBe("wss://media.example.test");
    expect(w.meet.media.decodeToken(r.body.token).roomAdmin).toBe(true);
    await w.as("manager", "POST", "join");
    expect(w.meet.media.methods().filter((m) => m === "createRoom").length)
      .toBe(1);
    const m = await w.as("manager", "GET", "");
    expect(m.body.status).toBe("live");
    expect(await w.actions("meeting.joined")).toEqual([
      { data: { meetingRole: "host" } }, { data: { meetingRole: "host" } }]);
  });

  it("participant_waits_in_lobby", async () => {
    const w = await meetingWorld();
    w.toStart();
    await w.as("manager", "POST", "join");
    const j = await w.as("employee", "POST", "join");
    expect(j.body).toEqual({ state: "waiting", reason: "lobby" });
    const host = await w.as("manager", "GET", "room");
    expect(host.body.lobby.map((x: { userId: string }) => x.userId))
      .toEqual([w.s.employee.userId]);
    const mine = await w.as("employee", "GET", "room");
    expect(mine.body.lobby).toEqual([]);
    expect(mine.body.me).toEqual({ role: "participant", status: "waiting" });
    const a = await w.as("manager", "POST",
      `participants/${w.s.employee.userId}/admit`);
    expect(a.status, a.text).toBe(200);
    const again = await w.as("employee", "POST", "join");
    expect(again.body.state).toBe("admitted");
    const g = w.meet.media.decodeToken(again.body.token);
    expect(g.roomAdmin).toBe(false);
    expect(g.identity).toBe(w.s.employee.userId);
  });

  it("join_window_and_expiry", async () => {
    const w = await meetingWorld();
    w.at(new Date(Date.parse(w.start) - 16 * MIN).toISOString());
    const early = await w.as("manager", "POST", "join");
    expect(early.status).toBe(409);
    expect(early.body.error.code).toBe("MEETING_NOT_OPEN");
    expect(early.body.error.detail).toEqual({ opensAt:
      new Date(Date.parse(w.start) - 15 * MIN).toISOString() });
    w.at(new Date(Date.parse(w.start) + 61 * MIN).toISOString());
    const late = await w.as("manager", "POST", "join");
    expect(late.body.error.code).toBe("MEETING_CLOSED");
    w.toStart();
    await w.as("manager", "POST", "join");
    expect((await w.as("manager", "POST", "end")).status).toBe(200);
    const ended = await w.as("manager", "POST", "join");
    expect(ended.body.error.code).toBe("MEETING_CLOSED");
  });

  it("removed_cannot_rejoin", async () => {
    const w = await meetingWorld({ lobby: false });
    w.toStart();
    await w.as("manager", "POST", "join");
    expect((await w.as("employee", "POST", "join")).body.state)
      .toBe("admitted");
    const r = await w.as("manager", "POST",
      `participants/${w.s.employee.userId}/remove`);
    expect(r.status, r.text).toBe(200);
    expect(w.meet.media.calls.find((c) => c.method === "removeParticipant")
      ?.args[1]).toBe(w.s.employee.userId);
    const j = await w.as("employee", "POST", "join");
    expect(j.status).toBe(403);
    expect(j.body.error.code).toBe("PARTICIPANT_REMOVED");
    expect((await w.as("employee", "GET", "")).status).toBe(404);
    expect(await w.actions("meeting.removed")).toEqual([
      { data: { targetUserId: w.s.employee.userId } }]);
  });

  it("locked_meeting", async () => {
    const w = await meetingWorld({ third: true });
    w.toStart();
    await w.as("manager", "POST", "join");
    const l = await w.as("manager", "POST", "lock", { locked: true });
    expect(l.body.locked).toBe(true);
    const j = await w.as(w.third!, "POST", "join");
    expect(j.status).toBe(409);
    expect(j.body.error.code).toBe("MEETING_LOCKED");
    expect((await w.as("manager", "POST", "join")).body.state)
      .toBe("admitted");
  });

  it("host_protection", async () => {
    const w0 = await meetingWorld({ third: true });
    const w = w0;
    // Make the third person a co-host through an update.
    const u = await w.as("manager", "PATCH", "", { participantUserIds:
      [w.s.employee.userId, w.third!.userId],
    cohostUserIds: [w.third!.userId] });
    expect(u.status, u.text).toBe(200);
    w.toStart();
    const r = await w.as(w.third!, "POST",
      `participants/${w.s.manager.userId}/remove`);
    expect(r.status).toBe(403);
    expect(r.body.error.code).toBe("CANNOT_ACT_ON_HOST");
    const m = await w.as("employee", "POST", "mute-all");
    expect(m.status).toBe(403);
    expect(m.body.error.code).toBe("FORBIDDEN");
  });

  it("end_denies_waiting", async () => {
    const w = await meetingWorld();
    w.toStart();
    await w.as("manager", "POST", "join");
    await w.as("employee", "POST", "join");
    const e = await w.as("manager", "POST", "end");
    expect(e.status, e.text).toBe(200);
    expect(e.body.status).toBe("ended");
    const p = e.body.participants.find((x: { userId: string }) =>
      x.userId === w.s.employee.userId);
    expect(p.status).toBe("denied");
    expect(w.meet.media.methods()).toContain("closeRoom");
  });

  it("provider_failure_is_502", async () => {
    const w = await meetingWorld();
    w.toStart();
    w.meet.media.failNext("createRoom", { status: "failed",
      retryable: true, code: "X" });
    const r = await w.as("manager", "POST", "join");
    expect(r.status).toBe(502);
    expect(r.body.error.code).toBe("MEDIA_PROVIDER_FAILED");
    expect(r.text).not.toContain("token");
    expect(w.meet.media.methods()).not.toContain("mintJoinToken");
  });

  it("non_participant_cannot_join", async () => {
    const w = await meetingWorld();
    w.toStart();
    for (const who of ["hr", "owner"] as const) {
      const r = await w.as(who, "POST", "join");
      expect(r.status).toBe(404);
      expect((await w.as(who, "GET", "room")).status).toBe(404);
    }
  });

  it("denied_returns_to_lobby", async () => {
    const w = await meetingWorld();
    w.toStart();
    await w.as("manager", "POST", "join");
    await w.as("employee", "POST", "join");
    const d = await w.as("manager", "POST",
      `participants/${w.s.employee.userId}/deny`);
    expect(d.status, d.text).toBe(200);
    // The host switches the lobby off; a denied person still waits.
    const u = await w.as("manager", "PATCH", "", { lobby: false });
    expect(u.status).toBe(409);
    const again = await w.as("employee", "POST", "join");
    expect(again.body).toEqual({ state: "waiting", reason: "lobby" });
    const twice = await w.as("manager", "POST",
      `participants/${w.s.manager.userId}/admit`);
    expect(twice.body.error.code).toBe("PARTICIPANT_NOT_WAITING");
  });

  it("leave_and_mute", async () => {
    const w = await meetingWorld({ lobby: false });
    w.toStart();
    await w.as("manager", "POST", "join");
    await w.as("employee", "POST", "join");
    const m = await w.as("manager", "POST",
      `participants/${w.s.employee.userId}/mute`);
    expect(m.status).toBe(200);
    expect((await w.as("manager", "POST", "mute-all")).status).toBe(200);
    expect(w.meet.media.methods().filter((x) => x === "muteParticipant")
      .length).toBe(2);
    const l = await w.as("employee", "POST", "leave");
    expect(l.body.me.status).toBe("left");
  });
});
