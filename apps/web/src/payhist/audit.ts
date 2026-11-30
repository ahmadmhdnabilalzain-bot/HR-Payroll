import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { fileId, swiftOf } from "./model";
import type { PayHistAction } from "./state";

/**
 * The audit line for each step. It names the file by its id, or the
 * person whose bank record changed; it holds no amount (the trail is
 * read by roles that may not see pay). A SWIFT code identifies a bank,
 * not an account, so the line names the old and the new code.
 */
export function payHistAudit(a: PayHistAction, c: AuditCtx)
  : AuditAddition | null {
  const { make, who, s, d } = c;
  const file = (id: string): AuditAddition["subject"] => ({
    kind: "salary-history", id, label: `Salary history file ${id}` });
  switch (a.type) {
    case "ph-store": {
      const id = fileId(s.payHist.seq);
      const people = new Set(a.rows.map((r) => r.employeeId)).size;
      return make("pay.salary-history-stored", "pay", file(id),
        `${who} stored salary history file ${id} (${a.rows.length} ` +
        `revisions for ${people} people). Today's pay is not changed.`);
    }
    case "ph-unstore": return make("pay.salary-history-undone", "pay",
      file(a.id), `${who} took back salary history file ${a.id}.`);
    case "ph-swift": {
      const was = swiftOf(s.payHist, a.employeeId);
      const code = a.code.replace(/\s+/g, "").toUpperCase();
      const name = d.employee(a.employeeId).name.en;
      return make("people.swift-code-changed", "people", {
        kind: "employee", id: a.employeeId,
        label: `Bank record, ${name}` }, `${who} ${code === ""
        ? `cleared the SWIFT code (was ${was})` : `set the SWIFT code to ` +
        `${code}${was === "" ? "" : ` (was ${was})`}`} on ${name}'s ` +
        "bank record.");
    }
  }
}
