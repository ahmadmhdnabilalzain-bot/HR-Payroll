import { ROUTE_SAMPLES } from "@payroll/demo-data";
import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import { roleWord } from "./model";
import type { UxPeopleAction } from "./state";

/**
 * The audit line for each step. A delegation names who delegated what to
 * whom, with the old holder and the new one (the diff). A line about
 * empathetic mode never names the person or the kind of event: the
 * trail reaches IT and every item history.
 */
export function uxPeopleAudit(a: UxPeopleAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who, s, d } = c;
  const name = (id: string | null): string => id === null ? "nobody"
    : d.people.person(id)?.name.en ?? id;
  const title = (id: string): string =>
    ROUTE_SAMPLES.find((x) => x.id === id)?.title ?? "a request";
  const routing = (id: string): AuditAddition["subject"] => ({
    kind: "routing", id, label: "Approval routing" });
  const setting: AuditAddition["subject"] = { kind: "setting",
    id: "empathetic-mode", label: "Empathetic mode" };
  switch (a.type) {
    case "ux-delegate": return make("people.step-delegated", "people",
      routing(a.stepId), `${who} delegated the ${roleWord(a.role)} step ` +
      `of ${title(a.stepId)} to ${name(a.to)}. Before: ${name(a.from)}. ` +
      `After: ${name(a.to)}.`);
    case "ux-undelegate": {
      const x = s.uxPeople.delegations.find((y) => y.seq === a.seq);
      if (x === undefined) return null;
      return make("people.step-delegation-undone", "people",
        routing(x.stepId), `${who} took back a delegation of the ` +
        `${roleWord(x.role)} step of ${title(x.stepId)}. Before: ` +
        `${name(x.to)}. After: ${name(x.replaced?.to ?? x.from)}.`);
    }
    case "ux-empathy-set": return make("setup.empathetic-mode", "setup",
      setting, `${who} turned empathetic mode ${a.on ? "on" : "off"} ` +
      "for the company.");
    case "ux-care-add": return make("people.celebrations-paused",
      "people", setting, `${who} paused celebratory messages for one ` +
      "person after a recorded personal event.");
    case "ux-care-undo": return make("people.celebrations-resumed",
      "people", setting, `${who} took back a recorded personal event; ` +
      "celebratory messages resume.");
  }
}
