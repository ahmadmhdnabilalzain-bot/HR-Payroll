import { beforeAll, describe, expect, it } from "vitest";
import {
  code,
  helpdeskWorld,
  setHelpdeskModule,
  type HelpdeskWorld,
} from "./helpers/helpdesk-world";
import { call } from "./helpers/test-app";

let w: HelpdeskWorld;
const staff = { subject: "VPN is slow", body: "It drops often",
  kind: "staff" };
const customer = { subject: "My card", body: "Card was declined",
  kind: "customer" };
const T = "/v1/helpdesk/tickets";

beforeAll(async () => {
  w = await helpdeskWorld("hda");
});

describe("helpdesk module switch", () => {
  it("answers MODULE_OFF for a company that never switched it on",
    async () => {
      for (const p of [T, "/v1/helpdesk/queues", "/v1/helpdesk/seat",
        "/v1/helpdesk/audit"]) {
        const r = await call(w.ctx.app, w.off.owner.token,
          w.off.companyId, "GET", p);
        expect(r.status, r.text).toBe(403);
        expect(code(r)).toBe("MODULE_OFF");
      }
      const post = await call(w.ctx.app, w.off.owner.token,
        w.off.companyId, "POST", T, staff);
      expect(code(post)).toBe("MODULE_OFF");
    });

  it("switching it off again closes the routes again", async () => {
    await setHelpdeskModule(w.ctx, w.ro.companyId, w.ro.owner.userId,
      false);
    const r = await call(w.ctx.app, w.ro.owner.token, w.ro.companyId,
      "GET", T);
    expect(code(r)).toBe("MODULE_OFF");
    await setHelpdeskModule(w.ctx, w.ro.companyId, w.ro.owner.userId,
      true);
    const back = await call(w.ctx.app, w.ro.owner.token, w.ro.companyId,
      "GET", T);
    expect(back.status).toBe(200);
  });
});

