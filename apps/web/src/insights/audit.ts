import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { InsAction } from "./state";

/**
 * The audit line for an insights step: who imported, cleared or took a
 * report, and from which company account. Row counts, never a figure:
 * the trail is read by roles that may not see the dashboards. Called
 * with the state from before the action.
 */
export function insightsAudit(a: InsAction, c: AuditCtx)
  : AuditAddition | null {
  const { make, who } = c;
  const e = a.event;
  const kind = e.data === "website" ? "website" : "social media";
  const subject = (label: string): AuditAddition["subject"] =>
    ({ kind: "insights", id: e.data, label });
  switch (e.kind) {
    case "import": return make("setup.insights-imported", "setup",
      subject("Insights import"),
      `${who} imported ${kind} insights from the company account ` +
        `${e.owner.trim()}: ${e.origin === "demo" ? "the demo source"
          : `a CSV file, ${e.rows.length} rows accepted and ` +
            `${e.rejected ?? 0} rejected`}.`);
    case "connect": return make("setup.insights-connected", "setup",
      subject("Insights connection"),
      `${who} made a demo connection for ${e.platform} (${kind}): ` +
        `sample data, no live call.`);
    case "disconnect": return make("setup.insights-disconnected", "setup",
      subject("Insights connection"),
      `${who} disconnected ${e.platform} (${kind}).`);
    case "clear": return make("setup.insights-cleared", "setup",
      subject("Insights import"),
      `${who} cleared the ${kind} insights data.`);
    case "report": return make("setup.insights-report", "setup",
      subject("Insights report"),
      `${who} took the ${kind} insights report as ${e.format}.`);
  }
}
