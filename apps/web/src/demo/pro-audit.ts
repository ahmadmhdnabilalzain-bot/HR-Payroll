import type { AuditAddition } from "./audit-state";
import type { DemoData } from "./data/types";
import type { ProAction, ProCase } from "./pro-state";
import type { DemoState } from "./state";

/** The line's words when a decline was given a reason (never the text). */
const GIVEN = " A reason was given.";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

/**
 * The audit line for each step on the PRO desk (the provider appends
 * it; the trail is append only, so an undo is an entry too). `s` is
 * the state before the action. A line never holds an amount, a file's
 * words or a message's words. The PRO is not a person in the company:
 * the line names the firm and the case, and the actor shown is the
 * person whose browser the demo is open in.
 */
export function proAudit(a: ProAction, s: DemoState, d: DemoData,
  make: Make, who: string): AuditAddition | null {
  const row = (rowId: string) => d.expiry.feed().find((r) =>
    r.id === rowId);
  const labelOf = (c: Pick<ProCase, "ref" | "rowId">): string => {
    const r = row(c.rowId);
    return `${c.ref}, ${r === undefined ? "paper" : `${r.display.kind}, ` +
      r.holderName}`;
  };
  const subject = (c: Pick<ProCase, "id" | "ref" | "rowId">):
    AuditAddition["subject"] => ({ kind: "pro-case", id: c.id,
    label: labelOf(c) });
  const find = (id: string): ProCase | undefined =>
    s.proCases.find((c) => c.id === id);
  const pro = (c: ProCase): string => c.pro.name;
  const on = (id: string, code: string, text: (c: ProCase) => string,
    area: AuditAddition["area"] = "people"): AuditAddition | null => {
    const c = find(id);
    return c === undefined ? null : make(`people.pro-${code}`, area,
      subject(c), text(c));
  };
  switch (a.type) {
    case "pro-share": return make("people.pro-shared", "people",
      subject({ ...a.draft, id: `pc-${a.draft.seq}` }),
      `${who} shared ${labelOf(a.draft)} with ${a.draft.pro.name}.`);
    case "pro-unshare": return on(a.caseId, "share-undone",
      (c) => `${who} took back the share of ${labelOf(c)}.`);
    case "pro-seen": return on(a.caseId, "seen",
      (c) => `${pro(c)} opened the link for ${labelOf(c)}.`);
    case "pro-say": return on(a.msg.caseId, "comment",
      (c) => a.msg.from === "pro" ? `${pro(c)} commented on ${c.ref}.`
        : `${who} commented on ${c.ref}.`);
    case "pro-ask": return on(a.ask.caseId, "request",
      (c) => `${pro(c)} asked HR for ${d.pro.askWord[a.ask.kind]
        .toLowerCase()} on ${c.ref}.`);
    case "pro-answer": {
      const r = s.proRequests.find((x) => x.id === a.answer.requestId);
      return r === undefined ? null : on(r.caseId, a.answer.outcome ===
        "sent" ? "request-sent" : "request-declined", (c) =>
        `${who} ${a.answer.outcome === "sent" ? "sent what was asked"
          : "declined a request"} on ${c.ref}.` +
        (a.answer.outcome === "declined" ? GIVEN : ""));
    }
    case "pro-unanswer": {
      const r = s.proRequests.find((x) => x.id === a.requestId);
      return r === undefined ? null : on(r.caseId, "answer-undone",
        (c) => `${who} took back an answer on ${c.ref}.`);
    }
    case "pro-quote": return on(a.quote.caseId, "quote",
      (c) => `${pro(c)} attached a ${a.quote.kind} to ${c.ref}.`);
    case "pro-decide": {
      const q = s.proQuotes.find((x) => x.id === a.decision.quoteId);
      return q === undefined ? null : on(q.caseId, a.decision.outcome ===
        "signed-off" ? "quote-signed-off" : "quote-declined", (c) =>
        `${who} ${a.decision.outcome === "signed-off" ? "signed off"
          : "declined"} the ${q.kind} on ${c.ref}.` +
        (a.decision.outcome === "declined" ? GIVEN : ""));
    }
    case "pro-undecide": {
      const q = s.proQuotes.find((x) => x.id === a.quoteId);
      return q === undefined ? null : on(q.caseId, "decision-undone",
        (c) => `${who} took back a decision on the ${q.kind} on ` +
          `${c.ref}.`);
    }
    case "pro-move": return on(a.move.caseId, `step-${a.move.step}`,
      (c) => a.move.step === "closed" ? `${who} closed ${c.ref}.`
        : `${pro(c)} marked ${c.ref} ${a.move.step === "in-progress"
          ? "In progress" : "Documents returned"}.`);
    case "pro-unmove": {
      const m = s.proMoves.find((x) => x.id === a.id);
      return m === undefined ? null : on(m.caseId, "step-undone",
        (c) => `A step on ${c.ref} was taken back.`);
    }
    case "pro-fin-decide": {
      const q = s.proQuotes.find((x) => x.id === a.decision.quoteId);
      return q === undefined ? null : on(q.caseId, a.decision.outcome ===
        "signed-off" ? "finance-accepted" : "finance-declined", (c) =>
        `${who} ${a.decision.outcome === "signed-off" ? "accepted for " +
          "Finance" : "declined for Finance"} the quotation on ${c.ref}.` +
        (a.decision.outcome === "declined" ? GIVEN : ""),
      "pay");
    }
    case "pro-fin-undecide": {
      const q = s.proQuotes.find((x) => x.id === a.quoteId);
      return q === undefined ? null : on(q.caseId, "finance-undone",
        (c) => `${who} took back Finance's acceptance on ${c.ref}.`,
        "pay");
    }
    case "pro-handoff": return on(a.handoff.caseId, "handed-to-payables",
      (c) => `${who} sent the accepted quotation on ${c.ref} to supplier ` +
        "payables.", "pay");
    case "pro-pay": return on(a.payment.caseId, a.payment.method ===
      "cheque" ? "paid-cheque" : "paid-transfer", (c) =>
      `${who} recorded ${c.ref} as paid by ${a.payment.method === "cheque"
        ? "cheque, with a copy attached" : "bank transfer"}.`, "pay");
    case "pro-unhandoff": return on(a.caseId, "handoff-reset",
      (c) => `${who} took the declined bill off ${c.ref} to send it ` +
        "again.", "pay");
    case "pro-unpay": return on(a.caseId, "payment-undone",
      (c) => `${who} took back the payment record on ${c.ref}.`,
      "pay");
    case "pro-set": return make("setup.pro-assigned", "setup",
      { kind: "setup", id: "pro", label: "Assigned PRO" },
      a.pro === null ? `${who} reset the assigned PRO to the default.`
        : a.pro === "none" ? `${who} removed the assigned PRO.`
          : `${who} assigned ${a.pro.name} as the company's PRO.`);
  }
}
