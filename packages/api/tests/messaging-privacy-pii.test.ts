import { ROUTES } from "@payroll/contract";
import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { employeeSeat, messagingFlow } from "./helpers/conformance-messaging";
import { auditText, world, type World } from "./helpers/world-messaging";

/**
 * The PII scrub test (24cw, 24dc, 24dn). A fictional person with a
 * name, e-mail, phone and national id goes through the opt-in, a send
 * and a removal. None of those values may appear in any payload an
 * messaging or removal route returns, any row it stores, any audit
 * entry, the audit export, or the server's log lines.
 */
const NAME = "Zahra Almarzooqi";
const NAME_AR = "زهرة المرزوقي";
const EMAIL = "zahra.almarzooqi@pii-check.example";
const PHONE = "+971 50 000 7391";
const EID = "784199076543213";
const NOTE = "please erase my medical file for Zahra";

const NEEDLES = [NAME, "784-1990-7654321-3", "Zahra", "Almarzooqi",
  NAME_AR, "المرزوقي", EMAIL, "pii-check", PHONE, "971500007391",
  "500007391", "0500007391",
  "050 000 7391", "0007391", EID, "7654321", NOTE];

const TABLES = ["messaging_settings", "messaging_opt_events",
  "messaging_send_log", "privacy_removal_requests",
  "privacy_removal_decisions"];

const found = (text: string): string[] =>
  NEEDLES.filter((n) => text.includes(n));

