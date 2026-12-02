import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import type { Action } from "../demo/state";

/**
 * The audit lines of the pay desk's requests and fine decisions: who
 * sent or withdrew a request, who decided a fine. No amount is written
 * into a line (the trail is plain text; Hide amounts cannot reach it).
 */
export function payAudit(a: Action, c: AuditCtx): AuditAddition | null {
  const name = (id: string): string => c.d.employee(id).name.en;
  switch (a.type) {
    case "pay-request": {
      const k = a.draft.kind === "advance" ? "a salary advance"
        : a.draft.kind === "loan" ? "a loan"
          : a.draft.kind === "correction" ? "a pay correction"
            : a.draft.kind === "revision" ? "a salary revision"
              : "a final settlement";
      return c.make("pay.request-sent", "pay", { kind: "approval",
        id: `pay-ap-${c.s.nextPay}`, label: `${name(a.draft.employeeId)}` },
      `${c.who} sent ${k} for ${name(a.draft.employeeId)} for a ` +
        "decision.");
    }
    case "pay-withdraw":
    case "pay-restore": {
      const r = c.s.payRequests.find((x) => x.id === a.id);
      return c.make(a.type === "pay-withdraw" ? "pay.request-withdrawn"
        : "pay.request-restored", "pay", { kind: "approval",
        id: r?.approvalId ?? a.id, label: "Pay request" },
      `${c.who} ${a.type === "pay-withdraw" ? "withdrew" : "restored"} ` +
        `a pay request${r === undefined ? "" : ` for ${name(
          r.employeeId)}`}.`);
    }
    case "pay-notice-send":
      return c.make("pay.notice-sent", "pay", { kind: "approval",
        id: `pay-note-${c.s.nextPay}`, label: a.notice.subject },
      `${c.who} told ${name(a.notice.recipientId)} about a ` +
        `${a.notice.kind.replace("-", " ")} line (${a.notice.subject}), ` +
        "with a note.");
    case "pay-notice-undo": {
      const n = c.s.payNotices.find((x) => x.id === a.id);
      return c.make("pay.notice-withdrawn", "pay", { kind: "approval",
        id: a.id, label: n?.subject ?? "Pay notice" },
      `${c.who} took back a pay notice${n === undefined ? "" :
        ` to ${name(n.recipientId)}`}.`);
    }
    case "fine-decide":
      return c.make("pay.fine-decided", "pay", { kind: "fine", id: a.id,
        label: "Traffic fine" }, a.decision.choice === "recover"
        ? `${c.who} chose to recover a traffic fine from the employee; ` +
          "it is taken in the next pay run. A reason was given."
        : `${c.who} chose that the company pays a traffic fine.`);
    case "fine-undo":
      return c.make("pay.fine-decision-undone", "pay", { kind: "fine",
        id: a.id, label: "Traffic fine" },
      `${c.who} took back the decision on a traffic fine.`);
    default: return null;
  }
}
