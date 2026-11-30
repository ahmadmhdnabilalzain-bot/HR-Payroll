import type { AuditAddition } from "../demo/audit-state";
import type { AssistAction } from "./assist-state";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

/**
 * The audit line for an Assistant step: who, which rule answered (or
 * that none did), or how many fields a receipt text gave. NEVER the
 * question, the receipt text, a merchant or an amount.
 */
export function assistAudit(a: AssistAction, make: Make, who: string)
  : AuditAddition {
  const e = a.entry;
  const subject = { kind: "assistant", id: e.ref,
    label: e.kind === "ask" ? "An Assistant question" : "A receipt text" };
  return e.kind === "ask"
    ? make("people.assistant-asked", "people", subject,
      `${who} asked the Assistant; ${e.ref === "none"
        ? "no rule matched" : e.ref.startsWith("denied:")
          ? `rule ${e.ref.slice(7)} is not for their role`
          : `rule ${e.ref} answered`}.`)
    : make("people.receipt-text-read", "people", subject,
      `${who} read a receipt text; fields found: ${e.ref}.`);
}
