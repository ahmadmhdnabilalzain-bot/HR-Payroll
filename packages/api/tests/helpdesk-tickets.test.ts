import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import {
  code,
  helpdeskWorld,
  type HelpdeskWorld,
} from "./helpers/helpdesk-world";

let w: HelpdeskWorld;
const T = "/v1/helpdesk/tickets";
const staff = { subject: "VPN is slow", body: "It drops often",
  kind: "staff" };
const targets = (f: number, r: number) => ({ low: { firstMin: f,
  resolveMin: r }, normal: { firstMin: f, resolveMin: r },
high: { firstMin: f, resolveMin: r }, urgent: { firstMin: f,
  resolveMin: r } });

/** Audit actions for a ticket, oldest first. */
async function actions(id: string): Promise<string[]> {
  const r = await w.by(w.s.owner, "GET",
    `/v1/helpdesk/audit?ticketId=${id}`);
  return r.body.items.map((x: { action: string }) => x.action).reverse();
}

beforeAll(async () => {
  w = await helpdeskWorld("hdt");
});

describe("opening a ticket", () => {
  it("routes by the words, picks a priority, assigns round robin",
    async () => {
      const a = await w.by(w.agent, "POST", T, { subject: "Laptop dead",
        body: "It failed and the screen is black", kind: "staff" });
      expect(a.status, a.text).toBe(201);
      const t = a.body.ticket;
      expect(t.ref).toMatch(/^HD-\d{4}$/);
      expect(t.queueId).toBe(w.staffQueue);
      expect(t.routedBy).toBe("word:laptop|word:failed");
      expect(t.priority).toBe("high");
      expect(t.status).toBe("open");
      expect([w.agent.userId, w.it.userId]).toContain(t.assignee);
      const b = await w.by(w.agent, "POST", T, staff);
      expect(b.body.ticket.assignee).not.toBe(t.assignee);
      expect(b.body.ticket.ref).not.toBe(t.ref);
      expect(a.body.messages.map((m: { kind: string }) => m.kind))
        .toEqual(["customer", "system"]);
    });

  it("falls back to the first queue of the kind, and refuses none",
    async () => {
      const r = await w.by(w.agent, "POST", T, { subject: "Anything",
        body: "Nothing special", kind: "customer" });
      expect(r.body.ticket.queueId).toBe(w.customerQueue);
      expect(r.body.ticket.routedBy).toBe("default|default");
      const bad = await w.by(w.agent, "POST", T, { ...staff,
        queueId: w.customerQueue });
      expect(code(bad)).toBe("HELPDESK_QUEUE_KIND");
      const gone = await w.by(w.agent, "POST", T, { ...staff,
        queueId: "7c0e0f84-0000-4000-8000-0000000000aa" });
      expect(code(gone)).toBe("HELPDESK_NOT_FOUND");
    });

  it("refuses a body that says nothing, and an unknown employee",
    async () => {
      const r = await w.by(w.agent, "POST", T, { ...staff,
        subject: "\u0007 " });
      expect(code(r)).toBe("VALIDATION_FAILED");
      const e = await w.by(w.agent, "POST", T, { ...staff,
        employeeId: "7c0e0f84-0000-4000-8000-0000000000bb" });
      expect(code(e)).toBe("HELPDESK_NOT_MEMBER");
    });
});

