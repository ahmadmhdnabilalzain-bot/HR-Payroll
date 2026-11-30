import { audit, type AuditDef } from "../kernel/define";
import type { DayrulesAction } from "./state";

/**
 * One audit line per action (task 20). The line names the version;
 * never a number, an amount or free text.
 */
const TYPES: Record<DayrulesAction["type"], true> = { "dyr-policy": true };

export const dayrulesAudit = (): AuditDef => audit<DayrulesAction>(TYPES,
  (_a, c) => c.make("time.day-policy", "setup",
    { kind: "setting", id: "day-policy", label: "Day and overtime policy" },
    `${c.who} saved version ${c.s.dayrulesPolicy.length + 1} of the ` +
    "client's day and overtime policy."));
