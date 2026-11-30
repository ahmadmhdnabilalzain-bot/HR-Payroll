import { ApiErrorBody, MessagingLog } from "@payroll/contract";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { world, type World } from "./helpers/world-messaging";

const PHONE = "+971 50 000 7391";
const send = (w: World, who: string, employeeId: string, kind: string,
  extra: Record<string, unknown> = {}, key = randomUUID()) =>
  w.hit("sendDemoMessage", who, w.c, {}, { key, employeeId, kind,
    ...extra });
const rows = async (w: World, table: string) =>
  w.ctx.deps.db.query(`SELECT * FROM ${table} WHERE company_id = $1`,
    [w.c]);

describe("messaging channel: opt-in", () => {
  let w: World;
  beforeAll(async () => { w = await world(); });

  it("reads and sets only the caller's own phone; opting in twice " +
    "with the same number records once", async () => {
    const none = await w.hit("getMessagingOptIn", w.a.token, w.c);
    expect(none.body).toMatchObject({ employeeId: w.a.id, optedIn: false });
    const on = await w.hit("setMessagingOptIn", w.a.token, w.c, {},
      { optIn: true, phone: PHONE });
    expect(on.status).toBe(200);
    expect(on.body).toMatchObject({ employeeId: w.a.id, optedIn: true,
      reachable: true });
    const again = await w.hit("setMessagingOptIn", w.a.token, w.c, {},
      { optIn: true, phone: PHONE });
    expect(again.body.at).toBe(on.body.at);
    expect((await rows(w, "messaging_opt_events")).length).toBe(1);
    // Staff see only their own: B is untouched by A's choice.
    const other = await w.hit("getMessagingOptIn", w.b.token, w.c);
    expect(other.body).toMatchObject({ employeeId: w.b.id,
      optedIn: false });
  });

  it("opting out is recorded once; a repeat records nothing",
    async () => {
      const off = await w.hit("setMessagingOptIn", w.a.token, w.c, {},
        { optIn: false });
      expect(off.body.optedIn).toBe(false);
      await w.hit("setMessagingOptIn", w.a.token, w.c, {},
        { optIn: false });
      expect((await rows(w, "messaging_opt_events")).length).toBe(2);
      await w.hit("setMessagingOptIn", w.a.token, w.c, {},
        { optIn: true, phone: PHONE });
    });

  it("a number the demo does not take is refused without echoing it",
    async () => {
      const r = await w.hit("setMessagingOptIn", w.b.token, w.c, {},
        { optIn: true, phone: "+1 202 555 0143" });
      expect(r.status).toBe(422);
      expect(ApiErrorBody.parse(r.body).error.code)
        .toBe("MESSAGING_PHONE_INVALID");
      expect(r.text).not.toContain("202");
      const bad = await w.hit("setMessagingOptIn", w.b.token, w.c, {},
        { optIn: true });
      expect(bad.status).toBe(400);
    });

  it("a caller with no employee record cannot opt in; reading is " +
    "empty", async () => {
    const r = await w.hit("setMessagingOptIn", w.owner, w.c, {},
      { optIn: true, phone: PHONE });
    expect(ApiErrorBody.parse(r.body).error.code)
      .toBe("MESSAGING_NO_EMPLOYEE");
    const g = await w.hit("getMessagingOptIn", w.owner, w.c);
    expect(g.body).toEqual({ employeeId: null, optedIn: false,
      reachable: false, at: null });
  });

  it("the IT seat is refused", async () => {
    for (const id of ["getMessagingOptIn", "getMessagingSettings",
      "listMessagingLog"]) {
      expect((await w.hit(id, w.it, w.c)).status, id).toBe(403);
    }
    const r = await w.hit("setMessagingOptIn", w.it, w.c, {},
      { optIn: false });
    expect(r.status).toBe(403);
  });

  it("another company sees none of it", async () => {
    const o = await world({}, "other", w.ctx);
    const g = await o.hit("getMessagingOptIn", o.a.token, o.c);
    expect(g.body.optedIn).toBe(false);
    const r = await send(o, o.owner, w.a.id, "test-notice");
    expect(r.status).toBe(404);
    const log = await o.hit("listMessagingLog", o.owner, o.c);
    expect(log.body.items).toEqual([]);
  });
});