describe("the thread and its states", () => {
  it("replies, pauses, resumes, resolves and closes with a survey",
    async () => {
      const t = (await w.by(w.req, "POST", T, staff)).body.ticket;
      const id = t.id;
      const rep = await w.by(w.agent, "POST", `${T}/${id}/reply`,
        { text: "Please restart it", then: "pending" });
      expect(rep.status, rep.text).toBe(200);
      expect(rep.body.ticket.status).toBe("pending");
      expect(rep.body.ticket.firstResponseAt).not.toBeNull();
      expect(rep.body.ticket.pauses).toHaveLength(1);
      expect(rep.body.ticket.pauses[0].to).toBeNull();
      const back = await w.by(w.agent, "POST", `${T}/${id}/status`,
        { status: "open" });
      expect(back.body.ticket.pauses[0].to).not.toBeNull();
      const res = await w.by(w.agent, "POST", `${T}/${id}/status`,
        { status: "resolved" });
      expect(res.body.ticket.resolvedAt).not.toBeNull();
      const skip = await w.by(w.agent, "POST", `${T}/${id}/status`,
        { status: "pending" });
      expect(code(skip)).toBe("HELPDESK_BAD_TRANSITION");
      const cl = await w.by(w.agent, "POST", `${T}/${id}/status`,
        { status: "closed" });
      expect(cl.body.ticket.survey.score).toBeNull();
      const again = await w.by(w.agent, "POST", `${T}/${id}/reply`,
        { text: "More" });
      expect(code(again)).toBe("HELPDESK_TICKET_CLOSED");
      const notes = await w.by(w.agent, "POST", `${T}/${id}/note`,
        { text: "Closed, kept for the file" });
      expect(notes.status).toBe(200);
      expect(await actions(id)).toEqual(["ticket-created",
        "ticket-replied", "status-changed", "status-changed",
        "status-changed", "note-added"]);
    });

  it("a reply cannot jump to a status the table does not allow",
    async () => {
      const id = (await w.by(w.req, "POST", T, staff)).body.ticket.id;
      await w.by(w.agent, "POST", `${T}/${id}/status`,
        { status: "resolved" });
      const r = await w.by(w.agent, "POST", `${T}/${id}/reply`,
        { text: "x", then: "pending" });
      expect(code(r)).toBe("HELPDESK_BAD_TRANSITION");
    });

  it("an internal note never reaches the requester", async () => {
    const id = (await w.by(w.req, "POST", T, staff)).body.ticket.id;
    await w.by(w.agent, "POST", `${T}/${id}/note`,
      { text: "Secret: check the logs" });
    await w.by(w.agent, "POST", `${T}/${id}/reply`,
      { text: "Looking into it" });
    const mine = await w.by(w.req, "GET", `${T}/${id}`);
    expect(mine.status, mine.text).toBe(200);
    const kinds = mine.body.messages.map((m: { kind: string }) => m.kind);
    expect(kinds).not.toContain("note");
    expect(kinds).toContain("reply");
    expect(mine.text).not.toContain("Secret");
    const theirs = await w.by(w.agent, "GET", `${T}/${id}`);
    expect(theirs.body.messages.map((m: { kind: string }) => m.kind))
      .toContain("note");
    // Not even by way of the replies to a write.
    const again = await w.by(w.agent, "POST", `${T}/${id}/note`,
      { text: "Second secret" });
    expect(again.status).toBe(200);
    expect((await w.by(w.req, "GET", `${T}/${id}`)).text)
      .not.toContain("secret");
  });

  it("assigns inside the queue; a manager may go outside it",
    async () => {
      const id = (await w.by(w.req, "POST", T, staff)).body.ticket.id;
      const ok = await w.by(w.agent, "POST", `${T}/${id}/assign`,
        { to: w.it.userId });
      expect(ok.body.ticket.assignee).toBe(w.it.userId);
      const outside = await w.by(w.agent, "POST", `${T}/${id}/assign`,
        { to: w.req2.userId });
      expect(code(outside)).toBe("HELPDESK_NOT_MEMBER");
      const mgr = await w.by(w.s.hr, "POST", `${T}/${id}/assign`,
        { to: w.req2.userId });
      expect(mgr.body.ticket.assignee).toBe(w.req2.userId);
      const none = await w.by(w.s.hr, "POST", `${T}/${id}/assign`,
        { to: null });
      expect(none.body.ticket.assignee).toBeNull();
      const stranger = await w.by(w.s.hr, "POST", `${T}/${id}/assign`,
        { to: "7c0e0f84-0000-4000-8000-0000000000cc" });
      expect(code(stranger)).toBe("HELPDESK_NOT_MEMBER");
    });

  it("escalates by hand with a reason", async () => {
    const id = (await w.by(w.req, "POST", T, staff)).body.ticket.id;
    const none = await w.by(w.agent, "POST", `${T}/${id}/escalate`,
      { to: w.s.hr.userId, reason: "\u0007" });
    expect(code(none)).toBe("VALIDATION_FAILED");
    const r = await w.by(w.agent, "POST", `${T}/${id}/escalate`,
      { to: w.s.hr.userId, reason: "Needs a decision" });
    expect(r.body.ticket.escalatedTo).toBe(w.s.hr.userId);
    expect(r.body.ticket.escalationReason).toBe("Needs a decision");
  });

  it("the survey is answered once, by the person it was for",
    async () => {
      const id = (await w.by(w.req, "POST", T, staff)).body.ticket.id;
      const early = await w.by(w.req, "POST", `${T}/${id}/survey`,
        { score: 5 });
      expect(code(early)).toBe("HELPDESK_SURVEY_STATE");
      for (const s of ["resolved", "closed"]) {
        await w.by(w.agent, "POST", `${T}/${id}/status`, { status: s });
      }
      const other = await w.by(w.req2, "POST", `${T}/${id}/survey`,
        { score: 1 });
      expect(code(other)).toBe("HELPDESK_NOT_FOUND");
      const bad = await w.by(w.req, "POST", `${T}/${id}/survey`,
        { score: 6 });
      expect(bad.status).toBe(400);
      const ok = await w.by(w.req, "POST", `${T}/${id}/survey`,
        { score: 4, comment: "Quick" });
      expect(ok.status, ok.text).toBe(200);
      expect(ok.body.ticket.survey).toMatchObject({ score: 4,
        comment: "Quick", by: w.req.userId });
      const twice = await w.by(w.req, "POST", `${T}/${id}/survey`,
        { score: 5 });
      expect(code(twice)).toBe("HELPDESK_SURVEY_STATE");
      expect((await actions(id)).slice(-1)).toEqual(["survey-answered"]);
    });
});

