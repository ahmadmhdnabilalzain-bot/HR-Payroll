import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { idOf } from "./model";
import type { BulkExitAction } from "./state";

/**
 * The audit line for each step. It names the batch, the payment or the
 * run by its own id and says "not a payroll" for a run; it never holds
 * an amount or a reference (the trail is read by roles that may not
 * see pay). Called with the state from before the action, and only
 * when the action changed the state.
 */
export function bulkExitAudit(a: BulkExitAction, c: AuditCtx)
  : AuditAddition | null {
  const { make, who, s } = c;
  const b = s.bulkExit;
  const batch = (id: string): AuditAddition["subject"] => ({
    kind: "settle-batch", id, label: `Settlement batch ${id}` });
  const run = (id: string): AuditAddition["subject"] => ({
    kind: "resettle-run", id, label: `Resettlement run ${id}, not a ` +
      "payroll" });
  const pay = (id: string, person: string): AuditAddition["subject"] => ({
    kind: "exit-payment", id, label: `Payment at exit ${id}`,
    personId: person });
  switch (a.type) {
    case "bx-book": {
      const id = idOf("BS", b.seq.batch);
      return make("pay.settle-batch-booked", "pay", batch(id),
        `${who} booked settlement batch ${id} from an imported file ` +
        `(${a.rows.length} people).`);
    }
    case "bx-unbook": return make("pay.settle-batch-undone", "pay",
      batch(a.id), `${who} took back settlement batch ${a.id}.`);
    case "bx-pay": {
      const id = idOf("XP", b.seq.pay);
      return make("pay.exit-payment-recorded", "pay",
        pay(id, a.employeeId), `${who} recorded a payment made at exit ` +
        `(${id}).`);
    }
    case "bx-pay-undo": {
      const p = b.payments.find((x) => x.id === a.id);
      return make("pay.exit-payment-undone", "pay",
        pay(a.id, p?.employeeId ?? ""), `${who} took back the payment ` +
        `at exit ${a.id}.`);
    }
    case "bx-run": {
      const id = idOf("RS", b.seq.run);
      return make("pay.resettle-made", "pay", run(id), `${who} made ` +
        `resettlement run ${id} (${a.lines.length} people, not a ` +
        "payroll) and sent it for sign-off.");
    }
    case "bx-run-sign": return make("pay.resettle-signed", "pay",
      run(a.id), `${who} signed off resettlement run ${a.id}.`);
    case "bx-run-decline": return make("pay.resettle-declined", "pay",
      run(a.id), `${who} declined resettlement run ${a.id} with a ` +
      "reason.");
    case "bx-run-paid": return make("pay.resettle-paid", "pay",
      run(a.id), `${who} recorded resettlement run ${a.id} as paid. ` +
      "It is not part of the payroll.");
    case "bx-run-undo": return make("pay.resettle-step-undone", "pay",
      run(a.id), `${who} took back their step on resettlement run ` +
      `${a.id}.`);
  }
}
