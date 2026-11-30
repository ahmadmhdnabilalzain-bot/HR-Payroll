import type { AuditAddition } from "../demo/audit-state";
import type { AssistAction, AssistEntry } from "./assist-state";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

/** The guards' part of an ask line: provider and flags, never words. */
function detail(e: Omit<AssistEntry, "seq">): string {
  const n = e.removed ?? 0;
  const parts = [e.provider, n > 0
    ? `${n} identifier${n === 1 ? "" : "s"} removed` : undefined,
  e.masked === true ? "amounts masked" : undefined]
    .filter((x): x is string => x !== undefined);
  return parts.length === 0 ? "" : ` (${parts.join("; ")})`;
}

/**
 * The audit line for an Assistant step: who, which rule answered (or
 * that none did, or the guard that stopped it), the provider and the
 * flags; how many fields a receipt text gave; or who switched the
 * Assistant on or off. NEVER the question, an answer, the receipt text,
 * a merchant or an amount.
 */
export function assistAudit(a: AssistAction, make: Make, who: string)
  : AuditAddition {
  if (a.type === "assist-ai-settings") {
    return make("people.assistant-switched", "people",
      { kind: "assistant", id: "switch", label: "The Assistant switch" },
      `${who} switched the Assistant ${a.enabled ? "on" : "off"} for ` +
      "the company.");
  }
  const e = a.entry;
  const subject = { kind: "assistant", id: e.ref,
    label: e.kind === "ask" ? "An Assistant question" : "A receipt text" };
  return e.kind === "ask"
    ? make("people.assistant-asked", "people", subject,
      `${who} asked the Assistant; ${e.ref === "none"
        ? "no rule matched" : e.ref.startsWith("denied:")
          ? `rule ${e.ref.slice(7)} is not for their role`
          : e.ref.startsWith("guard:")
            ? `it was stopped before answering (${e.ref.slice(6)})`
            : `rule ${e.ref} answered`}${detail(e)}.`)
    : make("people.receipt-text-read", "people", subject,
      `${who} read a receipt text; fields found: ${e.ref}.`);
}
