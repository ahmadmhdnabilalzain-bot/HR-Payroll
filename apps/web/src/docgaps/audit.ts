import { audit, type AuditDef } from "../kernel/define";
import { remindable } from "./rules";
import type { DocGapsAction } from "./state";

/**
 * One audit line per action (DOC-022). A line holds the person, the
 * kind of document and what was done: never a reason HR typed, a
 * document number or any amount.
 */
const TYPES: Record<DocGapsAction["type"], true> = { "dg-starter": true,
  "dg-rule-add": true, "dg-rule-edit": true, "dg-rule-active": true,
  "dg-remind": true, "dg-waive": true, "dg-unwaive": true };

const rules = { kind: "setting", id: "docgaps",
  label: "Mandatory document rules" };

export const docGapsAudit = (): AuditDef => audit<DocGapsAction>(TYPES,
  (a, c) => {
    const emp = (id: string) => ({ kind: "employee", id,
      label: c.d.employee(id).name.en, personId: id });
    switch (a.type) {
      case "dg-starter": return c.make("people.docgaps-starter", "setup",
        rules, `${c.who} added the suggested list of mandatory ` +
        "documents.");
      case "dg-rule-add": return c.make("people.docgaps-rule-added",
        "setup", rules, `${c.who} added a mandatory document rule: ` +
        `${a.kind}.`);
      case "dg-rule-edit": return c.make("people.docgaps-rule-edited",
        "setup", rules, `${c.who} saved a new version of a mandatory ` +
        `document rule: ${a.kind}.`);
      case "dg-rule-active": return c.make("people.docgaps-rule-" +
        (a.active ? "on" : "off"), "setup", rules, `${c.who} switched ` +
        `a mandatory document rule ${a.active ? "on" : "off"}.`);
      case "dg-remind": {
        const ok = remindable(c.s.dgReminders, a.items, a.on);
        if (ok.length === 0) return null;
        const one = ok.length === 1 ? ok[0] : undefined;
        return c.make("people.docgaps-reminded", "people",
          one === undefined ? rules : emp(one.employeeId),
          one === undefined
            ? `${c.who} sent ${ok.length} reminders for missing documents.`
            : `${c.who} sent a reminder for a missing ${one.kind}.`);
      }
      case "dg-waive":
        if (a.reason.trim() === "" || c.s.dgWaivers.some((w) =>
          w.employeeId === a.employeeId && w.kind === a.kind &&
          w.takenBackOn === null)) return null;
        return c.make("people.docgaps-waived", "people",
        emp(a.employeeId), `${c.who} signed a waiver of ${a.kind} for ` +
        `${c.d.employee(a.employeeId).name.en}.`);
      case "dg-unwaive": {
        const w = c.s.dgWaivers.find((x) => x.id === a.id);
        if (w === undefined || w.takenBackOn !== null) return null;
        return c.make("people.docgaps-waiver-back", "people",
          emp(w.employeeId), `${c.who} took back a waiver of ${w.kind}.`);
      }
    }
  });