describe("service level state", () => {
  it("is computed with the engine and escalates by itself", async () => {
    const pol = await w.by(w.s.owner, "POST", "/v1/helpdesk/policies",
      { name: { en: "Round the clock", ar: "" }, calendar: "always",
        targets: targets(60, 120) });
    const q = await w.by(w.s.owner, "POST", "/v1/helpdesk/queues", {
      name: { en: "Always", ar: "" }, kind: "staff",
      members: [w.agent.userId], lead: w.agent.userId, auto: "manual",
      policyId: pol.body.id, keywords: ["zzz"] });
    const made = await w.by(w.agent, "POST", T, { ...staff,
      queueId: q.body.id, priority: "normal" });
    const id = made.body.ticket.id;
    const at = (m: number) => w.ctx.clock.advance(m * 60_000);
    const sla = async () => (await w.by(w.agent, "GET",
      `${T}/${id}/sla`)).body;
    let s = await sla();
    expect(s.policyId).toBe(pol.body.id);
    expect(s.first).toMatchObject({ target: 60, used: 0, state: "ok" });
    expect(s.first.dueAt).toBe(new Date(Date.parse(s.at) + 3_600_000)
      .toISOString());
    at(50);
    s = await sla();
    expect(s.first.state).toBe("warning");
    expect(s.level).toBe(1);
    at(20);
    s = await sla();
    expect(s.first.state).toBe("breached");
    expect(s.badge).toBe("breached");
    expect(s.level).toBe(2);
    // The next write marks it, notes it and raises the priority.
    const n = await w.by(w.agent, "POST", `${T}/${id}/note`,
      { text: "late" });
    expect(n.body.ticket.autoLevel).toBe(0);
    const a = await w.by(w.agent, "POST", `${T}/${id}/assign`,
      { to: w.agent.userId });
    expect(a.body.ticket.autoLevel).toBe(2);
    expect(a.body.ticket.priority).toBe("high");
    expect(a.body.messages.map((m: { key: string }) => m.key))
      .toContain("auto2");
    expect(await actions(id)).toContain("auto-escalated");
    // A reply stops the first response clock; the pause stops the other.
    const r = await w.by(w.agent, "POST", `${T}/${id}/reply`,
      { text: "Sorry", then: "pending" });
    expect(r.status).toBe(200);
    at(30);
    s = await sla();
    expect(s.first.state).toBe("late");
    expect(s.resolve.state).toBe("paused");
    expect(s.resolve.dueAt).toBeNull();
  });
});