describe("messaging channel: settings", () => {
  let w: World;
  beforeAll(async () => { w = await world(); });

  it("defaults, then signed versions; stale is refused; same is a " +
    "no-op; staff are refused", async () => {
    const d = await w.hit("getMessagingSettings", w.owner, w.c);
    expect(d.body).toMatchObject({ version: 0, channel: "demo",
      setBy: null });
    const body = { expectedVersion: 0, channel: "demo",
      notices: { "payslip-ready": true }, unreachable: ["0001", "0001"] };
    const v1 = await w.hit("putMessagingSettings", w.owner, w.c, {}, body);
    expect(v1.status).toBe(200);
    expect(v1.body).toMatchObject({ version: 1, unreachable: ["0001"] });
    expect(v1.body.notices["pay-paid"]).toBe(false);
    const same = await w.hit("putMessagingSettings", w.owner, w.c, {},
      body);
    expect(same.body.version).toBe(1);
    const stale = await w.hit("putMessagingSettings", w.owner, w.c, {},
      { ...body, channel: "messaging-app" });
    expect(ApiErrorBody.parse(stale.body).error.code)
      .toBe("MESSAGING_SETTINGS_CHANGED");
    const v2 = await w.hit("putMessagingSettings", w.owner, w.c, {},
      { ...body, expectedVersion: 1, channel: "messaging-app" });
    expect(v2.body.version).toBe(2);
    expect((await rows(w, "messaging_settings")).length).toBe(2);
    for (const t of [w.a.token, w.it]) {
      expect((await w.hit("putMessagingSettings", t, w.c, {}, body))
        .status).toBe(403);
    }
    const audit = await w.ctx.deps.db.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM audit_events WHERE company_id = $1
       AND action = 'messaging.settings.set'`, [w.c]);
    expect(audit[0]!.n).toBe(2);
  });
});

describe("messaging channel: demo send and log", () => {
  let w: World;
  beforeAll(async () => {
    w = await world();
    // Reachability is read when the person opts in.
    await w.hit("putMessagingSettings", w.owner, w.c, {},
      { expectedVersion: 0, channel: "demo",
        notices: { "payslip-ready": true, "leave-booked": true },
        unreachable: ["7391"] });
    await w.hit("setMessagingOptIn", w.a.token, w.c, {},
      { optIn: true, phone: PHONE });
  });

  it("records a send, sends nothing; repeating the key replays it",
    async () => {
      const key = randomUUID();
      const r = await send(w, w.owner, w.a.id, "payslip-ready",
        { month: "2026-10" }, key);
      expect(r.status).toBe(201);
      expect(r.body).toMatchObject({ seq: 1, reference: "MSG-0001",
        kind: "payslip-ready", channel: "demo", simulated: true,
        employeeId: w.a.id });
      const again = await send(w, w.owner, w.a.id, "payslip-ready",
        { month: "2026-10" }, key);
      expect(again.status).toBe(200);
      expect(again.body.id).toBe(r.body.id);
      const log = await w.hit("listMessagingLog", w.owner, w.c);
      expect(MessagingLog.parse(log.body).items).toHaveLength(1);
      expect((await rows(w, "audit_events")).length).toBeGreaterThan(0);
    });

  it("the number's last four listed as unreachable fails in the demo",
    async () => {
      const r = await send(w, w.owner, w.a.id, "test-notice");
      expect(r.body).toMatchObject({ state: "failed",
        reason: "demo-unreachable", seq: 2 });
    });

  it("refuses: not opted in, kind off, missing month, wrong seat",
    async () => {
      const code = (r: { body: unknown }) =>
        ApiErrorBody.parse(r.body).error.code;
      expect(code(await send(w, w.owner, w.b.id, "test-notice")))
        .toBe("MESSAGING_NOT_OPTED_IN");
      expect(code(await send(w, w.owner, w.a.id, "pay-paid",
        { month: "2026-10" }))).toBe("MESSAGING_KIND_OFF");
      expect(code(await send(w, w.owner, w.a.id, "payslip-ready")))
        .toBe("MESSAGING_PARAMS");
      expect(code(await send(w, w.owner, w.a.id, "leave-booked",
        { from: "2026-11-01" }))).toBe("MESSAGING_PARAMS");
      for (const t of [w.a.token, w.it]) {
        expect((await send(w, t, w.a.id, "test-notice")).status)
          .toBe(403);
      }
      expect((await send(w, w.owner, randomUUID(), "test-notice")).status)
        .toBe(404);
      expect((await w.hit("listMessagingLog", w.a.token, w.c)).status)
        .toBe(403);
    });

  it("the not-connected channel records a failure, not a send",
    async () => {
      await w.hit("putMessagingSettings", w.owner, w.c, {},
        { expectedVersion: 1, channel: "messaging-app",
          notices: { "payslip-ready": true }, unreachable: [] });
      const r = await send(w, w.owner, w.a.id, "payslip-ready",
        { month: "2026-10" });
      expect(r.body).toMatchObject({ channel: "messaging-app",
        simulated: false, state: "failed", reason: "not-connected" });
    });
});