describe("PII never reaches a payload, row, audit entry or log", () => {
  let w: World;
  let person: { id: string; token: string };
  let texts: string[] = [];

  beforeAll(async () => {
    w = await world({ removalPolicy: async () => true }, "pii");
    person = await employeeSeat(w.hit, w.owner, w.c, "7003", {
      fullName: NAME, fullNameAr: NAME_AR, email: EMAIL,
      emiratesIdNumber: EID });
    const seen = w.hits.length;
    await w.hit("putMessagingSettings", w.owner, w.c, {},
      { expectedVersion: 0, channel: "demo", notices: {
        "payslip-ready": true, "leave-booked": true },
        unreachable: ["0000"] });
    await w.hit("getMessagingOptIn", person.token, w.c);
    await w.hit("setMessagingOptIn", person.token, w.c, {},
      { optIn: true, phone: PHONE });
    await w.hit("setMessagingOptIn", person.token, w.c, {},
      { optIn: true, phone: PHONE });
    // A refusal that sees a number must not repeat it.
    await w.hit("setMessagingOptIn", w.a.token, w.c, {},
      { optIn: true, phone: "+1 415 555 7391" });
    for (const [kind, extra] of [["payslip-ready", { month: "2026-10" }],
      ["leave-booked", { from: "2026-11-01", to: "2026-11-02" }],
      ["test-notice", {}]] as const) {
      const body = { key: randomUUID(), employeeId: person.id, kind,
        ...extra };
      await w.hit("sendDemoMessage", w.owner, w.c, {}, body);
      await w.hit("sendDemoMessage", w.owner, w.c, {}, body);
    }
    await w.hit("listMessagingLog", w.owner, w.c);
    await w.hit("getMessagingSettings", w.owner, w.c);
    // Free text is refused by the contract, and not echoed.
    await w.hit("createPrivacyRemoval", person.token, w.c, {},
      { employeeId: person.id, reason: NOTE });
    const r = await w.hit("createPrivacyRemoval", person.token, w.c, {},
      { employeeId: person.id, reason: "consent-withdrawn" });
    await w.hit("listPrivacyRemovals", w.owner, w.c);
    await w.hit("listPrivacyRemovals", person.token, w.c);
    await w.hit("decidePrivacyRemoval", w.owner, w.c, { id: r.body.id },
      { verdict: "sign" });
    await w.hit("decidePrivacyRemoval", w.owner, w.c, { id: r.body.id },
      { verdict: "sign" });
    await w.hit("getPrivacyRemovalSettings", w.owner, w.c);
    // The audit export, paged as the product does.
    await w.hit("listAuditEvents", w.owner, w.c, {}, undefined,
      { query: "?limit=200" });
    const mine = w.hits.slice(seen);
    // Each call did what it should: an empty run proves nothing.
    expect(mine.filter((h) => h.res.status >= 500)).toEqual([]);
    expect(mine.find((h) => h.id === "sendDemoMessage")!.res.status)
      .toBe(201);
    expect(mine.filter((h) => h.id === "decidePrivacyRemoval")
      .map((h) => h.res.status)).toEqual([200, 200]);
    texts = mine.map((h) => h.res.text);
  });

  it("the person's employee record does hold the PII (not vacuous)",
    async () => {
      const g = await w.hit("getEmployee", w.owner, w.c,
        { id: person.id });
      expect(g.text).toContain(EMAIL);
      expect(g.text).toContain(NAME);
    });

  it("no response of these routes carries it", () => {
    const mine = new Set(["getMessagingOptIn", "setMessagingOptIn",
      "getMessagingSettings", "putMessagingSettings", "listMessagingLog",
      "sendDemoMessage", "getPrivacyRemovalSettings",
      "createPrivacyRemoval", "listPrivacyRemovals",
      "decidePrivacyRemoval", "listAuditEvents"]);
    expect([...mine].every((id) => ROUTES.some((r) => r.id === id)))
      .toBe(true);
    expect(texts.length).toBeGreaterThan(15);
    for (const t of texts) expect(found(t), t.slice(0, 120)).toEqual([]);
  });

  it("no stored row of these tables carries it", async () => {
    for (const t of TABLES) {
      const rows = await w.ctx.deps.db.query(
        `SELECT * FROM ${t} WHERE company_id = $1`, [w.c]);
      expect(rows.length, t).toBeGreaterThan(0);
      expect(found(JSON.stringify(rows)), t).toEqual([]);
    }
  });

  it("no audit entry carries it, and the entries exist", async () => {
    const text = await auditText(w);
    for (const a of ["messaging.opt.set", "messaging.demo-sent",
      "messaging.settings.set", "privacy.removal.raised",
      "privacy.removal.decided"]) expect(text).toContain(a);
    expect(found(text)).toEqual([]);
  });

  it("no log line carries it", () => {
    expect(w.ctx.logs.length).toBeGreaterThanOrEqual(0);
    expect(found(JSON.stringify(w.ctx.logs))).toEqual([]);
  });

  it("the audit rows refuse a sensitive key if one is tried", async () => {
    const { appendAudit } = await import("../src/audit/audit");
    await expect(appendAudit(w.ctx.deps.db, { companyId: w.c,
      at: "2026-03-01T08:00:00.000Z", actorUserId: null,
      action: "messaging.demo-sent", entityType: "messaging_send",
      entityId: null, data: { phone: PHONE } })).rejects.toThrow();
    await expect(appendAudit(w.ctx.deps.db, { companyId: w.c,
      at: "2026-03-01T08:00:00.000Z", actorUserId: null,
      action: "messaging.demo-sent", entityType: "messaging_send",
      entityId: null, data: { msgRef: PHONE } })).rejects.toThrow();
  });
});

describe("the conformance flow of these routes", () => {
  it("every call has an answer its route's schema parses", async () => {
    const w = await world({}, "flow");
    const seen = w.hits.length;
    await messagingFlow(w.ctx, w.hit, { owner: w.owner, c: w.c });
    const mine = w.hits.slice(seen);
    const ids = ROUTES.filter((r) => /Messaging|DemoMessage|PrivacyRemoval/
      .test(r.id));
    expect(ids).toHaveLength(10);
    for (const r of ids) {
      const ok = mine.find((h) => h.id === r.id && h.res.status < 300);
      expect(ok, `${r.id} never succeeded`).toBeDefined();
      expect(r.response.safeParse(ok!.res.body).success, r.id).toBe(true);
    }
  });
});
