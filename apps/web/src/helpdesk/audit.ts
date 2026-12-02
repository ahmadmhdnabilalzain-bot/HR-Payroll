import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { DeskAction } from "./actions";
import { articleOf, queueOf, ticketByRef, ticketOf, world } from "./world";

/**
 * The audit line for every helpdesk step: who did what to which ticket.
 * Never the text of a message, an e-mail address or a phone number: it
 * names the ticket by its reference. Called with the state from before
 * the action. The trail is append only.
 */
type Subject = AuditAddition["subject"];

export function deskAudit(a: DeskAction, c: AuditCtx): AuditAddition | null {
  const w = world(c.s.helpdesk);
  const { make, who } = c;
  const sub = (kind: string, id: string, label: string): Subject =>
    ({ kind, id, label });
  const tk = (id: string): Subject => sub("helpdesk-ticket", id,
    `Ticket ${ticketOf(w, id)?.ref ?? ""}`.trim());
  const ref = (id: string): string => ticketOf(w, id)?.ref ?? "";
  const desk = sub("helpdesk-setup", "helpdesk-setup", "Service desk setup");
  switch (a.type) {
    case "hd-ticket-create": return make("helpdesk.ticket-created", "pay",
      sub("helpdesk-ticket", "new", "A ticket"), `${who} opened a ` +
      `${a.draft.kind} ticket by ${a.draft.channel}.`);
    case "hd-email-in": return make("helpdesk.email-in", "pay",
      ticketByRef(w, /HD-\d{4}/i.exec(a.subject)?.[0]?.toUpperCase() ?? "")
        === undefined ? sub("helpdesk-ticket", "new", "A ticket")
        : tk(ticketByRef(w, /HD-\d{4}/i.exec(a.subject)![0].toUpperCase())!
          .id), `${who} pasted an e-mail into the Demo e-mail channel. ` +
      "Nothing was received from a mailbox.");
    case "hd-ticket-assign": return make("helpdesk.ticket-assigned", "pay",
      tk(a.id), a.to === null ? `${who} took the owner off ticket ` +
        `${ref(a.id)}.` : `${who} gave ticket ${ref(a.id)} to ` +
        `${a.to === c.who ? "themselves" : "an agent"}.`);
    case "hd-ticket-queue": return make("helpdesk.ticket-moved", "pay",
      tk(a.id), `${who} moved ticket ${ref(a.id)} to the queue ` +
      `${queueOf(w, a.queueId)?.name.en ?? a.queueId}.`);
    case "hd-ticket-priority": return make("helpdesk.ticket-priority",
      "pay", tk(a.id), `${who} set ticket ${ref(a.id)} to ` +
      `${a.priority} priority.`);
    case "hd-ticket-reply": return make("helpdesk.ticket-replied", "pay",
      tk(a.id), `${who} replied to the customer on ticket ${ref(a.id)}. ` +
      "Nothing was sent by the app.");
    case "hd-ticket-note": return make("helpdesk.ticket-noted", "pay",
      tk(a.id), `${who} added an internal note to ticket ${ref(a.id)}.`);
    case "hd-ticket-status": return make("helpdesk.ticket-status", "pay",
      tk(a.id), `${who} set ticket ${ref(a.id)} to ${a.status}.`);
    case "hd-ticket-escalate": return make("helpdesk.ticket-escalated",
      "pay", tk(a.id), `${who} escalated ticket ${ref(a.id)}.`);
    case "hd-customer-message": return make("helpdesk.customer-wrote",
      "pay", tk(a.id), `${who} recorded a message from the customer on ` +
      `ticket ${ref(a.id)} (Demo).`);
    case "hd-survey-answer": return make("helpdesk.survey-answered",
      "pay", tk(a.id), `${who} recorded the satisfaction answer on ` +
      `ticket ${ref(a.id)}.`);
    case "hd-handoff-task": return make("helpdesk.task-made", "pay",
      tk(a.id), `${who} made a task from ticket ${ref(a.id)}.`);
    case "hd-visit-request": return make("helpdesk.visit-requested",
      "pay", tk(a.id), `${who} asked for a site visit on ticket ` +
      `${ref(a.id)}.`);
    case "hd-visit-set": return make("helpdesk.visit-set", "pay",
      sub("helpdesk-visit", a.id, "A site visit"),
      `${who} set a site visit to ${a.state}.` +
      (a.state === "declined" ? " A reason was given." : ""));
    case "hd-canned-save": return make("helpdesk.canned-saved", "setup",
      desk, `${who} saved a canned reply.`);
    case "hd-canned-remove": return make("helpdesk.canned-removed",
      "setup", desk, `${who} removed a canned reply.`);
    case "hd-article-save": return make("helpdesk.article-saved", "pay",
      sub("helpdesk-article", a.article.id === "" ? "new" : a.article.id,
        a.article.title.en), `${who} saved the help article ` +
      `${a.article.title.en}.`);
    case "hd-article-publish": return make("helpdesk.article-published",
      "pay", sub("helpdesk-article", a.id, articleOf(w, a.id)?.title.en ??
        "An article"), `${who} ${a.published ? "published" :
        "unpublished"} a help article.`);
    case "hd-article-vote": return make("helpdesk.article-voted", "pay",
      sub("helpdesk-article", a.id, articleOf(w, a.id)?.title.en ??
        "An article"), `${who} marked a help article as ` +
      `${a.helpful ? "helpful" : "not helpful"}.`);
    case "hd-queue-save": return make("helpdesk.queue-saved", "setup",
      desk, `${who} saved the queue ${a.queue.name.en}.`);
    case "hd-policy-save": return make("helpdesk.policy-saved", "setup",
      desk, `${who} saved the SLA policy ${a.policy.name.en}.`);
    case "hd-settings-set": return make("helpdesk.settings-set", "setup",
      desk, `${who} changed the working hours and the warning level.`);
    case "hd-clock-advance": return make("helpdesk.clock-advanced",
      "pay", desk, `${who} moved the demo clock on by ${a.minutes} ` +
      "minutes.");
    case "hd-clock-reset": return make("helpdesk.clock-reset", "pay",
      desk, `${who} put the demo clock back to the start of the day.`);
  }
}
