import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { WorkflowAction } from "./state";
import type { SkipReason, WfRoute } from "./types";
import { wiredType } from "./wired";

/**
 * The audit line for every build, edit and switch of a custom route.
 * The line names the request type and the version; it never holds an
 * amount (an amount condition is described, not quoted). Each step
 * action on a request sent under a custom route writes the request's
 * own line (demo/audit-actions.ts, "ask-mark").
 */
export function workflowAudit(a: WorkflowAction, c: AuditCtx)
  : AuditAddition | null {
  const { make, who, s } = c;
  const label = wiredType(a.requestType)?.label.en ?? a.requestType;
  const subject = { kind: "workflow", id: a.requestType,
    label: `Sign-off route: ${label}` };
  const was = s.wfChains[a.requestType];
  if (a.type === "wf-save") {
    const v = (was?.version ?? 0) + 1;
    const steps = `${a.steps.length} ${a.steps.length === 1 ? "step"
      : "steps"}`;
    return was === undefined
      ? make("setup.workflow-built", "setup", subject,
        `${who} built a custom sign-off route for ${label.toLowerCase()}` +
        ` requests (version ${v}, ${steps}).`)
      : make("setup.workflow-edited", "setup", subject,
        `${who} edited the custom sign-off route for ` +
        `${label.toLowerCase()} requests (version ${v}, ${steps}).`);
  }
  return make(a.on ? "setup.workflow-on" : "setup.workflow-off", "setup",
    subject, a.on
      ? `${who} switched ${label.toLowerCase()} requests to the custom ` +
        `route (version ${was?.version ?? 0}).`
      : `${who} switched ${label.toLowerCase()} requests back to the ` +
        "fixed chain.");
}

const SKIP_EN: Record<SkipReason["code"], string> = {
  "amount-below": "the amount is below the step's limit",
  "amount-not-below": "the amount is not below the step's limit",
  "no-amount": "the request has no amount",
  department: "the request comes from another department",
  self: "the person named sent the request",
  nobody: "nobody holds the role for this person",
};

/** What the line of a request sent under a custom route adds: the
 * version and each skipped step with its reason (no amounts). */
export function routeNote(r: WfRoute | undefined): string {
  if (r === undefined) return "";
  const skipped = r.steps.filter((s) => s.skipped !== null).map((s) =>
    `step ${s.index} skipped: ${SKIP_EN[s.skipped!.code]}`);
  return ` Custom route, version ${r.version}` +
    (skipped.length === 0 ? "." : `; ${skipped.join("; ")}.`);
}

/** The words a step action on a custom route adds. */
export const markNote = (r: WfRoute | undefined): string =>
  r === undefined ? "" : ` (custom route, version ${r.version})`;
