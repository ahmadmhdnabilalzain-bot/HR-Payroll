import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { seatWhyNot, type SeatsAction } from "./seats";

const SEAT: Record<string, string> = { hr: "HR", manager: "Manager" };
const CAP: Record<string, string> = { website: "website insights",
  social: "social media insights", spend: "social media spend",
  import: "importing insights data", report: "insight reports",
  alerts: "insight alerts" };

/**
 * The audit line for a change to the seat matrix: who changed which seat
 * and what. A refused change writes nothing. Called with the state from
 * before the action.
 */
export function seatsAudit(a: SeatsAction, c: AuditCtx)
  : AuditAddition | null {
  const e = a.event;
  if (seatWhyNot(c.s, e) !== null) return null;
  const subject: AuditAddition["subject"] = { kind: "insights",
    id: "seats", label: "Insights seats" };
  const seat = SEAT[e.seat] ?? e.seat;
  if (e.kind === "reset") {
    return c.make("setup.insights-seat-reset", "setup", subject,
      `${c.who} reset the ${seat} seat to its defaults for Insights.`);
  }
  return c.make("setup.insights-seat-set", "setup", subject,
    `${c.who} ${e.allowed ? "allowed" : "removed"} ${CAP[e.cap] ?? e.cap}` +
      ` ${e.allowed ? "for" : "from"} the ${seat} seat.`);
}
