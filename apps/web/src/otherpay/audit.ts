import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { OtherAction } from "./state";

/**
 * The audit line for each step of an Other payment. It names the
 * payment by its own id and says "not a payroll"; it never holds an
 * amount, the person paid or a reference (the trail is read by roles
 * that may not see pay). Called with the state from before the action.
 */
export function otherAudit(a: OtherAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who, s } = c;
  const p = a.id === "" ? undefined
    : s.otherPay.items.find((x) => x.id === a.id);
  const id = a.id === "" ? `OP-${String(s.otherPay.seq).padStart(4, "0")}`
    : p?.id ?? "";
  const subject: AuditAddition["subject"] = { kind: "other-payment", id,
    label: `Other payment ${id}, not a payroll` };
  const what = `an Other payment (${id}, not a payroll)`;
  switch (a.type) {
    case "op-save": return make(a.id === "" ? "pay.other-drafted"
      : "pay.other-edited", "pay", subject, `${who} ${a.id === ""
      ? "started" : "changed the draft of"} ${what}: ${a.input.type}.`);
    case "op-send": return make("pay.other-sent", "pay", subject,
      `${who} sent ${what} for sign-off.`);
    case "op-sign": return make("pay.other-signed", "pay", subject,
      `${who} ${p !== undefined && p.signs.filter((x) => x === null)
        .length === 1 ? "gave the final sign-off to" : "checked"} ${what}.`);
    case "op-decline": return make("pay.other-declined", "pay", subject,
      `${who} declined ${what}. A reason was given.`);
    case "op-undo": return make("pay.other-step-undone", "pay", subject,
      `${who} took back their step on ${what}.`);
    case "op-paid": {
      // A signed-off bonus run is paid here too, as a bonus.
      const run = p !== undefined ? undefined
        : s.bonusRuns.find((r) => r.id === a.id);
      if (run === undefined) {
        return make("pay.other-paid", "pay", subject, `${who} recorded ` +
          `${what} as paid. It is not part of the payroll.`);
      }
      if (s.otherPay.runsPaid?.[run.id] !== undefined) return null;
      return make("pay.other-paid", "pay", { kind: "other-payment",
        id: run.id, label: `Bonus run ${run.id}, not a payroll` },
      `${who} recorded a bonus run (${run.id}, not a payroll) as paid. ` +
        "It is not part of the payroll.");
    }
  }
}
