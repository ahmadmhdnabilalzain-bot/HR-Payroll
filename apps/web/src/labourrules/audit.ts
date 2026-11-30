import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { LrAction } from "./state";

/**
 * The audit line for every action here. A line names the kind of
 * reminder and a record id only: never a person's name, a date of
 * leave or an amount. A reminder booked as a task is the company's
 * own; nothing is filed.
 */
export function labourRulesAudit(a: LrAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who } = c;
  const to = (kind: string, id: string, label: string) =>
    ({ kind, id, label });
  switch (a.op) {
    case "book":
      return make("people.labour-reminder-booked", "people",
        to("reminder", a.ref, a.kind === "hire-book"
          ? "A hire reminder" : "A leaver reminder"),
        `${who} booked a ${a.kind === "hire-book" ? "hire" : "leaver"} ` +
        "reminder as a task. It is the company's own reminder, not a " +
        "filing.");
    case "entry":
      return make(a.date === "" ? "people.labour-entry-cleared"
        : "people.labour-entry-set", "people",
      to("person", a.personId, "An entry date"),
      a.date === "" ? `${who} went back to the joining date for a ` +
        "hire reminder." : `${who} entered the entry date a hire ` +
        "reminder counts from. It is the company's own record.");
    case "unbook":
      return make("people.labour-reminder-unbooked", "people",
        to("reminder", a.ref, "A reminder"),
        `${who} took back the task booked for a reminder.`);
  }
}
