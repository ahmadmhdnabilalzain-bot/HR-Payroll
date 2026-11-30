import { reduceCrm } from "../crm/state";
import { peek } from "../crm/state-util";
import { resolveTemplate } from "../crm/templates";
import { companyOf, world as crmWorld } from "../crm/world";
import type { DemoState } from "../demo/state";
import type { EffectDef } from "../kernel/define";
import type { MktRegistration, MktSubmission } from "../marketing/model";
import { setCrmPort, type AudiencePerson, type CrmPort, type LeadSnap }
  from "../marketing/ports";
import { emailKey } from "../marketing/util";
import { world as mktWorld } from "../marketing/world";
import type { Adapter } from "./adapter";

/**
 * Marketing <-> CRM. Marketing never imports the crm folder; this file
 * (named for CRM, so the boundary test counts it as CRM's own) is the
 * only place that does. It does two things:
 *  - the READ port: CRM contacts and leads as audience people, and the
 *    state of CRM leads, read from the state passed in;
 *  - the effect that turns a captured form or registration marked
 *    "pending" into a real CRM LEAD in the same dispatch, then writes
 *    the lead id back. The person who captured it may hold no sales
 *    grant, so the system does the step. If CRM refuses (a required
 *    custom field, a name that is too long) the capture stays in
 *    Marketing as "own". Idempotent: only "pending" rows are touched.
 * Nothing is sent to anyone and no journal is posted.
 */
const people = (s: DemoState): AudiencePerson[] => {
  const w = crmWorld(s.crm);
  const co = (id: string | null): string => companyOf(w, id)?.name ?? "";
  return [
    ...w.contacts.map((c): AudiencePerson => ({
      key: emailKey(c.email) || `crm:${c.id}`, name: c.name,
      email: c.email, phone: c.phone, company: co(c.companyId),
      origin: "crm-contact", ref: c.id, leadState: "", source: "" })),
    ...w.leads.map((l): AudiencePerson => ({
      key: emailKey(l.email) || `crm:${l.id}`, name: l.contactName !== ""
        ? l.contactName : l.name, email: l.email, phone: l.phone,
      company: l.name, origin: "crm-lead", ref: l.id, leadState: l.state,
      source: l.source })),
  ];
};

const leads = (s: DemoState): Record<string, LeadSnap> =>
  Object.fromEntries(crmWorld(s.crm).leads.map((l) =>
    [l.id, { state: l.state, source: l.source }]));

const port: CrmPort = { available: () => true, people, leads };

interface Cap { name: string; email: string; phone: string;
  company: string; note: string }

/** Make a CRM lead for one capture; the new id, or null if refused. */
function makeLead(s: DemoState, c: Cap, by: string, on: string,
  fromCampaign: boolean): { s: DemoState; id: string } | null {
  const tpl = resolveTemplate(s.crm);
  const source = tpl.leadSources.find((x) => x.id ===
    (fromCampaign ? "campaign" : "website")) ?? tpl.leadSources[0];
  const offer = tpl.offerTypes[0];
  if (source === undefined || offer === undefined) return null;
  const id = peek(s.crm, "lead");
  const r = reduceCrm({ ...s, role: "hr", seatGrants: [],
    readOnly: false }, { type: "crm-lead-save", by, on, lead: {
    id: "", name: c.company !== "" ? c.company : c.name,
    contactName: c.name, email: c.email, phone: c.phone,
    source: source.id, offerType: offer.id, values: {}, note: c.note } });
  return r.crm.leads.some((l) => l.id === id)
    ? { s: { ...s, crm: r.crm }, id } : null;
}

const link = <T extends { id: string; crm: string; leadId: string }>(
  rows: T[], id: string, leadId: string): T[] =>
  rows.map((r) => r.id === id ? { ...r, crm: leadId === "" ? "own"
    : "linked", leadId } : r);

export const marketingCrmEffect: EffectDef = {
  id: "marketing-crm-leads",
  types: ["mkt-form-submit", "mkt-register"],
  run(_prev, next) {
    const m = next.marketing;
    // Seeded forms and events are not in the state's own rows.
    const mw = mktWorld(m);
    const subs = m.submissions.filter((x) => x.crm === "pending");
    const regs = m.registrations.filter((x) => x.crm === "pending");
    if (subs.length === 0 && regs.length === 0) return next;
    let s: DemoState = next;
    let sub: MktSubmission[] = m.submissions;
    let reg: MktRegistration[] = m.registrations;
    const note = (what: string, camp: string): string =>
      `Captured by Marketing: ${what}${camp === "" ? "" :
        `, campaign ${camp}`}.`;
    for (const x of subs) {
      const form = mw.forms.find((f) => f.id === x.formId);
      const made = makeLead(s, { name: x.name, email: x.email,
        phone: x.phone, company: x.company,
        note: note(form?.name ?? "a form", x.campaignId) }, x.by, x.on,
      x.campaignId !== "");
      if (made !== null) s = made.s;
      sub = link(sub, x.id, made?.id ?? "") as MktSubmission[];
    }
    for (const x of regs) {
      const ev = mw.events.find((e) => e.id === x.eventId);
      const made = makeLead(s, { name: x.name, email: x.email,
        phone: x.phone, company: x.company,
        note: note(ev?.title ?? "an event", ev?.campaignId ?? "") },
      x.by, x.on, (ev?.campaignId ?? "") !== "");
      if (made !== null) s = made.s;
      reg = link(reg, x.id, made?.id ?? "") as MktRegistration[];
    }
    return { ...s, marketing: { ...s.marketing, submissions: sub,
      registrations: reg } };
  },
};

export const adapter: Adapter = {
  id: "marketing-crm",
  install() { setCrmPort(port); },
  uninstall() { setCrmPort(null); },
  effects: [marketingCrmEffect],
};
