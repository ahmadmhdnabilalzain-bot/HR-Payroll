import { afterEach, describe, expect, it } from "vitest";
import { CRM_TEMPLATES } from "@payroll/contract";
import { world as crmWorld } from "../../src/crm/world";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { crmOn, crmPeople, crmLeads } from "../../src/marketing/ports";
import { adapter } from "../../src/wiring/marketing-crm.adapter";
import type { MktAction } from "../../src/marketing/actions";

const ON = "2026-10-27";
const base = { by: "emp-011", on: ON };
const start = (): DemoState => ({ ...INITIAL, role: "hr", signedIn: true,
  seatGrants: [], readOnly: false });
const go = (s: DemoState, a: MktAction): DemoState => reduce(s, a);
const leadsOf = (s: DemoState) => crmWorld(s.crm).leads;

/** A form with no campaign of its own (so "website" unless attributed). */
const plainForm = (s: DemoState): DemoState => go(s, { type:
  "mkt-form-save", ...base, form: { id: "", name: "Plain", nameAr: "",
  campaignId: "", eventId: "", askPhone: false, askCompany: true,
  askMessage: false, consentText: "I agree.", consentTextAr: "" } });

const submit = (s: DemoState, o: Record<string, string> = {}) => go(s,
  { type: "mkt-form-submit", ...base, submission: { formId: "form-s1",
    name: "Dana Test", email: "dana@t.example", phone: "", company: "Dana Co",
    message: "", consent: true, utmSource: "", utmMedium: "",
    utmCampaign: "", ...o } });

afterEach(() => adapter.install());

describe("marketing <-> crm adapter, installed", () => {
  it("the port reads CRM contacts and leads", () => {
    adapter.install();
    const s = start();
    expect(crmOn()).toBe(true);
    const p = crmPeople(s);
    const w = crmWorld(s.crm);
    expect(p.filter((x) => x.origin === "crm-contact"))
      .toHaveLength(w.contacts.length);
    expect(p.filter((x) => x.origin === "crm-lead"))
      .toHaveLength(w.leads.length);
    expect(Object.keys(crmLeads(s))).toEqual(w.leads.map((l) => l.id));
  });

  it("a form submit makes ONE CRM lead in the same dispatch", () => {
    adapter.install();
    const s0 = plainForm(start());
    const n = leadsOf(s0).length;
    const s = submit(s0, { formId: "form-0001" });
    const made = leadsOf(s);
    expect(made).toHaveLength(n + 1);
    const lead = made.at(-1)!;
    const row = s.marketing.submissions[0]!;
    expect(row).toMatchObject({ crm: "linked", leadId: lead.id });
    expect(lead).toMatchObject({ email: "dana@t.example",
      source: "website" });
  });

  it("an attributed capture has source campaign", () => {
    adapter.install();
    const s = submit(plainForm(start()), { formId: "form-0001",
      utmCampaign: "business-welcome" });
    expect(s.marketing.submissions[0]!.campaignId).toBe("camp-s1");
    expect(leadsOf(s).at(-1)!.source).toBe("campaign");
  });

  it("is idempotent: an unrelated dispatch makes no other lead", () => {
    adapter.install();
    const s = submit(start());
    const n = leadsOf(s).length;
    const t = go(s, { type: "mkt-link-click", id: "lnk-s1", ...base });
    expect(leadsOf(t)).toHaveLength(n);
    const u = go(t, { type: "mkt-spend-add", campaignId: "camp-s1",
      amount: 100, spentOn: ON, note: "", ...base });
    expect(leadsOf(u)).toHaveLength(n);
    expect(u.marketing.submissions[0]!.leadId)
      .toBe(s.marketing.submissions[0]!.leadId);
  });

  it("an event registration does the same", () => {
    adapter.install();
    const s0 = start();
    const n = leadsOf(s0).length;
    const s = go(s0, { type: "mkt-register", ...base, registration: {
      eventId: "evt-s1", name: "Eve Test", email: "eve@t.example",
      phone: "", company: "", consent: true, utmCampaign: "" } });
    const r = s.marketing.registrations.at(-1)!;
    expect(leadsOf(s)).toHaveLength(n + 1);
    expect(r).toMatchObject({ crm: "linked", leadId: leadsOf(s).at(-1)!.id });
    // evt-s1 has campaign camp-s2, so the source is campaign.
    expect(leadsOf(s).at(-1)!.source).toBe("campaign");
  });

  it("CRM refusing leaves the capture as own", () => {
    adapter.install();
    const generic = CRM_TEMPLATES[0]!;
    const s0 = start();
    const s1 = { ...s0, crm: { ...s0.crm, customTemplates: [{ ...generic,
      id: "no-sources", leadSources: [] }],
    settings: { ...s0.crm.settings, templateId: "no-sources" } } };
    const s = submit(s1);
    expect(leadsOf(s)).toHaveLength(leadsOf(s1).length);
    expect(s.marketing.submissions[0]).toMatchObject({ crm: "own",
      leadId: "" });
  });
});

describe("marketing <-> crm adapter, uninstalled", () => {
  it("the capture is own and CRM has no new lead", () => {
    adapter.uninstall();
    const s0 = start();
    expect(crmOn()).toBe(false);
    expect(crmPeople(s0)).toEqual([]);
    expect(crmLeads(s0)).toEqual({});
    const s = submit(s0);
    expect(leadsOf(s)).toHaveLength(leadsOf(s0).length);
    expect(s.marketing.submissions[0]).toMatchObject({ crm: "own",
      leadId: "" });
    const r = go(s0, { type: "mkt-register", ...base, registration: {
      eventId: "evt-s1", name: "E", email: "e@t.example", phone: "",
      company: "", consent: false, utmCampaign: "" } });
    expect(r.marketing.registrations.at(-1)!.crm).toBe("own");
    expect(leadsOf(r)).toHaveLength(leadsOf(s0).length);
  });
});
