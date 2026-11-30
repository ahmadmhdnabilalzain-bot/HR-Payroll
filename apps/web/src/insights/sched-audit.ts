import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { SchedAction } from "./sched";

/**
 * The audit line for a schedule step: who changed a cadence, and who
 * ran the demo source (the day it reached and how many rows). Counts,
 * never a figure. Called with the state from before the action.
 */
export function schedAudit(a: SchedAction, c: AuditCtx)
  : AuditAddition | null {
  const { make, who } = c;
  const e = a.event;
  const kind = e.data === "website" ? "website" : "social media";
  const subject: AuditAddition["subject"] = { kind: "insights",
    id: `sched-${e.data}`, label: "Insights scheduled import" };
  if (e.kind === "set-cadence") {
    return make("setup.insights-sched-cadence", "setup", subject,
      `${who} set the ${kind} scheduled import to ${e.cadence}.`);
  }
  return make("setup.insights-sched-run", "setup", subject,
    `${who} ran the ${kind} scheduled import from the demo source, ` +
      `through ${e.through}, ${e.rows} rows.`);
}
