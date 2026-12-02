import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { AGENT_MONTH_TEXT } from "./source";
import type { AgentComAction } from "./state";

/**
 * The audit line for a step on the month's agent and broker
 * statements: who did what to the batch. Never an amount, a payee's
 * name or a policy reference. An undo is its own line (the trail is
 * append only).
 */
export function agentComAudit(a: AgentComAction, c: AuditCtx)
  : AuditAddition | null {
  if (a.type === "agentcom-setting") {
    return c.make("setup.commission-setting-changed", "setup",
      { kind: "commission-settings", id: a.edit.key,
        label: "Commission settings" },
      `${c.who} changed a commission setting: ${a.edit.what}.`);
  }
  if (a.type === "agentcom-setting-undo") {
    return c.make("setup.commission-setting-undone", "setup",
      { kind: "commission-settings", id: String(a.id),
        label: "Commission settings" },
      `${c.who} took back a commission setting change.`);
  }
  const subject = { kind: "agent-commission", id: a.month,
    label: `Agent and broker commission, ${AGENT_MONTH_TEXT}` };
  const make = (code: string, text: string): AuditAddition =>
    c.make(`pay.agent-commission-${code}`, "pay", subject,
      `${c.who} ${text}`);
  switch (a.type) {
    case "agentcom-prepare":
      return make("prepared", "prepared the statements.");
    case "agentcom-unprepare":
      return make("unprepared", "took back the prepared statements.");
    case "agentcom-decide":
      return make(a.decision.verdict === "signed" ? "signed" : "declined",
        a.decision.verdict === "signed" ? "signed off the statements."
          : "declined the statements. A reason was given.");
    case "agentcom-undecide":
      return make("decision-undone", "took back the decision.");
    case "agentcom-book":
      return make("booked", "booked the signed statements for payment " +
        "outside this product.");
    case "agentcom-unbook":
      return make("unbooked", "took back the booking.");
  }
}
