import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import type { ExitDocAction } from "./state";

/**
 * The audit line for a step on a settlement document: who did what, to
 * whose document. The line names the person and the document's
 * reference; it never holds an amount or the words of a refusal (the
 * trail is read by roles that see no pay). `c.s` is the state before.
 */
export function exitDocAudit(a: ExitDocAction, c: AuditCtx):
  AuditAddition | null {
  const nm = (id: string) => c.d.people.person(id)?.name.en ?? id;
  const doc = a.type === "settle-doc-issue" ? null
    : c.s.settleDocs.find((x) => x.id === a.id);
  const employeeId = a.type === "settle-doc-issue" ? a.draft.employeeId
    : doc?.employeeId;
  if (employeeId === undefined) return null;
  const ref = doc?.reference ?? `SD-${c.s.nextSettleDoc}`;
  const person = nm(employeeId);
  const subject = { kind: "settlement-document",
    id: doc?.id ?? `sd-${c.s.nextSettleDoc}`,
    label: `Settlement document, ${person}`, personId: employeeId };
  switch (a.type) {
    case "settle-doc-issue":
      return c.make("people.settlement-doc-issued", "people", subject,
        `${c.who} issued the settlement document for ${person}.`);
    case "settle-doc-sign":
      return c.make("people.settlement-doc-signed", "people", subject,
        a.sign.method === "typed"
          ? `${person} signed the settlement document ${ref}.`
          : `${c.who} recorded the signed copy of the settlement ` +
            `document ${ref} for ${person}.`);
    case "settle-doc-refuse":
      return c.make("people.settlement-doc-refused", "people", subject,
        `${c.who} recorded that ${person} did not sign the settlement ` +
        `document ${ref}.`);
    case "settle-doc-withdraw":
      return c.make("people.settlement-doc-withdrawn", "people", subject,
        `${c.who} withdrew the settlement document ${ref} for ${person}.`);
    case "settle-doc-undo":
      return c.make("people.settlement-doc-step-undone", "people", subject,
        `${c.who} took back the last step on the settlement document ` +
        `${ref} for ${person}.`);
  }
}
