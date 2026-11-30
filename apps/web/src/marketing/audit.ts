import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { MktAction } from "./actions";
import { world } from "./world";

/**
 * The audit line for every Marketing step: who did what to which
 * campaign, form, event or link. Never an amount, an e-mail address or
 * a phone number: it names the record. Called with the state from
 * before the action. The trail is append only. A send says plainly
 * that it was a simulation and nothing left the app.
 */
type Subject = AuditAddition["subject"];

export function mktAudit(a: MktAction, c: AuditCtx): AuditAddition | null {
  const w = world(c.s.marketing);
  const { make, who } = c;
  const sub = (kind: string, id: string, label: string): Subject =>
    ({ kind, id, label });
  const camp = (id: string): Subject => sub("mkt-campaign", id,
    w.campaigns.find((x) => x.id === id)?.name ?? "A campaign");
  const form = (id: string): Subject => sub("mkt-form", id,
    w.forms.find((x) => x.id === id)?.name ?? "A form");
  const evt = (id: string): Subject => sub("mkt-event", id,
    w.events.find((x) => x.id === id)?.title ?? "An event");
  const line = (code: string, s: Subject, text: string): AuditAddition =>
    make(`marketing.${code}`, "pay", s, `${who} ${text}`);
  const nameOf = (id: string): string => camp(id).label;
  switch (a.type) {
    case "mkt-template-save": return line(a.template.id === ""
      ? "template-added" : "template-edited", sub("mkt-template",
        a.template.id || "new", a.template.name), `saved the template ` +
      `${a.template.name}.`);
    case "mkt-segment-save": return line("segment-saved",
      sub("mkt-segment", a.segment.id || "new", a.segment.name),
      `saved the audience ${a.segment.name}.`);
    case "mkt-person-add": return line("person-added",
      sub("mkt-person", "new", a.person.name),
      `added ${a.person.name} to the company's own list.`);
    case "mkt-consent-set": return line(a.status === "recorded"
      ? "consent-recorded" : "opted-out", sub("mkt-consent", "register",
        "Consent register"), a.status === "recorded"
        ? `recorded consent on the ${a.channel} channel.`
        : `recorded an opt-out on the ${a.channel} channel.`);
    case "mkt-campaign-save": return line(a.campaign.id === ""
      ? "campaign-drafted" : "campaign-edited", a.campaign.id === ""
      ? sub("mkt-campaign", "new", a.campaign.name)
      : camp(a.campaign.id), `${a.campaign.id === "" ? "started" :
        "changed"} the draft campaign ${a.campaign.name}.`);
    case "mkt-campaign-submit": return line("campaign-submitted",
      camp(a.id), `sent campaign ${nameOf(a.id)} for sign-off.`);
    case "mkt-campaign-takeback": return line("campaign-taken-back",
      camp(a.id), `took back campaign ${nameOf(a.id)}.`);
    case "mkt-campaign-signoff": return line("campaign-signed-off",
      camp(a.id), `signed off campaign ${nameOf(a.id)}.`);
    case "mkt-campaign-decline": return line("campaign-declined",
      camp(a.id), `declined campaign ${nameOf(a.id)}.`);
    case "mkt-campaign-schedule": return line("campaign-scheduled",
      camp(a.id), `scheduled campaign ${nameOf(a.id)} for ` +
      `${a.scheduledOn}.`);
    case "mkt-campaign-send": return line("campaign-sent", camp(a.id),
      `ran campaign ${nameOf(a.id)} through the demo adapter. ` +
      "Nothing left the app.");
    case "mkt-campaign-cancel": return line("campaign-cancelled",
      camp(a.id), `cancelled campaign ${nameOf(a.id)}.`);
    case "mkt-run-due": return line("run-due", sub("mkt-campaign",
      "due", "Scheduled campaigns"), "ran the scheduled campaigns that " +
      "were due through the demo adapter. Nothing left the app.");
    case "mkt-spend-add": return line("spend-entered", camp(a.campaignId),
      `entered a spend note against ${nameOf(a.campaignId)}. Nothing is ` +
      "posted to the books.");
    case "mkt-spend-remove": return line("spend-removed",
      sub("mkt-spend", a.id, "A spend entry"),
      "removed a spend entry. It stays in the trail.");
    case "mkt-link-save": return line("link-saved", sub("mkt-link",
      a.link.id || "new", a.link.label), `saved the tracked link ` +
      `${a.link.label}.`);
    case "mkt-link-click": return line("link-clicked", sub("mkt-link",
      a.id, "A tracked link"), "added a demo click to a tracked link.");
    case "mkt-form-save": return line("form-saved", a.form.id === ""
      ? sub("mkt-form", "new", a.form.name) : form(a.form.id),
    `saved the capture form ${a.form.name}.`);
    case "mkt-form-state": return line("form-state", form(a.id),
      `set the form ${form(a.id).label} to ${a.state}.`);
    case "mkt-form-submit": return line("lead-captured",
      form(a.submission.formId), `recorded a test capture on ` +
      `${form(a.submission.formId).label}.`);
    case "mkt-event-save": return line("event-saved", a.event.id === ""
      ? sub("mkt-event", "new", a.event.title) : evt(a.event.id),
    `saved the ${a.event.kind} ${a.event.title}.`);
    case "mkt-event-state": return line("event-state", evt(a.id),
      `set ${evt(a.id).label} to ${a.state}.`);
    case "mkt-register": return line("registered",
      evt(a.registration.eventId), `registered a person for ` +
      `${evt(a.registration.eventId).label}.`);
    case "mkt-register-state": return line("registration-state",
      sub("mkt-registration", a.id, "A registration"),
      `set a registration to ${a.state}.`);
    case "mkt-content-save": return line("content-saved",
      sub("mkt-content", a.content.id || "new", a.content.title),
      `saved the calendar line ${a.content.title}.`);
    case "mkt-content-state": return line("content-state",
      sub("mkt-content", a.id, "A calendar line"),
      `set a calendar line to ${a.state}.`);
    case "mkt-connect": return line("demo-connected",
      sub("mkt-adapter", a.adapterId, a.adapterId),
      "switched on a demo connection. No account was contacted.");
    case "mkt-disconnect": return line("demo-disconnected",
      sub("mkt-adapter", a.adapterId, a.adapterId),
      "switched off a demo connection.");
  }
}
