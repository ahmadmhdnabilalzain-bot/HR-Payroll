import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { versionOf } from "./model";
import type { MonAction } from "./state";

/**
 * The audit line for a monitoring step: who saved which rule set, or
 * sent a demo error. Never a message, a name or an amount.
 */
export function monAudit(a: MonAction, c: AuditCtx): AuditAddition | null {
  const { make, who, s } = c;
  const e = a.event;
  if (e.kind === "rules") {
    return make("setup.monitor-rules-signed", "setup",
      { kind: "setting", id: "monitor-rules", label: "Alert rules" },
      `${who} saved alert rules, version ${versionOf(s.monLog) + 1}, ` +
        `${e.rules.length} rules.`);
  }
  return make("setup.monitor-demo-report", "setup",
    { kind: "setting", id: "monitor", label: "Error monitoring" },
    `${who} sent a demo error report (${e.report.fingerprint}) from ` +
      `${e.report.route}. Demo source: nothing leaves the browser.`);
}
