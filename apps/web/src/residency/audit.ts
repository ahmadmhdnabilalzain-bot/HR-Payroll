import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { ResidencyAction } from "./state";

/**
 * One audit line per accepted change. A line names the setting value;
 * the company's free-text note is never copied into the trail.
 */
export function residencyAudit(a: ResidencyAction, c: AuditCtx)
  : AuditAddition | null {
  const { make, who, s } = c;
  const subject = { kind: "setting", id: "data-residency",
    label: "Data residency" };
  const p = s.residency.pending;
  switch (a.type) {
    case "res-set":
      return make(s.residency.everSet
        ? "setup.residency-booked" : "setup.residency-set", "setup",
      subject, `${who} recorded the data residency setting: ${a.value}.`);
    case "res-propose":
      return make("setup.residency-proposed", "setup", subject,
        `${who} proposed a change to the data residency setting: ` +
        `${a.value}.`);
    case "res-book":
      return make("setup.residency-booked", "setup", subject,
        `${who} booked the proposed data residency change` +
        `${p === null ? "" : `: ${p.value}`}.`);
    case "res-decline":
      return make("setup.residency-declined", "setup", subject,
        `${who} declined the proposed data residency change. A reason ` +
        "was given.");
    case "res-withdraw":
      return make("setup.residency-withdrawn", "setup", subject,
        `${who} withdrew the proposed data residency change.`);
  }
}
