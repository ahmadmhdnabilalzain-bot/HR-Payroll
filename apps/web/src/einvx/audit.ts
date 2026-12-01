import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { kindKey, outcomeKey, reasonKey } from "./outbox";
import { reduceEinvx, type EinvxAction } from "./state";
import { WORDS } from "./words";

/**
 * The audit line for an exchange action: who, what, and the outcome the
 * log recorded. The line is written only when the action changed the
 * state (a refused role or a switched-off exchange writes none).
 */
export function einvxAudit(a: EinvxAction, c: AuditCtx)
  : AuditAddition | null {
  const after = reduceEinvx(c.s, a);
  if (after === c.s) return null;
  const e = after.einvxLog.at(-1);
  if (e === undefined) return null;
  const number = e.invoiceNumber ?? e.ref ?? "";
  const reasons = e.reasons.map((r) => WORDS[reasonKey(r)][0]);
  const tail = reasons.length > 0 ? ` ${reasons.join(" ")}` : "";
  return c.make(`setup.${a.type}`, "setup",
    { kind: "einvx-invoice", id: number, label: number },
    `${c.who}: ${WORDS[kindKey(e)][0]} ${number}. ` +
      `${WORDS[outcomeKey(e)][0]}${tail}`);
}
