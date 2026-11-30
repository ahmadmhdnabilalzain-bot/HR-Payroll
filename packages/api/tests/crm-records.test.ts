import { beforeAll, describe, expect, it } from "vitest";
import { MIGRATIONS_DIR, migrate } from "../src/db/migrate";
import { code, crmWorld, type CrmWorld } from "./helpers/crm-world";

let w: CrmWorld;

beforeAll(async () => {
  w = await crmWorld("crmr");
});

describe("migration 951", () => {
  it("is applied once and the runner leaves it alone after", async () => {
    const db = w.ctx.deps.db;
    expect(await migrate(db, MIGRATIONS_DIR)).toEqual([]);
    const done = await db.query<{ name: string }>(
      "SELECT name FROM schema_migrations WHERE name LIKE '951_%'");
    expect(done.map((r) => r.name)).toEqual(["951_crm.sql"]);
    expect(await migrate(db, MIGRATIONS_DIR)).toEqual([]);
  });

  it("makes the CRM tables with RLS forced and no DELETE grant",
    async () => {
      const db = w.ctx.deps.db;
      const t = await db.query<{ relname: string; f: boolean }>(
        `SELECT c.relname, c.relforcerowsecurity AS f FROM pg_class c
         WHERE c.relname LIKE 'crm\\_%' AND c.relkind = 'r'
         ORDER BY 1`);
      expect(t.map((r) => r.relname)).toEqual(["crm_activities",
        "crm_attachments", "crm_companies", "crm_contacts", "crm_events",
        "crm_invoice_drafts", "crm_leads", "crm_opportunities",
        "crm_quotes", "crm_renewals", "crm_seats", "crm_settings"]);
      expect(t.every((r) => r.f)).toBe(true);
      const del = await db.query(
        `SELECT table_name FROM information_schema.role_table_grants
         WHERE grantee = 'payroll_app' AND privilege_type = 'DELETE'
           AND table_name LIKE 'crm\\_%'`);
      expect(del).toEqual([]);
    });
});

describe("settings", () => {
  const put = (body: unknown) => w.by(w.s.owner, "PUT",
    "/v1/crm/settings", body);

  it("start on the generic template and list the shipped four",
    async () => {
      const r = await w.by(w.s.hr, "GET", "/v1/crm/settings");
      expect(r.status, r.text).toBe(200);
      expect(r.body.templateId).toBe("generic");
      expect(r.body.template.id).toBe("generic");
      expect(r.body.shipped.map((x: { id: string }) => x.id)).toEqual([
        "generic", "trading", "bank-products", "insurance-renewal"]);
    });

  it("reject a template that is not shipped", async () => {
    const r = await put({ templateId: "fintech", edits: null });
    expect(r.status).toBe(422);
    expect(code(r)).toBe("CRM_BAD_TEMPLATE");
  });

  it("reject edits that are not the schema", async () => {
    const r = await put({ templateId: "generic", edits: {
      stages: [{ id: "x" }] } });
    expect(r.status).toBe(400);
    expect(code(r)).toBe("VALIDATION_FAILED");
    const extra = await put({ templateId: "generic", edits: {
      vocabulary: {} } });
    expect(code(extra)).toBe("VALIDATION_FAILED");
  });

  it("reject edits that do not hold together as a template", async () => {
    const stage = (id: string, kind: string, p: number, att: string[] = []) =>
      ({ id, label: { en: id, ar: id }, probability: p, kind,
        requiredAttachments: att, requiredFields: [] });
    const noWon = await put({ templateId: "generic", edits: { stages: [
      stage("a", "open", 10), stage("b", "open", 20),
      stage("lost", "lost", 0)] } });
    expect(code(noWon)).toBe("CRM_BAD_TEMPLATE");
    const badKind = await put({ templateId: "generic", edits: { stages: [
      stage("a", "open", 10, ["nothing-like-it"]), stage("won", "won", 100),
      stage("lost", "lost", 0)] } });
    expect(code(badKind)).toBe("CRM_BAD_TEMPLATE");
    const kept = await w.by(w.s.hr, "GET", "/v1/crm/settings");
    expect(kept.body.edits).toBeNull();
  });

  it("save a good template with edits and serve the merge", async () => {
    const r = await put({ templateId: "trading", edits: {
      nudge: { enabled: true, afterDays: 5, everyDays: 5, max: 2 } } });
    expect(r.status, r.text).toBe(200);
    expect(r.body.template.id).toBe("trading");
    expect(r.body.template.nudge).toEqual({ enabled: true, afterDays: 5,
      everyDays: 5, max: 2 });
    // The rest of the shipped template is untouched.
    expect(r.body.template.stages.map((s: { id: string }) => s.id))
      .toContain("site-visit");
    const back = await put({ templateId: "generic", edits: null });
    expect(back.status).toBe(200);
  });
});

