import { audit, type AuditDef } from "../kernel/define";
import type { StaffingAction } from "./state";

/**
 * One audit line per action. The line names the version and whether
 * the check is on; never a person's name or a number of people.
 */
const TYPES: Record<StaffingAction["type"], true> = { "stf-save": true };

export const staffingAudit = (): AuditDef => audit<StaffingAction>(TYPES,
  (a, c) => {
    switch (a.type) {
      case "stf-save": return c.make("time.staffing-saved", "time",
        { kind: "setting", id: "staffing", label: "Staffing minimums" },
        `${c.who} saved version ${c.s.staffingVersions.length + 1} of ` +
        `the staffing minimums (the check is ${a.enabled ? "on" : "off"}).`);
    }
  });
