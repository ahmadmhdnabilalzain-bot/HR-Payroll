import { beforeAll, describe, expect, it } from "vitest";
import {
  code,
  crmWorld,
  setCrmModule,
  type CrmWorld,
} from "./helpers/crm-world";
import { call } from "./helpers/test-app";

let w: CrmWorld;
const lead = { name: "Gulf Traders", source: "website",
  offerType: "product" };

beforeAll(async () => {
  w = await crmWorld("crma");
});

describe("crm module switch", () => {
  it("answers MODULE_OFF for a company that never switched it on",
    async () => {
      for (const [m, p] of [["GET", "/v1/crm/leads"],
        ["GET", "/v1/crm/settings"], ["GET", "/v1/crm/forecast"]]) {
        const r = await call(w.ctx.app, w.off.owner.token,
          w.off.companyId, m!, p!);
        expect(r.status, r.text).toBe(403);
        expect(code(r)).toBe("MODULE_OFF");
      }
      const post = await call(w.ctx.app, w.off.owner.token,
        w.off.companyId, "POST", "/v1/crm/leads", lead);
      expect(code(post)).toBe("MODULE_OFF");
    });

  it("switching it off again closes the routes again", async () => {
    await setCrmModule(w.ctx, w.other.companyId, w.other.owner.userId,
      false);
    const r = await call(w.ctx.app, w.other.owner.token,
      w.other.companyId, "GET", "/v1/crm/leads");
    expect(code(r)).toBe("MODULE_OFF");
    await setCrmModule(w.ctx, w.other.companyId, w.other.owner.userId,
      true);
    const back = await call(w.ctx.app, w.other.owner.token,
      w.other.companyId, "GET", "/v1/crm/leads");
    expect(back.status).toBe(200);
  });
});

describe("crm seats: one test per role", () => {
  it("sales manager (owner and hr): everything", async () => {
    for (const u of [w.s.owner, w.s.hr]) {
      const r = await w.by(u, "POST", "/v1/crm/leads", lead);
      expect(r.status, r.text).toBe(201);
      const seats = await w.by(u, "GET", "/v1/crm/seats");
      expect(seats.status).toBe(200);
    }
    const t = await w.by(w.s.hr, "PUT", "/v1/crm/settings",
      { templateId: "trading", edits: null });
    expect(t.status, t.text).toBe(200);
    const back = await w.by(w.s.hr, "PUT", "/v1/crm/settings",
      { templateId: "generic", edits: null });
    expect(back.status).toBe(200);
  });

  it("a sales_manager grant is a manager too", async () => {
    const r = await w.by(w.s.owner, "PUT",
      `/v1/crm/seats/${w.rep2.userId}`, { role: "sales_manager" });
    expect(r.status, r.text).toBe(200);
    const ok = await w.by(w.rep2, "PUT", "/v1/crm/settings",
      { templateId: "generic", edits: null });
    expect(ok.status, ok.text).toBe(200);
    await w.by(w.s.owner, "PUT", `/v1/crm/seats/${w.rep2.userId}`,
      { role: "sales_rep" });
  });

  it("sales rep: creates, edits own, never others, settings or seats",
    async () => {
      const mine = await w.by(w.rep, "POST", "/v1/crm/leads", lead);
      expect(mine.status, mine.text).toBe(201);
      expect(mine.body.owner).toBe(w.rep.userId);
      const edit = await w.by(w.rep, "PATCH",
        `/v1/crm/leads/${mine.body.id}`, { state: "working" });
      expect(edit.status, edit.text).toBe(200);
      // Another rep's lead: refused. A manager's: refused.
      const theirs = await w.by(w.rep2, "PATCH",
        `/v1/crm/leads/${mine.body.id}`, { note: "x" });
      expect(code(theirs)).toBe("CRM_NOT_OWNER");
      // A rep cannot hand a lead to someone else.
      const give = await w.by(w.rep, "POST", "/v1/crm/leads",
        { ...lead, owner: w.rep2.userId });
      expect(code(give)).toBe("CRM_MANAGER_ONLY");
      const set = await w.by(w.rep, "PUT", "/v1/crm/settings",
        { templateId: "trading", edits: null });
      expect(code(set)).toBe("CRM_MANAGER_ONLY");
      const seat = await w.by(w.rep, "PUT",
        `/v1/crm/seats/${w.rep2.userId}`, { role: "sales_manager" });
      expect(code(seat)).toBe("CRM_MANAGER_ONLY");
      // A manager reassigns.
      const re = await w.by(w.s.hr, "PATCH",
        `/v1/crm/leads/${mine.body.id}`, { owner: w.rep2.userId });
      expect(re.status, re.text).toBe(200);
      expect(re.body.owner).toBe(w.rep2.userId);
      // Reps read everything.
      const all = await w.by(w.rep, "GET", "/v1/crm/leads");
      expect(all.body.items.length).toBeGreaterThan(1);
    });

  it("finance read only: lists and reports, no write of any kind",
    async () => {
      for (const p of ["/v1/crm/leads", "/v1/crm/opportunities",
        "/v1/crm/quotes", "/v1/crm/forecast", "/v1/crm/renewals/due",
        "/v1/crm/reports/win-rate", "/v1/crm/settings",
        "/v1/crm/companies", "/v1/crm/contacts",
        "/v1/crm/activities", "/v1/crm/events"]) {
        const r = await w.by(w.read, "GET", p);
        expect(r.status, `${p} ${r.text}`).toBe(200);
      }
      for (const [p, body] of [["/v1/crm/leads", lead],
        ["/v1/crm/companies", { name: "X" }],
        ["/v1/crm/contacts", { name: "X" }]] as const) {
        const r = await w.by(w.read, "POST", p, body);
        expect(code(r), p).toBe("CRM_READ_ONLY");
      }
      const set = await w.by(w.read, "PUT", "/v1/crm/settings",
        { templateId: "trading", edits: null });
      expect(code(set)).toBe("CRM_MANAGER_ONLY");
    });

  it("no seat (the employee user): the wall on every route", async () => {
    for (const p of ["/v1/crm/leads", "/v1/crm/forecast",
      "/v1/crm/settings", "/v1/crm/seats"]) {
      const r = await w.by(w.none, "GET", p);
      expect(r.status, p).toBe(403);
      expect(code(r), p).toBe("CRM_NO_SEAT");
    }
    const post = await w.by(w.none, "POST", "/v1/crm/leads", lead);
    expect(code(post)).toBe("CRM_NO_SEAT");
  });

  it("a seat can be taken away again", async () => {
    const r = await w.by(w.s.owner, "PUT",
      `/v1/crm/seats/${w.read.userId}`, { role: null });
    expect(r.status, r.text).toBe(200);
    const gone = await w.by(w.read, "GET", "/v1/crm/leads");
    expect(code(gone)).toBe("CRM_NO_SEAT");
    const list = r.body.items as { userId: string; via: string }[];
    expect(list.some((x) => x.userId === w.read.userId)).toBe(false);
    expect(list.filter((x) => x.via === "membership").length)
      .toBeGreaterThanOrEqual(2);
  });

  it("a seat goes only to a member of this company", async () => {
    const r = await w.by(w.s.owner, "PUT",
      `/v1/crm/seats/${w.other.owner.userId}`, { role: "sales_rep" });
    expect(r.status).toBe(404);
    expect(code(r)).toBe("CRM_NOT_FOUND");
  });
});
