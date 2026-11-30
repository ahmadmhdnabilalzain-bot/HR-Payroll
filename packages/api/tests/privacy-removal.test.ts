import {
  ApiErrorBody,
  PrivacyRemovalList,
  PrivacyRemovalRequest,
} from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { world, type World } from "./helpers/world-messaging";

const code = (r: { body: unknown }) => ApiErrorBody.parse(r.body).error.code;
const raise = (w: World, who: string, employeeId: string,
  reason = "left-company") => w.hit("createPrivacyRemoval", who, w.c, {},
  { employeeId, reason });

describe("removal on request: setting off (the default)", () => {
  let w: World;
  beforeAll(async () => { w = await world(); });

  it("reads off, and a request or a decision is refused", async () => {
    const s = await w.hit("getPrivacyRemovalSettings", w.owner, w.c);
    expect(s.body).toEqual({ removalOnRequest: false });
    const r = await raise(w, w.a.token, w.a.id);
    expect(r.status).toBe(403);
    expect(code(r)).toBe("PRIVACY_REMOVAL_OFF");
    const o = await raise(w, w.owner, w.a.id);
    expect(code(o)).toBe("PRIVACY_REMOVAL_OFF");
    const d = await w.hit("decidePrivacyRemoval", w.owner, w.c,
      { id: w.a.id }, { verdict: "sign" });
    expect(code(d)).toBe("PRIVACY_REMOVAL_OFF");
    const list = await w.hit("listPrivacyRemovals", w.owner, w.c);
    expect(list.body.items).toEqual([]);
    const n = await w.ctx.deps.db.query(
      "SELECT 1 FROM privacy_removal_requests WHERE company_id = $1",
      [w.c]);
    expect(n).toEqual([]);
  });
});

describe("removal on request: setting on", () => {
  let w: World;
  let offFor = "";
  beforeAll(async () => {
    w = await world({ removalPolicy: async (_tx, id) => id !== offFor });
  });

  it("a person raises their own; a repeat returns the open one",
    async () => {
      const r = await raise(w, w.a.token, w.a.id);
      expect(r.status).toBe(201);
      const req = PrivacyRemovalRequest.parse(r.body);
      expect(req).toMatchObject({ status: "open", employeeId: w.a.id,
        report: null, decidedBy: null });
      const again = await raise(w, w.a.token, w.a.id, "other");
      expect(again.status).toBe(200);
      expect(again.body.id).toBe(req.id);
      expect(again.body.reason).toBe("left-company");
      const n = await w.ctx.deps.db.query(
        "SELECT 1 FROM privacy_removal_requests WHERE company_id = $1",
        [w.c]);
      expect(n).toHaveLength(1);
    });

  it("staff cannot raise for someone else; unknown ids and free text " +
    "are refused; HR may raise for anyone", async () => {
    expect((await raise(w, w.b.token, w.a.id)).status).toBe(403);
    expect((await raise(w, w.it, w.a.id)).status).toBe(403);
    const free = await w.hit("createPrivacyRemoval", w.a.token, w.c, {},
      { employeeId: w.a.id, reason: "please delete my phone number" });
    expect(free.status).toBe(400);
    const extra = await w.hit("createPrivacyRemoval", w.a.token, w.c, {},
      { employeeId: w.a.id, reason: "other", note: "text" });
    expect(extra.status).toBe(400);
    const ghost = await raise(w, w.owner,
      "7b1e0f84-0000-4000-8000-0000000000ff");
    expect(ghost.status).toBe(404);
    const hr = await raise(w, w.owner, w.b.id, "no-longer-needed");
    expect(hr.status).toBe(201);
  });

  it("staff list only their own; HR lists all", async () => {
    const mine = await w.hit("listPrivacyRemovals", w.b.token, w.c);
    expect(PrivacyRemovalList.parse(mine.body).items.map((x) =>
      x.employeeId)).toEqual([w.b.id]);
    const all = await w.hit("listPrivacyRemovals", w.owner, w.c);
    expect(all.body.items).toHaveLength(2);
    expect((await w.hit("listPrivacyRemovals", w.it, w.c)).status)
      .toBe(403);
  });

  it("HR signs off with the engine's report; the same call again is " +
    "a replay; a different verdict is refused", async () => {
    const id = (await w.hit("listPrivacyRemovals", w.owner, w.c))
      .body.items.find((x: { employeeId: string }) =>
        x.employeeId === w.a.id).id as string;
    for (const t of [w.a.token, w.it]) {
      const no = await w.hit("decidePrivacyRemoval", t, w.c, { id },
        { verdict: "sign" });
      expect(no.status).toBe(403);
    }
    const ok = await w.hit("decidePrivacyRemoval", w.owner, w.c, { id },
      { verdict: "sign" });
    expect(ok.status).toBe(200);
    const req = PrivacyRemovalRequest.parse(ok.body);
    expect(req.status).toBe("signed");
    expect(req.report?.pseudonym).toBe("Former employee 7001");
    expect(req.report?.lines.some((l) => l.what === "audit"))
      .toBe(false);
    expect(req.report?.lines.find((l) => l.what === "number"))
      .toMatchObject({ handling: "keep", why: "link" });
    expect(req.report?.lines.find((l) => l.what === "name"))
      .toMatchObject({ handling: "anonymise" });
    const replay = await w.hit("decidePrivacyRemoval", w.owner, w.c,
      { id }, { verdict: "sign" });
    expect(replay.body.decidedAt).toBe(req.decidedAt);
    const flip = await w.hit("decidePrivacyRemoval", w.owner, w.c,
      { id }, { verdict: "decline" });
    expect(code(flip)).toBe("PRIVACY_REMOVAL_DECIDED");
    // A decided request is no longer open: a new one can be raised.
    expect((await raise(w, w.a.token, w.a.id)).status).toBe(201);
  });

  it("a decline carries no report; each decision is in the audit " +
    "trail", async () => {
    const id = (await w.hit("listPrivacyRemovals", w.owner, w.c))
      .body.items.find((x: { employeeId: string; status: string }) =>
        x.employeeId === w.b.id).id as string;
    const d = await w.hit("decidePrivacyRemoval", w.owner, w.c, { id },
      { verdict: "decline" });
    expect(d.body).toMatchObject({ status: "declined", report: null });
    const a = await w.ctx.deps.db.query<{ action: string }>(
      `SELECT action FROM audit_events WHERE company_id = $1 AND action
       LIKE 'privacy.%' ORDER BY seq`, [w.c]);
    expect(a.map((x) => x.action)).toEqual(["privacy.removal.raised",
      "privacy.removal.raised", "privacy.removal.decided",
      "privacy.removal.raised", "privacy.removal.decided"]);
  });

  it("another company cannot raise for or decide these requests",
    async () => {
      const o = await world({}, "other", w.ctx);
      expect((await raise(o, o.owner, w.a.id)).status).toBe(404);
      const id = (await w.hit("listPrivacyRemovals", w.owner, w.c))
        .body.items[0].id as string;
      const d = await o.hit("decidePrivacyRemoval", o.owner, o.c, { id },
        { verdict: "sign" });
      expect(d.status).toBe(404);
      expect((await o.hit("listPrivacyRemovals", o.owner, o.c)).body.items)
        .toEqual([]);
    });

  it("turning the setting off again refuses new work", async () => {
    offFor = w.c;
    const r = await raise(w, w.b.token, w.b.id);
    expect(code(r)).toBe("PRIVACY_REMOVAL_OFF");
    const s = await w.hit("getPrivacyRemovalSettings", w.owner, w.c);
    expect(s.body.removalOnRequest).toBe(false);
  });
});
