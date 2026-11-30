import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { WfhAgentAction } from "./state";

const DO: Record<Exclude<WfhAgentAction["type"], "wfha-consent" |
  "wfha-withdraw" | "wfha-retention">, [string, string]> = {
  "wfha-start": ["started", "started the Demo agent"],
  "wfha-send": ["batch-sent", "sent one batch from the Demo agent"],
  "wfha-pause": ["paused", "paused the Demo agent"],
  "wfha-resume": ["resumed", "resumed the Demo agent"],
  "wfha-stop": ["stopped", "stopped the Demo agent"],
  "wfha-history": ["history", "filled the Demo agent's simulated history"],
};

/**
 * One audit line per action on the work-from-home agent. Names the
 * person and what was done; never a minute, a count of active or idle
 * minutes, or a pause reason (tracking data stays out of the trail).
 */
export function wfhAgentAudit(a: WfhAgentAction, c: AuditCtx)
  : AuditAddition | null {
  if (a.type === "wfha-retention") {
    return c.make("time.wfh-retention", "time", { kind: "setting",
      id: "wfh-retention", label: "Work-from-home retention" },
    `${c.who} set work-from-home samples to be kept ${a.days} days; ` +
      `older days moved to the archive.`);
  }
  const name = c.d.employee(a.employeeId).name.en;
  const subject = { kind: "employee", id: a.employeeId, label: name,
    personId: a.employeeId };
  if (a.type === "wfha-consent") {
    return c.make(`time.wfh-consent-${a.decision}`, "time", subject,
      `${name} ${a.decision === "granted" ? "agreed to" : "declined"} ` +
      "the work-from-home agent notice.");
  }
  if (a.type === "wfha-withdraw") {
    return c.make("time.wfh-consent-withdrawn", "time", subject,
      `${name} withdrew agreement to the work-from-home agent` +
      `${a.archive ? " and archived their samples" : ""}.`);
  }
  const [code, words] = DO[a.type];
  return c.make(`time.wfh-agent-${code}`, "time", subject,
    `${name} ${words}.`);
}
