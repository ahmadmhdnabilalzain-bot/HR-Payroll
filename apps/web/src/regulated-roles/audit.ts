import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { roleLabel } from "./source";
import type { RegRoleAction } from "./state";

/**
 * The audit line for a sign-off on a role's record: who did what to
 * which role. Never a reference number, a date from the record or the
 * holder's name (the trail is read by roles that may not see the
 * register). The subject carries the item page type so the page's
 * History shows it. An undo is its own line (the trail is append only).
 */
export function regRoleAudit(a: RegRoleAction, c: AuditCtx)
  : AuditAddition | null {
  if (a.type === "regrole-list") {
    return c.make("setup.regulated-role-list-changed", "setup",
      { kind: "regulated-roles", id: a.edit.roleId,
        label: "Regulated role list" },
      `${c.who} ${a.edit.kind === "add" ? "added" : "took off"} the ` +
      `role ${roleLabel(a.edit.roleId)} ${a.edit.kind === "add"
        ? "to" : "from"} the list.`);
  }
  if (a.type === "regrole-list-undo") {
    return c.make("setup.regulated-role-list-undone", "setup",
      { kind: "regulated-roles", id: String(a.id),
        label: "Regulated role list" },
      `${c.who} took back a change to the role list.`);
  }
  const subject = { kind: "regulated-role", id: a.roleId,
    type: "regulated-role", label: `${roleLabel(a.roleId)}, role record` };
  return a.type === "regrole-signoff"
    ? c.make("people.regulated-role-signed", "people", subject,
      `${c.who} signed off the record as complete as entered.`)
    : c.make("people.regulated-role-unsigned", "people", subject,
      `${c.who} took back the sign-off.`);
}
