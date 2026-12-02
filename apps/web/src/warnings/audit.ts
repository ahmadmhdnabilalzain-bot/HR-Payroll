import { audit, type AuditDef } from "../kernel/define";
import type { WarnAction } from "./state";

/**
 * One audit line per warning action (24ce). The trail is read by the IT
 * manager, so a line holds only the case reference and what was done:
 * never the person's name, the kind of breach, the rung, a reason, the
 * statement, the letter's words or a day count. The subject carries the
 * person's id so HR's own history finds the line; the label is the
 * reference. A decision names HR as the actor, as every other line does.
 */
type Handled = WarnAction["type"];
const TYPES: Record<Handled, true> = { "warn-book": true,
  "warn-decline": true, "warn-statement": true, "warn-letter": true,
  "warn-issue": true, "warn-grieve": true, "warn-answer": true,
  "warn-revoke": true, "warn-settings": true, "warn-sick-open": true,
  "warn-sick-evidence": true, "warn-sick-decide": true };

export const warnAudit = (): AuditDef => audit<WarnAction>(TYPES,
  (a, c) => {
    if (a.type === "warn-settings") {
      return c.make("people.warning-settings", "setup", { kind: "setting",
        id: "warnings", label: "Warning rules" }, `${c.who} saved version ` +
        `${c.s.warnSettings.version + 1} of the warning rules and ` +
        "letter wording.");
    }
    const subject = (id: string, ref: string, personId: string) =>
      ({ kind: "warning", id, type: "warning" as const, label: ref,
        personId });
    if (a.type === "warn-sick-open") {
      const ref = `WRN-${a.draft.bookedOn.slice(0, 4)}-${String(
        c.s.warnSeq).padStart(4, "0")}`;
      return c.make("people.warning-sick-opened", "people",
        subject(`warn-${c.s.warnSeq}`, ref, a.draft.employeeId),
        `${c.who} opened ER case ${ref} on a sick absence.`);
    }
    if (a.type === "warn-book" || a.type === "warn-decline") {
      const ref = `WRN-${a.draft.bookedOn.slice(0, 4)}-${String(
        c.s.warnSeq).padStart(4, "0")}`;
      const sub = subject(`warn-${c.s.warnSeq}`, ref, a.draft.employeeId);
      return a.type === "warn-book"
        ? c.make("people.warning-booked", "people", sub,
          `${c.who} booked disciplinary case ${ref}.`)
        : c.make("people.warning-declined", "people", sub,
          `${c.who} declined a suggested case, ${ref}. A reason was ` +
          "given.");
    }
    const k = c.s.warnCases.find((x) => x.id === a.id);
    if (k === undefined) return null;
    const sub = subject(k.id, k.reference, k.employeeId);
    switch (a.type) {
      case "warn-statement": return c.make("people.warning-statement",
        "people", sub, `A statement was recorded on ${k.reference}.`);
      case "warn-letter": return c.make("people.warning-letter-edited",
        "people", sub, `${c.who} edited the letter of ${k.reference}.`);
      case "warn-issue": return c.make("people.warning-issued", "people",
        sub, `${c.who} signed off ${k.reference} and held its letter.`);
      case "warn-grieve": return c.make("people.warning-grievance",
        "people", sub, `A grievance was filed on ${k.reference}.`);
      case "warn-answer": return c.make("people.warning-answered",
        "people", sub, `${c.who} answered the grievance on ` +
        `${k.reference}.`);
      case "warn-sick-evidence": return c.make(
        "people.warning-sick-evidence", "people", sub,
        `${c.who} saved the evidence checklist of ${k.reference}.`);
      case "warn-sick-decide": return c.make(
        "people.warning-sick-finding", "people", sub,
        `${c.who} recorded a finding on ${k.reference}.`);
      case "warn-revoke": return c.make("people.warning-revoked",
        "people", sub, `${c.who} took back ${k.reference}. It stays in ` +
        "the history.");
    }
  });