describe("queues, policies and hours", () => {
  it("a manager saves them; the rules refuse a bad one", async () => {
    const own = w.s.owner;
    const ok = await w.by(own, "PUT", `/v1/helpdesk/queues/${w.staffQueue}`,
      { name: { en: "IT desk", ar: "" }, kind: "staff",
        members: [w.agent.userId], lead: w.agent.userId, auto: "manual",
        policyId: w.policy, keywords: ["VPN", " vpn ", "Mouse"] });
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body.keywords).toEqual(["vpn", "mouse"]);
    expect(ok.body.members).toEqual([w.agent.userId]);
    const base = { name: { en: "Q", ar: "" }, kind: "staff",
      members: [w.agent.userId], lead: w.agent.userId,
      policyId: w.policy };
    const lead = await w.by(own, "POST", "/v1/helpdesk/queues",
      { ...base, lead: w.s.hr.userId });
    expect(code(lead)).toBe("HELPDESK_BAD_QUEUE");
    const pol = await w.by(own, "POST", "/v1/helpdesk/queues",
      { ...base, policyId: "7c0e0f84-0000-4000-8000-0000000000dd" });
    expect(code(pol)).toBe("HELPDESK_BAD_POLICY");
    const mem = await w.by(own, "POST", "/v1/helpdesk/queues", { ...base,
      members: [w.agent.userId, "7c0e0f84-0000-4000-8000-0000000000ee"] });
    expect(code(mem)).toBe("HELPDESK_NOT_MEMBER");
    const kind = await w.by(own, "PUT",
      `/v1/helpdesk/queues/${w.staffQueue}`, { ...base, kind: "customer" });
    expect(code(kind)).toBe("HELPDESK_QUEUE_KIND");
    const list = await w.by(own, "GET", "/v1/helpdesk/queues");
    expect(list.body.items.length).toBeGreaterThanOrEqual(2);
    const miss = await w.by(own, "PUT",
      "/v1/helpdesk/queues/7c0e0f84-0000-4000-8000-0000000000ff", base);
    expect(code(miss)).toBe("HELPDESK_NOT_FOUND");
  });

  it("a policy needs a resolution target no shorter than the first",
    async () => {
      const bad = await w.by(w.s.owner, "PUT",
        `/v1/helpdesk/policies/${w.policy}`, { name: { en: "P", ar: "" },
          targets: targets(100, 50) });
      expect(code(bad)).toBe("HELPDESK_BAD_POLICY");
      const ok = await w.by(w.s.owner, "PUT",
        `/v1/helpdesk/policies/${w.policy}`, { name: { en: "P2", ar: "" },
          calendar: "business", targets: targets(100, 500) });
      expect(ok.status, ok.text).toBe(200);
      expect(ok.body.name.en).toBe("P2");
      expect((await w.by(w.s.owner, "GET", "/v1/helpdesk/policies"))
        .body.items.length).toBeGreaterThanOrEqual(1);
    });

  it("the hours must open before they close", async () => {
    const r = await w.by(w.s.owner, "PUT", "/v1/helpdesk/settings",
      { workDays: [1], startMin: 600, endMin: 600, warnPct: 75 });
    expect(code(r)).toBe("HELPDESK_BAD_SETTINGS");
    const g = await w.by(w.s.owner, "GET", "/v1/helpdesk/settings");
    expect(g.body.warnPct).toBe(75);
  });
});

describe("audit rows and the tables behind them", () => {
  it("every write leaves its audit row; a refusal leaves none",
    async () => {
      const before = (await w.by(w.s.owner, "GET",
        "/v1/helpdesk/audit")).body.items.length;
      const id = (await w.by(w.agent, "POST", T, staff)).body.ticket.id;
      await w.by(w.agent, "POST", `${T}/${id}/note`, { text: "n" });
      const refused = await w.by(w.agent, "POST", `${T}/${id}/status`,
        { status: "closed" });
      expect(code(refused)).toBe("HELPDESK_BAD_TRANSITION");
      const all = (await w.by(w.s.owner, "GET",
        "/v1/helpdesk/audit")).body.items;
      expect(all.length).toBe(before + 2);
      expect(all[0]).toMatchObject({ action: "note-added", ticketId: id,
        by: w.agent.userId });
      expect(Object.keys(all[0]).sort())
        .toEqual(["action", "at", "by", "id", "ticketId"]);
      const mine = await w.by(w.s.owner, "GET",
        `/v1/helpdesk/audit?ticketId=${id}`);
      expect(mine.body.items).toHaveLength(2);
    });

  it("the audit trail never holds a message's text", async () => {
    const id = (await w.by(w.req, "POST", T, { ...staff,
      body: "Zebra-Marker-9917" })).body.ticket.id;
    await w.by(w.agent, "POST", `${T}/${id}/note`,
      { text: "Quokka-Marker-4412" });
    const rows = await withTenant(w.ctx.deps.db, { companyId:
      w.s.companyId, userId: w.s.owner.userId }, (tx) =>
      tx.query<Record<string, unknown>>(
        "SELECT * FROM helpdesk_audit WHERE company_id = $1",
        [w.s.companyId]));
    expect(rows.length).toBeGreaterThan(5);
    const text = JSON.stringify(rows, (_k, v) =>
      typeof v === "bigint" ? v.toString() : v);
    expect(text).not.toContain("Zebra-Marker");
    expect(text).not.toContain("Quokka-Marker");
  });

  it("messages and audit lines are insert and select only", async () => {
    const grants = await w.ctx.deps.db.query<{ table_name: string;
      privilege_type: string }>(
      `SELECT table_name, privilege_type
       FROM information_schema.role_table_grants
       WHERE grantee = 'payroll_app' AND table_name LIKE 'helpdesk_%'`);
    const of = (t: string) => grants.filter((g) => g.table_name === t)
      .map((g) => g.privilege_type).sort();
    expect(of("helpdesk_messages")).toEqual(["INSERT", "SELECT"]);
    expect(of("helpdesk_audit")).toEqual(["INSERT", "SELECT"]);
    expect(of("helpdesk_tickets")).not.toContain("DELETE");
    expect(grants.some((g) => g.privilege_type === "DELETE")).toBe(false);
  });

  it("another company never sees these tickets or queues", async () => {
    const id = (await w.by(w.agent, "POST", T, staff)).body.ticket.id;
    const other = await w.ctx.app.request(`${T}/${id}`, { headers: {
      authorization: `Bearer ${w.ro.owner.token}`,
      "x-company-id": w.ro.companyId } });
    expect(other.status).toBe(404);
  });
});

