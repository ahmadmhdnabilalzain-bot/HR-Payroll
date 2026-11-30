import { forecast, forecastRows } from "@payroll/engine/crm";
import { beforeAll, describe, expect, it } from "vitest";
import { code, crmWorld, useTemplate, type CrmWorld } from
  "./helpers/crm-world";

let w: CrmWorld;
const a = () => w.rep;

beforeAll(async () => {
  w = await crmWorld("crmp");
  await useTemplate(w, "bank-products");
});

async function lead(extra: Record<string, unknown> = {}) {
  const r = await w.by(a(), "POST", "/v1/crm/leads", { name: "Al Noor",
    contactName: "Sara", source: "referral", offerType: "card", ...extra });
  expect(r.status, r.text).toBe(201);
  return r.body;
}

async function converted() {
  const l = await lead();
  const r = await w.by(a(), "POST", `/v1/crm/leads/${l.id}/convert`,
    { opportunity: { value: 2_000_000, closeBy: "2026-06-30" } });
  expect(r.status, r.text).toBe(201);
  return r.body;
}

const move = (id: string, body: unknown) =>
  w.by(a(), "POST", `/v1/crm/opportunities/${id}/move`, body);

const attach = (id: string, kind: string) => w.by(a(), "POST",
  "/v1/crm/attachments", { kind, name: `${kind}.pdf`,
    recordKind: "opportunity", recordId: id });

describe("tenant isolation", () => {
  it("company B cannot read or list company A's lead", async () => {
    const l = await lead();
    const asB = (path: string) => w.ctx.app.request(path, { headers: {
      authorization: `Bearer ${w.other.owner.token}`,
      "x-company-id": w.other.companyId } });
    const one = await asB(`/v1/crm/leads/${l.id}`);
    expect(one.status).toBe(404);
    const list = await (await asB("/v1/crm/leads")).json() as
      { items: unknown[] };
    expect(list.items).toEqual([]);
    const patch = await w.ctx.app.request(`/v1/crm/leads/${l.id}`, {
      method: "PATCH", headers: { authorization:
        `Bearer ${w.other.owner.token}`,
      "x-company-id": w.other.companyId,
      "content-type": "application/json" },
      body: JSON.stringify({ note: "mine now" }) });
    expect(patch.status).toBe(404);
  });
});

