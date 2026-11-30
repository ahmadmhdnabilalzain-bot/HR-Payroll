import {
  CrmActivity, CrmAttachment, CrmCompany, CrmContact, CrmEvent, CrmLead,
  CrmOpportunity, CrmQuote, CrmRenewal, CrmTemplate,
} from "@payroll/contract";
import { renewalDates, renewalStatus, quoteRoute, nudgeSchedule }
  from "@payroll/engine/crm";
import { describe, expect, it } from "vitest";
import {
  SEED_ACTIVITIES, SEED_ATTACHMENTS, SEED_COMPANIES, SEED_CONTACTS,
  SEED_EVENTS, SEED_LEADS, SEED_OPPS, SEED_QUOTES, SEED_RENEWALS,
} from "../../src/crm/seed";
import { CRM_INITIAL } from "../../src/crm/model";
import { resolveTemplate } from "../../src/crm/templates";
import { quoteTotal, world } from "../../src/crm/world";

const AS_OF = "2026-10-27";
const tpl = resolveTemplate(CRM_INITIAL);
const ids = (xs: readonly { id: string }[]): Set<string> =>
  new Set(xs.map((x) => x.id));

describe("crm seed", () => {
  it("passes the contract schemas", () => {
    expect(CrmTemplate.safeParse(tpl).success).toBe(true);
    SEED_COMPANIES.forEach((x) => CrmCompany.parse(x));
    SEED_CONTACTS.forEach((x) => CrmContact.parse(x));
    SEED_LEADS.forEach((x) => CrmLead.parse(x));
    SEED_OPPS.forEach((x) => CrmOpportunity.parse(x));
    SEED_ACTIVITIES.forEach((x) => CrmActivity.parse(x));
    SEED_QUOTES.forEach((x) => CrmQuote.parse(x));
    SEED_RENEWALS.forEach((x) => CrmRenewal.parse(x));
    SEED_ATTACHMENTS.forEach((x) => CrmAttachment.parse(x));
    SEED_EVENTS.forEach((x) => CrmEvent.parse(x));
  });
  it("has the shape the demo story needs", () => {
    expect(SEED_LEADS).toHaveLength(8);
    expect(SEED_COMPANIES).toHaveLength(5);
    expect(SEED_OPPS).toHaveLength(10);
    expect(SEED_QUOTES).toHaveLength(3);
    expect(SEED_ACTIVITIES).toHaveLength(7);
    const stages = new Set(SEED_OPPS.map((o) => o.stage));
    for (const st of tpl.stages) expect(stages.has(st.id)).toBe(true);
  });
  it("has unique ids and every reference exists", () => {
    const all = [SEED_COMPANIES, SEED_CONTACTS, SEED_LEADS, SEED_OPPS,
      SEED_ACTIVITIES, SEED_QUOTES, SEED_RENEWALS, SEED_ATTACHMENTS,
      SEED_EVENTS];
    for (const list of all) expect(ids(list).size).toBe(list.length);
    const co = ids(SEED_COMPANIES);
    const ct = ids(SEED_CONTACTS);
    const op = ids(SEED_OPPS);
    const ld = ids(SEED_LEADS);
    const rec: Record<string, Set<string>> = { lead: ld, contact: ct,
      company: co, opportunity: op, quote: ids(SEED_QUOTES),
      renewal: ids(SEED_RENEWALS) };
    SEED_CONTACTS.forEach((c) => c.companyId !== null &&
      expect(co.has(c.companyId)).toBe(true));
    SEED_LEADS.forEach((l) => {
      for (const [set, v] of [[co, l.companyId], [ct, l.contactId],
        [op, l.oppId]] as const) {
        if (v !== null) expect(set.has(v)).toBe(true);
      }
    });
    SEED_OPPS.forEach((o) => {
      if (o.companyId !== null) expect(co.has(o.companyId)).toBe(true);
      if (o.contactId !== null) expect(ct.has(o.contactId)).toBe(true);
      if (o.leadId !== null) expect(ld.has(o.leadId)).toBe(true);
    });
    SEED_QUOTES.forEach((q) => {
      expect(op.has(q.oppId)).toBe(true);
      if (q.companyId !== null) expect(co.has(q.companyId)).toBe(true);
      if (q.contactId !== null) expect(ct.has(q.contactId)).toBe(true);
    });
    SEED_RENEWALS.forEach((r) => expect(op.has(r.oppId)).toBe(true));
    [...SEED_ACTIVITIES, ...SEED_ATTACHMENTS, ...SEED_EVENTS].forEach(
      (x) => expect(rec[x.recordKind]!.has(x.recordId)).toBe(true));
  });
  it("uses only the template's own ids and real people", () => {
    const stage = ids(tpl.stages);
    const offer = ids(tpl.offerTypes);
    SEED_OPPS.forEach((o) => {
      expect(stage.has(o.stage)).toBe(true);
      expect(offer.has(o.offerType)).toBe(true);
    });
    SEED_LEADS.forEach((l) => {
      expect(offer.has(l.offerType)).toBe(true);
      expect(ids(tpl.leadSources).has(l.source)).toBe(true);
    });
    SEED_ATTACHMENTS.forEach((a) =>
      expect(ids(tpl.attachmentKinds).has(a.kind)).toBe(true));
    SEED_ACTIVITIES.forEach((a) =>
      expect(ids(tpl.activityTypes).has(a.type)).toBe(true));
    const people = new Set(["emp-011", "emp-012", "emp-013", "emp-014",
      "emp-015"]);
    [...SEED_OPPS, ...SEED_LEADS, ...SEED_COMPANIES, ...SEED_ACTIVITIES]
      .forEach((x) => expect(people.has(x.owner)).toBe(true));
  });
  it("is dated on or before the demo clock", () => {
    const days = [...SEED_COMPANIES.map((x) => x.on),
      ...SEED_LEADS.map((x) => x.on), ...SEED_OPPS.map((x) => x.on),
      ...SEED_QUOTES.map((x) => x.on), ...SEED_EVENTS.map((x) => x.on),
      ...SEED_ACTIVITIES.map((x) => x.on),
      ...SEED_ATTACHMENTS.map((x) => x.on)];
    days.forEach((d) => expect(d <= AS_OF).toBe(true));
  });
  it("holds the checklist each seeded stage asks for", () => {
    for (const o of SEED_OPPS) {
      const st = tpl.stages.find((x) => x.id === o.stage)!;
      const have = SEED_ATTACHMENTS.filter((a) =>
        a.recordKind === "opportunity" && a.recordId === o.id)
        .map((a) => a.kind);
      st.requiredAttachments.forEach((k) =>
        expect(have).toContain(k));
      st.requiredFields.forEach((k) => expect(o.values[k]).toBeDefined());
    }
  });
  it("tells a believable story with the engine", () => {
    const won = SEED_OPPS.find((o) => o.stage === "won")!;
    const r = SEED_RENEWALS[0]!;
    const dates = renewalDates(won.closedOn!, won.termMonths!,
      tpl.renewal.remindDaysBefore);
    expect(r).toMatchObject(dates);
    expect(renewalStatus(r, AS_OF)).toBe("reminder");
    expect(SEED_OPPS.some((o) => o.stage === "lost" &&
      o.lostReason !== "")).toBe(true);
    const sent = SEED_QUOTES.find((q) => q.state === "sent")!;
    expect(nudgeSchedule(sent, tpl.nudge, AS_OF).due).toBe(true);
    const w = world(CRM_INITIAL);
    for (const q of SEED_QUOTES) {
      const total = quoteTotal(q, tpl).total;
      if (q.state !== "draft" && q.state !== "accepted") {
        expect(q.needs).toBe(quoteRoute(total, tpl.quote.tiers));
      }
    }
    expect(w.quotes.filter((q) => q.state === "waiting")).toHaveLength(1);
  });
});
