import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { CrmAction } from "./actions";
import { resolveTemplate } from "./templates";
import {
  activityOf, companyOf, contactOf, leadOf, oppOf, quoteOf, renewalOf,
  world,
} from "./world";

/**
 * The audit line for every CRM step: who did what to which lead,
 * opportunity, quotation or renewal. Never an amount, a phone number or
 * an e-mail address: it names the record. Called with the state from
 * before the action, so a step on something that exists reads its name
 * from the state, and a new one from the action. The trail is append
 * only: nothing here is undone.
 */
type Subject = AuditAddition["subject"];

/** Every decline says that a reason was given, never what it said. */
const GIVEN = " A reason was given.";

export function crmAudit(a: CrmAction, c: AuditCtx): AuditAddition | null {
  const w = world(c.s.crm);
  const tpl = resolveTemplate(c.s.crm);
  const { make, who } = c;
  const sub = (kind: string, id: string, label: string): Subject =>
    ({ kind, id, label });
  const lead = (id: string): Subject => sub("crm-lead", id,
    leadOf(w, id)?.name ?? "A lead");
  const opp = (id: string): Subject => sub("crm-opportunity", id,
    oppOf(w, id)?.name ?? "An opportunity");
  const quote = (id: string): Subject => sub("crm-quote", id,
    `Quotation ${quoteOf(w, id)?.ref ?? ""}`.trim());
  const renewal = (id: string): Subject => {
    const r = renewalOf(w, id);
    return sub("crm-renewal", id, `Renewal of ${oppOf(w, r?.oppId ?? "")
      ?.name ?? "an opportunity"}`);
  };
  const ref = (id: string): string => quoteOf(w, id)?.ref ?? "";
  const stage = (id: string): string =>
    tpl.stages.find((x) => x.id === id)?.label.en ?? id;
  const record = (kind: string, id: string): Subject => {
    switch (kind) {
      case "lead": return lead(id);
      case "opportunity": return opp(id);
      case "quote": return quote(id);
      case "renewal": return renewal(id);
      case "company": return sub("crm-company", id,
        companyOf(w, id)?.name ?? "A company");
      default: return sub("crm-contact", id,
        contactOf(w, id)?.name ?? "A contact");
    }
  };
  const tplSub = sub("crm-template", "crm-template", "CRM template");
  switch (a.type) {
    case "crm-template-set": return make("crm.template-set", "setup",
      tplSub, `${who} chose the CRM template ${a.id}. Existing records ` +
      "keep their stage names.");
    case "crm-template-edit": return make("crm.template-edited", "setup",
      tplSub, `${who} ${a.edits === null ? "cleared the edits to" :
        "edited"} the CRM template.`);
    case "crm-template-add": return make("crm.template-added", "setup",
      tplSub, `${who} added the CRM template ${a.template.id}.`);
    case "crm-company-save": return make(a.company.id === ""
      ? "crm.company-added" : "crm.company-edited", "pay",
    a.company.id === "" ? sub("crm-company", "new", a.company.name)
      : record("company", a.company.id),
    `${who} ${a.company.id === "" ? "added" : "changed"} the company ` +
      `${a.company.name}.`);
    case "crm-contact-save": return make(a.contact.id === ""
      ? "crm.contact-added" : "crm.contact-edited", "pay",
    a.contact.id === "" ? sub("crm-contact", "new", a.contact.name)
      : record("contact", a.contact.id),
    `${who} ${a.contact.id === "" ? "added" : "changed"} the contact ` +
      `${a.contact.name}.`);
    case "crm-lead-save": return make(a.lead.id === ""
      ? "crm.lead-added" : "crm.lead-edited", "pay",
    a.lead.id === "" ? sub("crm-lead", "new", a.lead.name)
      : lead(a.lead.id),
    `${who} ${a.lead.id === "" ? "added" : "changed"} the lead ` +
      `${a.lead.name}.`);
    case "crm-lead-state": return make("crm.lead-state", "pay",
      lead(a.id), `${who} set the lead ${leadOf(w, a.id)?.name ?? ""} ` +
      `to ${a.state}.`);
    case "crm-lead-convert": return make("crm.lead-converted", "pay",
      lead(a.id), `${who} converted the lead ${leadOf(w, a.id)?.name ??
        ""} into a company, a contact and an opportunity.`);
    case "crm-opp-save": return make(a.opp.id === ""
      ? "crm.opp-added" : "crm.opp-edited", "pay",
    a.opp.id === "" ? sub("crm-opportunity", "new", a.opp.name)
      : opp(a.opp.id),
    `${who} ${a.opp.id === "" ? "added" : "changed"} the opportunity ` +
      `${a.opp.name}.`);
    case "crm-opp-move": return make("crm.opp-moved", "pay", opp(a.id),
      `${who} moved ${oppOf(w, a.id)?.name ?? "an opportunity"} to ` +
      `${stage(a.stage)}.`);
    case "crm-activity-add": return make("crm.activity-added", "pay",
      record(a.activity.recordKind, a.activity.recordId),
      `${who} added a ${a.activity.kind} to a record: ` +
      `${a.activity.subject}.`);
    case "crm-activity-done": return make("crm.activity-done", "pay",
      sub("crm-activity", a.id, activityOf(w, a.id)?.subject ??
        "An activity"), `${who} marked an activity as done.`);
    case "crm-activity-reopen": return make("crm.activity-reopened",
      "pay", sub("crm-activity", a.id, activityOf(w, a.id)?.subject ??
        "An activity"), `${who} reopened an activity.`);
    case "crm-attach": return make("crm.attached", "pay",
      record(a.recordKind, a.recordId),
      `${who} attached a file named ${a.name} to a record.`);
    case "crm-detach": return make("crm.detached", "pay",
      sub("crm-attachment", a.id, "An attachment"),
      `${who} removed an attachment from a record.`);
    case "crm-note": return make("crm.note-added", "pay",
      record(a.recordKind, a.recordId),
      `${who} added a note to a record.`);
    case "crm-quote-save": return make(a.quote.id === ""
      ? "crm.quote-drafted" : "crm.quote-edited", "pay",
    a.quote.id === "" ? sub("crm-quote", "new", "A quotation")
      : quote(a.quote.id),
    `${who} ${a.quote.id === "" ? "started" : "changed"} a draft ` +
      `quotation. It is not sent.`);
    case "crm-quote-submit": return make("crm.quote-submitted", "pay",
      quote(a.id), `${who} sent quotation ${ref(a.id)} for sign-off.`);
    case "crm-quote-decide": return make(a.verdict === "sign-off"
      ? "crm.quote-signed-off" : "crm.quote-declined", "pay", quote(a.id),
    `${who} ${a.verdict === "sign-off" ? "signed off" : "declined"} ` +
      `quotation ${ref(a.id)}.` + (a.verdict === "decline" ? GIVEN : ""));
    case "crm-quote-takeback": return make("crm.quote-taken-back", "pay",
      quote(a.id), `${who} took back quotation ${ref(a.id)}.`);
    case "crm-quote-send": return make("crm.quote-sent", "pay",
      quote(a.id), `${who} marked quotation ${ref(a.id)} as sent. ` +
      "Nothing was sent by the app.");
    case "crm-quote-answer": return make("crm.quote-answered", "pay",
      quote(a.id), `${who} recorded that quotation ${ref(a.id)} was ` +
      `${a.verdict}.`);
    case "crm-quote-revise": return make("crm.quote-revised", "pay",
      quote(a.id), `${who} started a new version of quotation ` +
      `${ref(a.id)}.`);
    case "crm-quote-convert": return make("crm.quote-converted", "pay",
      quote(a.id), `${who} converted quotation ${ref(a.id)} into a ` +
      "customer and a draft sales invoice. Nothing is issued.");
    case "crm-nudge-send": return make("crm.nudge-logged", "pay",
      quote(a.quoteId), `${who} logged a follow-up on quotation ` +
      `${ref(a.quoteId)} over the Demo channel. Nothing was sent.`);
    case "crm-renewal-start": return make("crm.renewal-started", "pay",
      renewal(a.id), `${who} started a renewal opportunity.`);
    case "crm-renewal-close": return make("crm.renewal-closed", "pay",
      renewal(a.id), `${who} closed a renewal as ${a.verdict}.`);
  }
}