describe("lead to won", () => {
  it("converts a lead into company, contact and opportunity", async () => {
    const c = await converted();
    expect(c.lead.state).toBe("converted");
    expect(c.lead.oppId).toBe(c.opportunity.id);
    expect(c.opportunity).toMatchObject({ stage: "new", value: 2_000_000,
      companyId: c.company.id, contactId: c.contact.id,
      leadId: c.lead.id, owner: w.rep.userId });
    expect(c.contact.name).toBe("Sara");
    const again = await w.by(a(), "POST",
      `/v1/crm/leads/${c.lead.id}/convert`, { opportunity: {
        value: 1, closeBy: "2026-06-30" } });
    expect(code(again)).toBe("CRM_LEAD_CLOSED");
  });

  it("the gate refuses a stage whose attachment is missing", async () => {
    const { opportunity: o } = await converted();
    expect((await move(o.id, { stage: "contacted" })).status).toBe(200);
    // meeting needs the salary-band field.
    const noField = await move(o.id, { stage: "meeting" });
    expect(code(noField)).toBe("CRM_STAGE_GATE");
    expect(noField.body.error.message).toContain("salary-band");
    const upd = await w.by(a(), "PATCH", `/v1/crm/opportunities/${o.id}`,
      { values: { "salary-band": "a" } });
    expect(upd.status, upd.text).toBe(200);
    expect((await move(o.id, { stage: "meeting" })).status).toBe(200);
    // application needs two attachments: refused with neither, then one.
    const none = await move(o.id, { stage: "application" });
    expect(code(none)).toBe("CRM_STAGE_GATE");
    expect(none.body.error.message).toContain("application-form");
    await attach(o.id, "application-form");
    const one = await move(o.id, { stage: "application" });
    expect(code(one)).toBe("CRM_STAGE_GATE");
    expect(one.body.error.message).toContain("identity-seen");
    await attach(o.id, "identity-seen");
    const ok = await move(o.id, { stage: "application" });
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body.opportunity.stage).toBe("application");
    expect((await move(o.id, { stage: "nowhere" })).status).toBe(422);
  });

  it("won creates the renewal with the right dates and a reminder",
    async () => {
      const { opportunity: o } = await converted();
      await attach(o.id, "signed-offer");
      const r = await move(o.id, { stage: "won" });
      expect(r.status, r.text).toBe(200);
      expect(r.body.opportunity.closedOn).toBe("2026-03-01");
      // A card runs 12 months; the reminder is 30 days before.
      expect(r.body.renewal).toMatchObject({ oppId: o.id, state: "open",
        dueOn: "2027-03-01", remindOn: "2027-01-30",
        owner: w.rep.userId });
      const tasks = await w.by(a(), "GET", "/v1/crm/activities" +
        `?recordKind=renewal&recordId=${r.body.renewal.id}`);
      expect(tasks.body.items).toHaveLength(1);
      expect(tasks.body.items[0]).toMatchObject({ kind: "task",
        origin: "renewal", due: "2027-01-30" });
      // A closed opportunity stays closed.
      const back = await move(o.id, { stage: "new" });
      expect(code(back)).toBe("CRM_OPP_CLOSED");
      const g = await w.by(a(), "GET", `/v1/crm/opportunities/${o.id}`);
      expect(g.body.renewal.dueOn).toBe("2027-03-01");
    });

  it("lost needs one of the lost reasons", async () => {
    const { opportunity: o } = await converted();
    const bare = await move(o.id, { stage: "lost" });
    expect(code(bare)).toBe("CRM_LOST_REASON_REQUIRED");
    const bad = await move(o.id, { stage: "lost", lostReason: "mood" });
    expect(code(bad)).toBe("CRM_LOST_REASON_REQUIRED");
    const ok = await move(o.id, { stage: "lost",
      lostReason: "other-bank" });
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body.opportunity).toMatchObject({ lostReason: "other-bank",
      closedOn: "2026-03-01" });
    expect(ok.body.renewal).toBeNull();
  });

  it("a disqualified lead needs a reason too", async () => {
    const l = await lead();
    const bare = await w.by(a(), "PATCH", `/v1/crm/leads/${l.id}`,
      { state: "disqualified" });
    expect(code(bare)).toBe("CRM_LOST_REASON_REQUIRED");
    const ok = await w.by(a(), "PATCH", `/v1/crm/leads/${l.id}`,
      { state: "disqualified", reason: "not-eligible" });
    expect(ok.body).toMatchObject({ state: "disqualified",
      reason: "not-eligible" });
  });

  it("refuses codes the template does not know", async () => {
    for (const bad of [{ source: "carrier-pigeon" },
      { offerType: "yacht" }, { values: { nope: 1 } }]) {
      const r = await w.by(a(), "POST", "/v1/crm/leads", { name: "X",
        source: "referral", offerType: "card", ...bad });
      expect(code(r)).toBe("CRM_UNKNOWN_CODE");
    }
  });
});

