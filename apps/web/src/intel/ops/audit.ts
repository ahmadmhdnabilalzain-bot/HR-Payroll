import type { AuditAddition } from "../../demo/audit-state";
import type { DemoData } from "../../demo/data/types";
import type { OpsAction, OpsDraftEvent } from "../../demo/intel-ops-state";
import type { DemoState } from "../../demo/state";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

/**
 * The audit trail line for a step of the pack: who did what, to which
 * item. The trail is read by roles that may not see the item, so no
 * text a person typed is ever copied in: not a private note, an agenda
 * line, an action's words or a decline reason (register L09). A roll-
 * call answer says that someone answered, not which answer. An undo is
 * its own line (the trail is append only).
 */
export function opsAudit(a: OpsAction, s: DemoState, d: DemoData,
  make: Make, who: string): AuditAddition | null {
  const nm = (id: string): string => d.people.person(id)?.name.en ?? id;
  const sub = (kind: string, id: string, label: string)
    : AuditAddition["subject"] => ({ kind, id, label });
  if (a.type === "ops-set") {
    const keys = Object.keys(a.patch).join(", ");
    return make("setup.insight-setting", "setup", sub("setting", "intel",
      "Insight and operations"), `${who} changed ${keys}.`);
  }
  if (a.type === "ops-unlog") {
    const e = s.ops.log.find((x) => x.seq === a.seq);
    return e === undefined ? null : make("people.insight-step-undone",
      "people", sub("insight", String(e.seq), "Insight and operations"),
      `${who} took back a step.`);
  }
  const e: OpsDraftEvent = a.event;
  switch (e.kind) {
    case "skill-opt": return make("people.skills-consent", "people",
      sub("employee", e.employeeId, nm(e.employeeId)),
      e.optIn ? `${who} opted in to skill matching.`
        : `${who} withdrew from skill matching.`);
    case "skill-set": return make("people.skill-changed", "people",
      sub("employee", e.employeeId, nm(e.employeeId)),
      `${who} changed a skill of ${nm(e.employeeId)}.`);
    case "gig-post": return make("people.gig-posted", "people",
      sub("gig", e.gigId, "An internal gig"), `${who} posted a gig.`);
    case "gig-ask": return make("people.gig-asked", "people",
      sub("employee", e.employeeId, nm(e.employeeId)),
      `${who} asked ${nm(e.employeeId)} about a gig.`);
    case "gig-answer": return make("people.gig-answered", "people",
      sub("employee", e.employeeId, nm(e.employeeId)),
      `${nm(e.employeeId)} answered a gig request.`);
    case "bf-book": return make("people.cross-training-booked", "people",
      sub("employee", e.successorId, nm(e.successorId)),
      `${who} booked a cross-training task.`);
    case "bf-decline": return make("people.cross-training-declined",
      "people", sub("insight", e.capId, "A bus-factor plan"),
      `${who} declined a cross-training plan.`);
    case "cr-book": return make("people.role-review-booked", "people",
      sub("employee", e.employeeId, nm(e.employeeId)),
      `${who} booked a role review.`);
    case "cr-decline": return make("people.role-review-declined", "people",
      sub("employee", e.employeeId, nm(e.employeeId)),
      `${who} declined a role review prompt.`);
    case "oo-plan": return make("people.one-on-one-dated", "people",
      sub("employee", e.employeeId, nm(e.employeeId)),
      `${who} set a one-to-one date.`);
    case "oo-agenda":
    case "oo-note":
    case "oo-action":
    case "oo-held": return make("people.one-on-one-step", "people",
      sub("meeting", e.meetingId, "A one-to-one"),
      `${who} updated a one-to-one.`);
    case "ppe-issue": return make("people.kit-issued", "people",
      sub("employee", e.employeeId, nm(e.employeeId)),
      `${who} issued kit to ${nm(e.employeeId)}.`);
    case "ppe-return": return make("people.kit-returned", "people",
      sub("kit", e.issueId, "A kit item"), `${who} took a kit item back.`);
    case "ppe-order": return make("people.kit-reorder-booked", "people",
      sub("kit", e.key, "A kit reorder"), `${who} booked a reorder.`);
    case "rc-start": return make("people.roll-call-started", "people",
      sub("roll-call", e.rcId, "A roll-call"),
      `${who} started a roll-call.`);
    case "rc-answer": return make("people.roll-call-answered", "people",
      sub("roll-call", e.rcId, "A roll-call"),
      `${nm(e.employeeId)} answered a roll-call.`);
    case "rc-escalate": return make("people.roll-call-escalated", "people",
      sub("roll-call", e.rcId, "A roll-call"),
      `${who} escalated a missing answer.`);
    case "rc-close": return make("people.roll-call-closed", "people",
      sub("roll-call", e.rcId, "A roll-call"), `${who} closed a roll-call.`);
    case "hs-assign": return make("people.bed-assigned", "people",
      sub("bed", e.bedId, "A bed"), `${who} assigned a bed.`);
    case "hs-vacate": return make("people.bed-vacated", "people",
      sub("bed", e.bedId, "A bed"), `${who} vacated a bed.`);
    case "hs-step": return make("people.housing-step-booked", "people",
      sub("housing", e.personKey, "A housing step"),
      `${who} booked a ${e.step === "move-in" ? "move-in" : "move-out"} ` +
      "checklist.");
    case "ct-prompt": return make("people.contractor-review-booked",
      "people", sub("contractor", e.contractorId, "A contractor"),
      `${who} booked a review of a contractor arrangement.`);
    case "ct-decline": return make("people.contractor-review-declined",
      "people", sub("contractor", e.contractorId, "A contractor"),
      `${who} declined a contractor review prompt.`);
  }
}
