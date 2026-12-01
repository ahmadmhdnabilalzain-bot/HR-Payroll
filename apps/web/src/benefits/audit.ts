import { audit, type AuditDef } from "../kernel/define";
import type { BenWriteAction } from "./state";

/**
 * One audit line per benefits write. A line names the benefit and the
 * person only: never an amount, a value or a grade.
 */
const TYPES: Record<BenWriteAction["type"], true> = {
  "ben-item-add": true, "ben-item-edit": true, "ben-item-end": true,
  "ben-request": true, "ben-decide": true, "ben-end-record": true,
};

export const benWriteAudit = (): AuditDef =>
  audit<BenWriteAction>(TYPES, (a, c) => {
    const item = { kind: "benefit", id: "catalogue" };
    switch (a.type) {
      case "ben-item-add": return c.make("benefit.added", "people",
        { ...item, label: a.item.name },
        `${c.who} added ${a.item.name} to the benefits catalogue.`);
      case "ben-item-edit": return c.make("benefit.edited", "people",
        { ...item, id: a.id, label: a.item.name },
        `${c.who} changed ${a.item.name} in the benefits catalogue.`);
      case "ben-item-end": return c.make("benefit.ended", "people",
        { ...item, id: a.id, label: a.name },
        `${c.who} ended ${a.name} in the benefits catalogue.`);
      case "ben-request": return c.make("benefit.requested", "people",
        { kind: "benefit-record", id: a.itemId, label: a.benefitName },
        `${c.who} requested ${a.benefitName} for ${a.personName}.`);
      case "ben-decide": return c.make(a.outcome === "signed-off"
        ? "benefit.signed-off" : "benefit.declined", "people",
      { kind: "benefit-record", id: a.recordId, label: a.benefitName },
      `${c.who} ${a.outcome === "signed-off" ? "signed off" : "declined"} ` +
        `${a.benefitName} for ${a.personName}.`);
      case "ben-end-record": return c.make("benefit.record-ended",
        "people", { kind: "benefit-record", id: a.recordId,
          label: a.benefitName },
        `${c.who} ended ${a.benefitName} for ${a.personName}.`);
    }
  });
