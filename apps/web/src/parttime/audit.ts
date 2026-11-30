import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { PartTimeAction } from "./state";

/**
 * The audit line for every action here. Roles that see no pay read
 * the trail, so a line names the kind of step and a record id only:
 * never a name, an amount or a typed reason.
 */
export function partTimeAudit(a: PartTimeAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who, s } = c;
  const to = (kind: string, id: string, label: string) =>
    ({ kind, id, label });
  switch (a.op) {
    case "week":
      return make("setup.part-time-week-set", "setup",
        to("setting", "part-time-week", "Full-time week"),
        `${who} ${a.hours === null ? "cleared" : "changed"} the ` +
        "company's full-time week.");
    case "hours":
      return make("people.part-time-hours-set", "people",
        to("person", a.empId, "A person's contract hours"),
        `${who} ${a.hours === null ? "cleared" : "set"} a person's ` +
        "contract hours. The previews change no payslip or balance.");
    case "prob-add":
      return make("people.probation-recorded", "people",
        to("probation", `pt-${s.partTime.seq}`, "A probation record"),
        `${who} recorded a probation${a.otherEntity
          ? " at a different employer or separate company, with a note"
          : ""}.`);
    case "prob-void":
      return make("people.probation-voided", "people",
        to("probation", a.id, "A probation record"),
        `${who} voided a probation record, with a reason. It stays on ` +
        "file.");
  }
}
