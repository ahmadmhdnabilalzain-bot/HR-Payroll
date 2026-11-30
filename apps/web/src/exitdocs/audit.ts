import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import type { ExitDocAction } from "./state";

/**
 * The audit line for a step on a settlement document: who did what, to
 * whose document. The line names the person and the document's
 * reference; it never holds an amount or the words of a refusal or of
 * HR's reasons (the trail is read by roles that see no pay). A step
 * HR takes outside the usual figures, removing the allowance deduction
 * or adding a notice line, is named in the line, with the reason left
 * on the document. `c.s` is the state before.
 */
export function exitDocAudit(a: ExitDocAction, c: AuditCtx):
  AuditAddition | null {
  const nm = (id: string) => c.d.people.person(id)?.name.en ?? id;
  if (a.type === "exit-policy-set") return policyLine(a, c);
  if (a.type === "exit-notice-set") {
    const person = nm(a.employeeId);
    return c.make("people.settlement-notice-set", "people",
      { kind: "settlement-notice", id: a.employeeId,
        label: `Contract notice, ${person}`, personId: a.employeeId },
      a.days === null
        ? `${c.who} put the company notice period back for ${person}.`
        : `${c.who} set the contract notice for ${person} to ${a.days} ` +
          "days.");
  }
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
    case "settle-doc-issue": {
      const k = a.draft.choices;
      const extra = [...(k.deductRemoved ? [" HR removed the allowance " +
        "deduction for this case; the reason is on the document."] : []),
      ...(k.hrNoticeDays > 0 ? [" HR added a notice line; the reason is " +
        "on the document."] : [])].join("");
      return c.make("people.settlement-doc-issued", "people", subject,
        `${c.who} issued the settlement document for ${person}.${extra}`);
    }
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

/** The company settings: each changed value is named, none is a sum. */
function policyLine(a: Extract<ExitDocAction, { type: "exit-policy-set" }>,
  c: AuditCtx): AuditAddition {
  const p = a.patch;
  const parts = [
    ...(p.noticeDays === undefined ? []
      : [`the notice period to ${p.noticeDays} days`]),
    ...(p.dailyDivisor === undefined ? []
      : [`the wage month to ${p.dailyDivisor} days`]),
    ...(p.deductOwed === undefined ? []
      : [p.deductOwed ? "taking an owed allowance on"
        : "taking an owed allowance off"]),
  ];
  return c.make("people.settlement-policy-set", "people",
    { kind: "settlement-policy", id: "exit-policy",
      label: "Settlement document settings", personId: null },
    `${c.who} changed the settlement document settings: ` +
    `${parts.join(", ") || "no change"}.`);
}