describe("records, the timeline and the audit trail", () => {
  it("every write leaves an audit line and a timeline line", async () => {
    const l = await w.by(w.rep, "POST", "/v1/crm/leads", { name: "Audit Me",
      source: "website", offerType: "service" });
    await w.by(w.rep, "PATCH", `/v1/crm/leads/${l.body.id}`,
      { state: "working" });
    const co = await w.by(w.rep, "POST", "/v1/crm/companies",
      { name: "Audit Co" });
    const ct = await w.by(w.rep, "POST", "/v1/crm/contacts",
      { name: "Audit Person", companyId: co.body.id });
    expect(ct.status, ct.text).toBe(201);
    await w.by(w.rep, "PATCH", `/v1/crm/companies/${co.body.id}`,
      { city: "Dubai" });
    await w.by(w.rep, "PATCH", `/v1/crm/contacts/${ct.body.id}`,
      { title: "CFO" });
    const act = await w.by(w.rep, "POST", "/v1/crm/activities", {
      type: "call", subject: "Ring back", recordKind: "lead",
      recordId: l.body.id, due: "2026-03-05" });
    expect(act.status, act.text).toBe(201);
    expect(act.body).toMatchObject({ kind: "call", origin: "hand",
      owner: w.rep.userId, doneOn: null });
    const done = await w.by(w.rep, "PATCH",
      `/v1/crm/activities/${act.body.id}`, { done: true });
    expect(done.body).toMatchObject({ doneOn: "2026-03-01",
      doneBy: w.rep.userId });
    const reopen = await w.by(w.rep, "PATCH",
      `/v1/crm/activities/${act.body.id}`, { done: false });
    expect(reopen.body.doneOn).toBeNull();

    const audit = await w.ctx.deps.db.query<{ action: string }>(
      `SELECT action FROM audit_events WHERE company_id = $1
         AND action LIKE 'crm.%'`, [w.s.companyId]);
    const actions = new Set(audit.map((a) => a.action));
    for (const a of ["crm.lead-created", "crm.lead-updated",
      "crm.company-created", "crm.contact-created", "crm.company-updated",
      "crm.contact-updated", "crm.activity-created",
      "crm.activity-updated", "crm.settings-saved", "crm.seat-set"]) {
      expect(actions.has(a), a).toBe(true);
    }
    const ev = await w.by(w.rep, "GET", "/v1/crm/events" +
      `?recordKind=lead&recordId=${l.body.id}`);
    expect(ev.body.items.map((e: { kind: string }) => e.kind)).toEqual([
      "lead-created", "lead-updated", "activity-created",
      "activity-updated", "activity-updated"]);
    expect(ev.body.items[0]).toMatchObject({ on: "2026-03-01",
      by: w.rep.userId });
  });

  it("attachments are metadata on any record and must be known kinds",
    async () => {
      await w.by(w.s.owner, "PUT", "/v1/crm/settings",
        { templateId: "trading", edits: null });
      const l = await w.by(w.rep, "POST", "/v1/crm/leads", { name: "Docs",
        source: "walk-in", offerType: "steel" });
      const att = await w.by(w.rep, "POST", "/v1/crm/attachments",
        { kind: "lpo", name: "LPO-77.pdf", recordKind: "lead",
          recordId: l.body.id });
      expect(att.status, att.text).toBe(201);
      expect(att.body).toMatchObject({ kind: "lpo", on: "2026-03-01" });
      const bad = await w.by(w.rep, "POST", "/v1/crm/attachments",
        { kind: "selfie", name: "x", recordKind: "lead",
          recordId: l.body.id });
      expect(code(bad)).toBe("CRM_UNKNOWN_CODE");
      const ghost = await w.by(w.rep, "POST", "/v1/crm/attachments",
        { kind: "lpo", name: "x", recordKind: "lead",
          recordId: "11111111-1111-4111-8111-111111111111" });
      expect(ghost.status).toBe(404);
      const list = await w.by(w.read, "GET", "/v1/crm/attachments" +
        `?recordKind=lead&recordId=${l.body.id}`);
      expect(list.body.items).toHaveLength(1);
      await w.by(w.s.owner, "PUT", "/v1/crm/settings",
        { templateId: "generic", edits: null });
    });

  it("amounts are whole fils: a fraction or a negative is refused",
    async () => {
      for (const value of [1.5, -1, 1_000_000_000_001]) {
        const r = await w.by(w.rep, "POST", "/v1/crm/opportunities", {
          name: "Bad", offerType: "product", value,
          closeBy: "2026-06-01" });
        expect(r.status, String(value)).toBe(400);
      }
      const ok = await w.by(w.rep, "POST", "/v1/crm/opportunities", {
        name: "Fine", offerType: "product", value: 123_456,
        closeBy: "2026-06-01" });
      expect(ok.body.opportunity.value).toBe(123_456);
      expect(ok.body.opportunity.stage).toBe("lead");
    });
});