describe("seats: each one sees its own level", () => {
  it("maps role and grants to the five access levels", async () => {
    const seat = async (u: typeof w.s.owner) =>
      (await w.by(u, "GET", "/v1/helpdesk/seat")).body.seat;
    expect(await seat(w.s.owner)).toBe("manager");
    expect(await seat(w.s.hr)).toBe("manager");
    expect(await seat(w.agent)).toBe("agent");
    expect(await seat(w.it)).toBe("it");
    expect(await seat(w.req)).toBe("requester");
    const ro = await call(w.ctx.app, w.ro.employee.token, w.ro.companyId,
      "GET", "/v1/helpdesk/seat");
    expect(ro.body.seat).toBe("read");
  });

  it("a manager: opens both kinds, queues, policies, hours, audit",
    async () => {
      for (const b of [staff, customer]) {
        const r = await w.by(w.s.hr, "POST", T, b);
        expect(r.status, r.text).toBe(201);
      }
      const h = await w.by(w.s.hr, "PUT", "/v1/helpdesk/settings",
        { workDays: [0, 1, 2, 3, 4], startMin: 480, endMin: 1020,
          warnPct: 80 });
      expect(h.status, h.text).toBe(200);
      expect(h.body.workDays).toEqual([0, 1, 2, 3, 4]);
      const back = await w.by(w.s.owner, "PUT", "/v1/helpdesk/settings",
        { workDays: [1, 2, 3, 4, 5], startMin: 480, endMin: 1020,
          warnPct: 75 });
      expect(back.status).toBe(200);
      const a = await w.by(w.s.owner, "GET", "/v1/helpdesk/audit");
      expect(a.status).toBe(200);
    });

  it("an agent: works both kinds, never queues, policies or hours",
    async () => {
      for (const b of [staff, customer]) {
        const r = await w.by(w.agent, "POST", T, b);
        expect(r.status, r.text).toBe(201);
      }
      expect((await w.by(w.agent, "GET", "/v1/helpdesk/queues")).status)
        .toBe(200);
      const q = await w.by(w.agent, "POST", "/v1/helpdesk/queues", {
        name: { en: "X", ar: "" }, kind: "staff",
        members: [w.agent.userId], lead: w.agent.userId,
        policyId: w.policy });
      expect(code(q)).toBe("HELPDESK_MANAGER_ONLY");
      const p = await w.by(w.agent, "PUT", "/v1/helpdesk/settings",
        { workDays: [1], startMin: 1, endMin: 2, warnPct: 50 });
      expect(code(p)).toBe("HELPDESK_MANAGER_ONLY");
      const au = await w.by(w.agent, "GET", "/v1/helpdesk/audit");
      expect(code(au)).toBe("HELPDESK_MANAGER_ONLY");
    });

  it("IT: staff tickets only; customer tickets do not exist for it",
    async () => {
      const mine = await w.by(w.it, "POST", T, staff);
      expect(mine.status, mine.text).toBe(201);
      const c = await w.by(w.it, "POST", T, customer);
      expect(code(c)).toBe("HELPDESK_STAFF_ONLY");
      const cust = (await w.by(w.s.owner, "POST", T, customer)).body;
      const get = await w.by(w.it, "GET", `${T}/${cust.ticket.id}`);
      expect(get.status).toBe(404);
      expect(code(get)).toBe("HELPDESK_NOT_FOUND");
      const reply = await w.by(w.it, "POST",
        `${T}/${cust.ticket.id}/reply`, { text: "Hello" });
      expect(code(reply)).toBe("HELPDESK_NOT_FOUND");
      const list = await w.by(w.it, "GET", T);
      expect(list.body.items.length).toBeGreaterThan(0);
      expect(list.body.items.every((t: { kind: string }) =>
        t.kind === "staff")).toBe(true);
      const sla = await w.by(w.it, "GET", `${T}/${cust.ticket.id}/sla`);
      expect(code(sla)).toBe("HELPDESK_NOT_FOUND");
      const qs = await w.by(w.it, "GET", "/v1/helpdesk/queues");
      expect(qs.body.items.every((x: { kind: string }) =>
        x.kind === "staff")).toBe(true);
    });

  it("a requester: raises staff tickets, sees only their own, no notes",
    async () => {
      const c = await w.by(w.req, "POST", T, customer);
      expect(code(c)).toBe("HELPDESK_STAFF_ONLY");
      const mine = await w.by(w.req, "POST", T, { ...staff,
        employeeId: w.req2.userId, priority: "low" });
      expect(mine.status, mine.text).toBe(201);
      // The request is for the requester, and the words choose the
      // priority: a requester never picks one.
      expect(mine.body.ticket.employeeId).toBe(w.req.userId);
      expect(mine.body.ticket.priority).toBe("normal");
      const other = (await w.by(w.req2, "POST", T, staff)).body;
      const get = await w.by(w.req, "GET", `${T}/${other.ticket.id}`);
      expect(code(get)).toBe("HELPDESK_NOT_FOUND");
      const list = await w.by(w.req, "GET", T);
      expect(list.body.items.map((t: { id: string }) => t.id))
        .toEqual([mine.body.ticket.id]);
      // They do not work tickets, read queues or the audit trail.
      for (const [m, p, b] of [
        ["POST", `${T}/${mine.body.ticket.id}/reply`, { text: "x" }],
        ["POST", `${T}/${mine.body.ticket.id}/note`, { text: "x" }],
        ["POST", `${T}/${mine.body.ticket.id}/assign`, { to: null }],
        ["POST", `${T}/${mine.body.ticket.id}/status`,
          { status: "open" }],
        ["GET", "/v1/helpdesk/queues", undefined],
        ["GET", "/v1/helpdesk/policies", undefined],
      ] as const) {
        const r = await w.by(w.req, m, p, b);
        expect(code(r), p).toBe("HELPDESK_AGENT_ONLY");
      }
      const au = await w.by(w.req, "GET", "/v1/helpdesk/audit");
      expect(code(au)).toBe("HELPDESK_MANAGER_ONLY");
    });

  it("a read-only seat: sees everything, changes nothing", async () => {
    const rq = await call(w.ctx.app, w.ro.owner.token, w.ro.companyId,
      "POST", "/v1/helpdesk/policies", { name: { en: "S", ar: "" },
        targets: { low: { firstMin: 1, resolveMin: 2 },
          normal: { firstMin: 1, resolveMin: 2 },
          high: { firstMin: 1, resolveMin: 2 },
          urgent: { firstMin: 1, resolveMin: 2 } } });
    expect(rq.status, rq.text).toBe(201);
    const as = (m: string, p: string, b?: unknown) => call(w.ctx.app,
      w.ro.employee.token, w.ro.companyId, m, p, b);
    for (const p of [T, "/v1/helpdesk/queues", "/v1/helpdesk/policies",
      "/v1/helpdesk/settings", "/v1/helpdesk/audit"]) {
      const r = await as("GET", p);
      expect(r.status, `${p} ${r.text}`).toBe(200);
    }
    const make = await as("POST", T, staff);
    expect(code(make)).toBe("HELPDESK_READ_ONLY");
    const q = await as("POST", "/v1/helpdesk/queues", { name:
      { en: "X", ar: "" }, kind: "staff", members: [w.ro.owner.userId],
    lead: w.ro.owner.userId, policyId: rq.body.id });
    expect(code(q)).toBe("HELPDESK_MANAGER_ONLY");
  });
});
