import { audit, type AuditDef } from "../kernel/define";
import type { MileageAction } from "./state";

/**
 * One audit line per action (B6-4). Lines name the person and the
 * claim; never the reason's words, a distance or an amount.
 */
const TYPES: Record<MileageAction["type"], true> = {
  "mileage-save": true, "mileage-claim": true };

export const mileageAudit = (): AuditDef => audit<MileageAction>(TYPES,
  (a, c) => {
    switch (a.type) {
      case "mileage-save": return c.make("mileage.saved", "setup",
        { kind: "setting", id: "mileage", label: "Mileage claims" },
        `${c.who} saved version ${c.s.mileageSettings.length + 1} of the ` +
        `mileage setting (${a.enabled ? "switched on" : "switched off"}).`);
      case "mileage-claim": return c.make("mileage.claimed", "pay",
        { kind: "expense", id: a.line.askId, label: "Mileage claim" },
        a.line.flag === null
          ? `${c.who} sent a mileage claim with the computed distance.`
          : `${c.who} sent a mileage claim with a changed distance and a ` +
            "reason, flagged for sign off.");
    }
  });