describe("review fixes", () => {
  const sql = <R>(q: string, a: unknown[]) => withTenant(w.ctx.deps.db,
    { companyId: w.s.companyId, userId: w.s.owner.userId },
    (tx) => tx.query<R & Record<string, unknown>>(q, a));

  it("a requester never gets internal fields or lines", async () => {
    const made = await w.by(w.req, "POST", T, staff);
    const id = made.body.ticket.id;
    const internal = (t: Record<string, unknown>) => {
      expect(t["assignee"]).toBeNull();
      expect(t["escalatedTo"]).toBeNull();
      expect(t["escalationReason"]).toBe("");
      expect(t["routedBy"]).toBe("");
      expect(t["autoLevel"]).toBe(0);
      expect(t["pauses"]).toEqual([]);
    };
    internal(made.body.ticket);
    await w.by(w.agent, "POST", `${T}/${id}/escalate`,
      { to: w.s.hr.userId, reason: "Needs a decision" });
    await w.by(w.agent, "POST", `${T}/${id}/reply`,
      { text: "Restart it", then: "pending" });
    const mine = await w.by(w.req, "GET", `${T}/${id}`);
    internal(mine.body.ticket);
    const keys = mine.body.messages.map((m: { kind: string;
      key: string }) => m.kind === "system" ? m.key : m.kind);
    for (const k of keys) {
      expect(["customer", "reply", "status-open", "status-resolved",
        "status-closed", "reopened-by-reply", "survey"]).toContain(k);
    }
    expect(keys).toContain("reply");
    const list = await w.by(w.req, "GET", T);
    expect(list.body.items.length).toBeGreaterThan(0);
    for (const t of list.body.items) internal(t);
    const staffView = await w.by(w.agent, "GET", `${T}/${id}`);
    expect(staffView.body.ticket.escalatedTo).toBe(w.s.hr.userId);
    const sla = await w.by(w.req, "GET", `${T}/${id}/sla`);
    expect(code(sla)).toBe("HELPDESK_AGENT_ONLY");
  });

  it("closing a resolved ticket keeps resolved_at", async () => {
    const id = (await w.by(w.req, "POST", T, staff)).body.ticket.id;
    const res = await w.by(w.agent, "POST", `${T}/${id}/status`,
      { status: "resolved" });
    const at = res.body.ticket.resolvedAt;
    expect(at).not.toBeNull();
    w.ctx.clock.advance(60_000);
    const cl = await w.by(w.agent, "POST", `${T}/${id}/status`,
      { status: "closed" });
    expect(cl.body.ticket.resolvedAt).toBe(at);
    const bad = await sql(
      `UPDATE helpdesk_tickets SET resolved_at = NULL
       WHERE company_id = $1 AND id = $2 AND status = 'closed'`,
      [w.s.companyId, id]).then(() => "ok", () => "refused");
    expect(bad).toBe("ok");
    const chk = await sql(
      `UPDATE helpdesk_tickets SET status = 'resolved', resolved_at = NULL
       WHERE company_id = $1 AND id = $2`, [w.s.companyId, id])
      .then(() => "ok", () => "refused");
    expect(chk).toBe("refused");
  });

  it("a stale move or a second survey answer is a conflict",
    async () => {
      const id = (await w.by(w.req, "POST", T, staff)).body.ticket.id;
      const a = w.by(w.agent, "POST", `${T}/${id}/status`,
        { status: "resolved" });
      const b = w.by(w.s.hr, "POST", `${T}/${id}/status`,
        { status: "resolved" });
      const rs = await Promise.all([a, b]);
      expect(rs.map((r) => r.status).sort()).toEqual([200, 409]);
      await w.by(w.agent, "POST", `${T}/${id}/status`,
        { status: "closed" });
      const s = await Promise.all([1, 5].map((score) =>
        w.by(w.req, "POST", `${T}/${id}/survey`, { score })));
      expect(s.map((r) => r.status).sort()).toEqual([200, 409]);
    });

  it("a requester's own ticket takes the staff channel and own name",
    async () => {
      const r = await w.by(w.req, "POST", T, { ...staff, channel: "email",
        requesterEmail: "x@y.com", customerRef: "C-1",
        requesterName: "Someone Else" });
      expect(r.status, r.text).toBe(201);
      const t = r.body.ticket;
      expect(t.channel).toBe("staff");
      expect(t.requesterEmail).toBe("");
      expect(t.customerRef).toBe("");
      const [u] = await sql<{ n: string }>(
        "SELECT display_name AS n FROM users WHERE id = $1",
        [w.req.userId]);
      expect(t.requesterName).toBe(u!["n"]);
    });

  it("automatic assignment skips a revoked member", async () => {
    const q = await w.by(w.s.owner, "POST", "/v1/helpdesk/queues", {
      name: { en: "Rota", ar: "" }, kind: "staff",
      members: [w.it.userId, w.agent.userId], lead: w.agent.userId,
      auto: "round-robin", policyId: w.policy, keywords: ["zzrota"] });
    await sql(`UPDATE memberships SET revoked_at = now()
      WHERE company_id = $1 AND user_id = $2`,
    [w.s.companyId, w.it.userId]);
    try {
      for (let n = 0; n < 3; n++) {
        const t = (await w.by(w.agent, "POST", T, { ...staff,
          queueId: q.body.id })).body.ticket;
        expect(t.assignee).not.toBe(w.it.userId);
        expect(t.assignee).toBe(w.agent.userId);
      }
    } finally {
      await sql(`UPDATE memberships SET revoked_at = NULL
        WHERE company_id = $1 AND user_id = $2`,
      [w.s.companyId, w.it.userId]);
    }
  });

  it("the IT seat lists only the policies of staff queues", async () => {
    const pol = await w.by(w.s.owner, "POST", "/v1/helpdesk/policies",
      { name: { en: "Customers only", ar: "" }, targets: targets(60, 120) });
    await w.by(w.s.owner, "POST", "/v1/helpdesk/queues", { name:
      { en: "Cust2", ar: "" }, kind: "customer", members: [w.agent.userId],
    lead: w.agent.userId, auto: "manual", policyId: pol.body.id,
    keywords: [] });
    const it = await w.by(w.it, "GET", "/v1/helpdesk/policies");
    const ids = it.body.items.map((p: { id: string }) => p.id);
    expect(ids).toContain(w.policy);
    expect(ids).not.toContain(pol.body.id);
    const all = await w.by(w.s.owner, "GET", "/v1/helpdesk/policies");
    expect(all.body.items.map((p: { id: string }) => p.id))
      .toContain(pol.body.id);
  });

  it("a user with no membership row is forbidden", async () => {
    const r = await w.by(w.s.owner, "GET", "/v1/helpdesk/seat");
    expect(r.status).toBe(200);
    await sql(`UPDATE memberships SET revoked_at = now()
      WHERE company_id = $1 AND user_id = $2`,
    [w.s.companyId, w.req2.userId]);
    const gone = await w.by(w.req2, "GET", "/v1/helpdesk/seat");
    expect([401, 403]).toContain(gone.status);
  });
});
