import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { RemovalAction } from "./removal";

const sub = (kind: string, id: string, label: string):
  AuditAddition["subject"] => ({ kind, id, label });

const POLICY = sub("privacy", "removal-on-request", "Removal on request");

/**
 * The audit line for each step of removal on request. It never names
 * the person (only the request id, and after removal the pseudonym)
 * and never an amount: IT reads the trail.
 */
export function removalAudit(a: RemovalAction, c: AuditCtx)
  : AuditAddition | null {
  const { make, who } = c;
  const e = a.event;
  switch (e.kind) {
    case "policy-ask": return make("setup.removal-policy-asked", "setup",
      POLICY, `${who} asked to turn removal on request ` +
      `${e.to ? "on" : "off"}, with a reason; it waits for the General ` +
      "manager.");
    case "policy-decide": return make(e.verdict === "sign"
      ? "setup.removal-policy-signed" : "setup.removal-policy-declined",
    "setup", POLICY, `${who} ${e.verdict === "sign" ? "signed off"
      : "declined"} a change to removal on request.`);
    case "step": return make(e.verdict === "sign"
      ? "setup.removal-signed" : "setup.removal-declined", "setup",
    sub("data-request", e.request, "Data request"),
    `${who} ${e.verdict === "sign" ? "signed off" : "declined"} the ` +
      `removal asked in ${e.request} (${e.role === "hr" ? "HR"
        : "General manager"} step).`);
    case "anonymise": return make("setup.person-anonymised", "setup",
      sub("data-request", e.request, "Data request"),
      `${who} completed the removal asked in ${e.request}: personal ` +
      `details replaced by "${e.pseudonym}"; pay figures and legal ` +
      "records kept until the retention date; audit entries kept.");
  }
}
