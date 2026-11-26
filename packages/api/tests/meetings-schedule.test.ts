import { describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { fakeMeetings, type FakeMeetingOpts } from "./helpers/fake-meetings";
import { seedCompany, type Seeded } from "./helpers/seed";
import {
  enableMeetings,
  MEETING_START,
  MEETING_TITLE,
  seedMeeting,
} from "./helpers/seed-meetings";
import { call, makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

async function world(opts: FakeMeetingOpts = {}) {
  const ctx = await makeApp({ meetings: fakeMeetings(opts) });
  const s = await seedCompany(ctx, "sched");
  return { ctx, s };
}

const as = (ctx: Ctx, s: Seeded, who: keyof Seeded, method: string,
  path: string, body?: unknown) => call(ctx.app,
  (s[who] as { token: string }).token, s.companyId, method, path, body);

const create = (ctx: Ctx, s: Seeded, body: Record<string, unknown> = {}) =>
  as(ctx, s, "employee", "POST", "/v1/meetings", { title: MEETING_TITLE,
    startsAt: MEETING_START, durationMinutes: 30,
    participantUserIds: [s.manager.userId], ...body });

async function audits(ctx: Ctx, s: Seeded, action: string) {
  return withTenant(ctx.deps.db, { companyId: s.companyId, userId: null },
    (tx) => tx.query<{ data: Record<string, unknown> }>(
      "SELECT data FROM audit_events WHERE action = $1", [action]));
}

async function notices(ctx: Ctx, s: Seeded, who: keyof Seeded) {
  const r = await as(ctx, s, who, "GET", "/v1/me/notifications");
  return r.body.items as { kind: string; body: string; title: string }[];
}

describe("meeting scheduling", () => {
  it("create_meeting_defaults", async () => {
    const { ctx, s } = await world();
    await enableMeetings(ctx, s);
    const r = await create(ctx, s);
    expect(r.status, r.text).toBe(201);
    expect(r.body.recordingMode).toBe("off");
    expect(r.body.lobby).toBe(true);
    expect(r.body.myRole).toBe("host");
    const p = Object.fromEntries(r.body.participants.map(
      (x: { userId: string; role: string; status: string }) =>
        [x.userId, `${x.role}/${x.status}`]));
    expect(p).toEqual({ [s.employee.userId]: "host/admitted",
      [s.manager.userId]: "participant/invited" });
    const a = await audits(ctx, s, "meeting.created");
    expect(a.map((x) => x.data)).toEqual([{ participantCount: 2,
      recordingMode: "off" }]);
  });

  it("create_needs_launch_and_enable", async () => {
    const closed = await world({ launchOpen: false });
    const r = await create(closed.ctx, closed.s);
    expect(r.body.error.code).toBe("MEETINGS_LAUNCH_BLOCKED");
    const open = await world();
    const d = await create(open.ctx, open.s);
    expect(d.status).toBe(409);
    expect(d.body.error.code).toBe("MEETINGS_DISABLED");
  });

  it("create_rejects_non_members_and_past", async () => {
    const { ctx, s } = await world();
    await enableMeetings(ctx, s);
    const stranger = "00000000-0000-4000-8000-0000000fffff";
    const r = await create(ctx, s, { participantUserIds: [stranger] });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("PARTICIPANT_NOT_MEMBER");
    expect(r.body.error.detail).toEqual({ userIds: [stranger] });
    const past = await create(ctx, s, { startsAt: "2026-02-28T08:00:00Z" });
    expect(past.body.error.code).toBe("MEETING_IN_PAST");
  });

  it("invite_notice_has_no_title", async () => {
    const { ctx, s } = await world();
    await seedMeeting(ctx, s);
    const n = (await notices(ctx, s, "employee"))
      .filter((x) => x.kind === "meeting-invited");
    expect(n.length).toBe(1);
    expect(n[0]!.body).toContain("2026-03-02");
    expect(n[0]!.body).toContain("10:00");
    expect(JSON.stringify(n)).not.toContain(MEETING_TITLE);
  });

  it("update_increments_sequence_and_notifies", async () => {
    const { ctx, s } = await world();
    const { meetingId } = await seedMeeting(ctx, s);
    const path = `/v1/meetings/${meetingId}`;
    const add = await as(ctx, s, "manager", "PATCH", path,
      { participantUserIds: [s.employee.userId, s.hr.userId] });
    expect(add.status, add.text).toBe(200);
    expect(add.body.sequence).toBe(1);
    expect((await notices(ctx, s, "hr")).map((x) => x.kind))
      .toContain("meeting-invited");
    const drop = await as(ctx, s, "manager", "PATCH", path,
      { participantUserIds: [s.hr.userId] });
    expect(drop.body.sequence).toBe(2);
    expect((await notices(ctx, s, "employee")).map((x) => x.kind))
      .toContain("meeting-cancelled");
    expect((await as(ctx, s, "employee", "GET", path)).status).toBe(404);
  });

  it("meeting_hidden_from_non_participants", async () => {
    const { ctx, s } = await world();
    const { meetingId } = await seedMeeting(ctx, s);
    const path = `/v1/meetings/${meetingId}`;
    for (const who of ["owner", "hr"] as const) {
      const hits = [await as(ctx, s, who, "GET", path),
        await as(ctx, s, who, "GET", `${path}/invite.ics`),
        await as(ctx, s, who, "PATCH", path, { durationMinutes: 60 }),
        await as(ctx, s, who, "POST", `${path}/cancel`)];
      for (const h of hits) {
        expect(h.status, `${who} ${h.text}`).toBe(404);
        expect(h.text).not.toContain(MEETING_TITLE);
      }
      const list = await as(ctx, s, who, "GET", "/v1/meetings");
      expect(list.body.items).toEqual([]);
    }
    const mine = await as(ctx, s, "employee", "GET", "/v1/meetings");
    expect(mine.body.items.map((m: { id: string }) => m.id))
      .toEqual([meetingId]);
    expect(mine.body.items[0].title).toBe(MEETING_TITLE);
  });

  it("invite_ics_route", async () => {
    const { ctx, s } = await world();
    const { meetingId } = await seedMeeting(ctx, s);
    const path = `/v1/meetings/${meetingId}/invite.ics`;
    const r = await as(ctx, s, "employee", "GET", path);
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe(
      "text/calendar; charset=utf-8; method=REQUEST");
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    const att = r.text.replace(/\r\n /g, "").split("\r\n")
      .filter((l) => l.startsWith("ATTENDEE"));
    expect(att.length).toBe(1);
    expect(att[0]).toContain(`mailto:${s.employee.email}`);
    await as(ctx, s, "manager", "POST", `/v1/meetings/${meetingId}/cancel`);
    const c = await as(ctx, s, "employee", "GET", path);
    expect(c.text).toContain("METHOD:CANCEL");
  });

  it("participant_cannot_edit", async () => {
    const { ctx, s } = await world();
    const { meetingId } = await seedMeeting(ctx, s);
    const r = await as(ctx, s, "employee", "PATCH",
      `/v1/meetings/${meetingId}`, { durationMinutes: 60 });
    expect(r.status).toBe(403);
    expect(r.body.error.code).toBe("FORBIDDEN");
    const c = await as(ctx, s, "employee", "POST",
      `/v1/meetings/${meetingId}/cancel`);
    expect(c.status).toBe(403);
  });

  it("title_encrypted", async () => {
    const { ctx, s } = await world();
    await seedMeeting(ctx, s);
    const rows = await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: null }, (tx) => tx.query<{ title_enc: string }>(
      "SELECT title_enc FROM meetings"));
    expect(rows.length).toBe(1);
    expect(rows[0]!.title_enc).not.toContain("Layla");
  });
});
