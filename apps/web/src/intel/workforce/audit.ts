import type { AuditAddition } from "../../demo/audit-state";
import type { IntelAction } from "../../demo/intel-state";
import type { DemoState } from "../../demo/state";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

/**
 * The trail line for a workforce intelligence step. The trail is read
 * by roles that may not see these pages (IT reads it), so a line holds
 * the actor, the kind of step and a draft or proposal id only: never a
 * person's name or id, never an amount, never a draft's typed name.
 */
export function intelAudit(a: IntelAction, s: DemoState, make: Make,
  who: string): AuditAddition | null {
  const draft = (id: string): AuditAddition["subject"] =>
    ({ kind: "draft-structure", id, label: "A draft structure" });
  const prop = (id: string): AuditAddition["subject"] =>
    ({ kind: "proposal", id, label: "A proposal" });
  const setting: AuditAddition["subject"] = { kind: "setting",
    id: "intel", label: "Workforce intelligence settings" };
  switch (a.op) {
    case "flag": return make("setup.intel-module-switched", "setup",
      { kind: "module", id: a.id, label: "A workforce intelligence module" },
      `${who} switched a workforce intelligence module ${
        a.on ? "on" : "off"}.`);
    case "settings": return make("setup.intel-settings-changed", "setup",
      setting, `${who} changed the Emiratisation or regulated-role ` +
        "settings.");
    case "draft-new": return make("people.structure-draft-started",
      "people", draft(`draft-${String(s.intel.nextDraft)}`),
      `${who} started a private draft of a new structure.`);
    case "move": return make("people.structure-draft-moved", "people",
      draft(a.draftId), `${who} moved one person in a draft structure.`);
    case "merge": return make("people.structure-draft-merged", "people",
      draft(a.draftId), `${who} merged two units in a draft structure.`);
    case "rename": return make("people.structure-draft-renamed", "people",
      draft(a.draftId), `${who} renamed a unit in a draft structure.`);
    case "add-unit": return make("people.structure-draft-unit-added",
      "people", draft(a.draftId), `${who} added a unit to a draft ` +
        "structure.");
    case "redundant": return make(a.on
      ? "people.structure-draft-marked" : "people.structure-draft-unmarked",
    "people", draft(a.draftId), `${who} ${a.on ? "marked" : "unmarked"} ` +
      "one post as redundant in a draft structure.");
    case "manager": return make("people.structure-draft-line-set",
      "people", draft(a.draftId), `${who} set one reporting line in a ` +
        "draft structure.");
    case "share": return make(a.on ? "people.structure-draft-shared"
      : "people.structure-draft-unshared", "people", draft(a.draftId),
    `${who} ${a.on ? "shared a draft structure read-only with the " +
      "General manager" : "took back a shared draft structure"}.`);
    case "delete": return make("people.structure-draft-deleted", "people",
      draft(a.draftId), `${who} deleted a draft structure.`);
    case "proposal": return make("people.workforce-proposal-saved",
      "people", prop(`prop-${String(s.intel.nextProposal)}`),
      `${who} saved a ${a.kind === "pay-equity" ? "pay" : "hiring"} ` +
        "proposal for sign off.");
    case "decide": return make(a.status === "signed-off"
      ? "people.workforce-proposal-signed-off"
      : "people.workforce-proposal-declined", "people", prop(a.id),
    `${who} ${a.status === "signed-off" ? "signed off" : "declined"} ` +
      "a proposal. Nothing in pay or hiring changed." +
      (a.status === "declined" ? " A reason was given." : ""));
  }
}