describe("forecast, renewals, win rate", () => {
  it("the forecast endpoint equals the engine on the same rows",
    async () => {
      const all = await w.by(a(), "GET", "/v1/crm/opportunities");
      const opps = all.body.items as { id: string; stage: string;
        value: number }[];
      const tpl = (await w.by(a(), "GET", "/v1/crm/settings")).body
        .template;
      const f = await w.by(a(), "GET", "/v1/crm/forecast");
      expect(f.status, f.text).toBe(200);
      const { rows, ...head } = f.body;
      expect(head).toEqual(forecast(opps, tpl.stages));
      const want = forecastRows(opps, tpl.stages);
      expect([...rows].sort((x: { id: string }, y: { id: string }) =>
        x.id < y.id ? -1 : 1)).toEqual([...want].sort((x, y) =>
        x.id < y.id ? -1 : 1));
      expect(head.wonCount).toBeGreaterThan(0);
      expect(head.openValue).toBeGreaterThan(0);
    });

  it("lists the renewals due within a window, with their status",
    async () => {
      const wide = await w.by(a(), "GET",
        "/v1/crm/renewals/due?withinDays=400");
      expect(wide.status, wide.text).toBe(200);
      expect(wide.body.items.length).toBeGreaterThan(0);
      expect(wide.body.items[0]).toMatchObject({ status: "not-due",
        renewal: { dueOn: "2027-03-01" } });
      expect(typeof wide.body.items[0].oppName).toBe("string");
      const soon = await w.by(a(), "GET",
        "/v1/crm/renewals/due?withinDays=30");
      expect(soon.body.items).toEqual([]);
      // Bring one renewal near: the reminder window has opened.
      await w.ctx.deps.db.query(
        `UPDATE crm_renewals SET due_on = '2026-03-20',
           remind_on = '2026-02-18' WHERE id = $1`,
        [wide.body.items[0].renewal.id]);
      const later = await w.by(a(), "GET",
        "/v1/crm/renewals/due?withinDays=30");
      expect(later.body.items).toHaveLength(1);
      expect(later.body.items[0].status).toBe("reminder");
      await w.ctx.deps.db.query(
        `UPDATE crm_renewals SET due_on = '2026-02-20',
           remind_on = '2026-01-21' WHERE id = $1`,
        [wide.body.items[0].renewal.id]);
      const over = await w.by(a(), "GET",
        "/v1/crm/renewals/due?withinDays=0");
      expect(over.body.items[0].status).toBe("overdue");
    });

  it("the win rate counts won against closed", async () => {
    const r = await w.by(a(), "GET", "/v1/crm/reports/win-rate");
    expect(r.status, r.text).toBe(200);
    expect(r.body.won).toBeGreaterThan(0);
    expect(r.body.lost).toBeGreaterThan(0);
    expect(r.body.rateBp).toBe(Math.round(r.body.won * 10_000 /
      r.body.closed));
    expect(r.body.cycleDays).toBe(0);
    const none = await w.by(a(), "GET",
      "/v1/crm/reports/win-rate?from=2030-01-01");
    expect(none.body).toMatchObject({ closed: 0, rateBp: null });
  });
});

describe("a template is data: a fifth one by edits alone", () => {
  it("runs a lead through a pipeline no code knows", async () => {
    const stages = [
      { id: "enquiry", label: { en: "Enquiry", ar: "استفسار" },
        probability: 20, kind: "open", requiredAttachments: [],
        requiredFields: [] },
      { id: "site-survey", label: { en: "Survey", ar: "معاينة" },
        probability: 60, kind: "open", requiredAttachments: ["photo"],
        requiredFields: [] },
      { id: "done", label: { en: "Done", ar: "تم" }, probability: 100,
        kind: "won", requiredAttachments: [], requiredFields: [] },
      { id: "dropped", label: { en: "Dropped", ar: "ملغي" },
        probability: 0, kind: "lost", requiredAttachments: [],
        requiredFields: [] }];
    // The shipped trading template has the attachment kinds we reuse.
    const trading = await w.by(w.s.owner, "PUT", "/v1/crm/settings",
      { templateId: "trading", edits: { stages: stages.map((s) =>
        s.id === "site-survey" ? { ...s, requiredAttachments:
          ["site-plan"] } : s) } });
    expect(trading.status, trading.text).toBe(200);
    const l = await w.by(w.s.owner, "POST", "/v1/crm/leads", { name: "Z",
      source: "walk-in", offerType: "cement" });
    const c = await w.by(w.s.owner, "POST",
      `/v1/crm/leads/${l.body.id}/convert`, { opportunity: {
        value: 500_000, closeBy: "2026-09-01" } });
    expect(c.body.opportunity.stage).toBe("enquiry");
    const mv = (stage: string) => w.by(w.s.owner, "POST",
      `/v1/crm/opportunities/${c.body.opportunity.id}/move`, { stage });
    expect(code(await mv("site-survey"))).toBe("CRM_STAGE_GATE");
    await w.by(w.s.owner, "POST", "/v1/crm/attachments", { kind:
      "site-plan", name: "plan.pdf", recordKind: "opportunity",
    recordId: c.body.opportunity.id });
    expect((await mv("site-survey")).status).toBe(200);
    const won = await mv("done");
    expect(won.body.opportunity.stage).toBe("done");
    await useTemplate(w, "bank-products");
  });
});
