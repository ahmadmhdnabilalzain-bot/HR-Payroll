import { layoutOf } from "@payroll/engine";
import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { batchOf, world } from "../payables/world";
import { batchSent, runChannel, sentBatch } from "./match";
import { sendOf, type BankChanAction } from "./state";

/**
 * The audit line for each step on the bank channel: who sent which
 * batch through the Demo channel in which layout, and who read the
 * result lines, with counts. Never an amount, an account or a
 * reference. Called with the state from before the action; a refused
 * step writes nothing because the reducer left the state as it was.
 */
export function bankChanAudit(a: BankChanAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who } = c;
  if (a.type === "bc-direct") {
    const subject: AuditAddition["subject"] = { kind: "payment-channel",
      id: "direct-bank-payment", label: "Direct bank payment" };
    return make("pay.direct-bank-payment", "pay", subject,
      `${who} turned Direct bank payment ${a.value ? "on" : "off"}. ` +
      "Nothing left the system.");
  }
  const w = world(c.s.payables);
  const b = batchOf(w, a.batch);
  const label = b?.ref ?? "A payment batch";
  const subject: AuditAddition["subject"] = { kind: "payment-batch",
    id: a.batch, label };
  switch (a.type) {
    case "bc-send": return make("pay.batch-channel-sent", "pay", subject,
      `${who} sent the payment batch ${label} through the Demo channel ` +
      `in ${layoutOf(a.layout)?.name ?? "a demo layout"}. Nothing left ` +
      "the system.");
    case "bc-read": {
      const x = sendOf(c.s.bankChan, a.batch);
      const sent = b === undefined ? [] : batchSent(w, b);
      const r = x === undefined ? null : runChannel(sent, sentBatch(
        "supplier", b?.ref ?? a.batch, x.layout, sent), c.d.payCalendar()
        .asOf, x.rule);
      const n = r?.report.counts;
      return make("pay.batch-channel-read", "pay", subject,
        `${who} read the Demo channel's result lines for ${label}` + (n ===
          undefined ? "." : `: ${n.matched} matched, ${n.rejected} ` +
          `rejected, ${n.missing} missing, ${n.unexpected} unexpected.`));
    }
  }
}
