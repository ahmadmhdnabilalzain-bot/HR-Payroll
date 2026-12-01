import type { AuditDef } from "../kernel/define";
import { audit } from "../kernel/define";
import type { PensionAction } from "./state";

/**
 * The trail line for a pension step. The trail is read by roles that
 * must not see pay, so a line holds the actor and the kind of step:
 * never a person's name, number, cohort or amount.
 */
export function pensionAudit(): AuditDef {
  return audit<PensionAction>({ pension: true }, (a, c) => {
    const setting = { kind: "pension-setting", id: "pension",
      label: "The pension and DEWS settings" };
    switch (a.op) {
      case "setting": return c.make("setup.pension-setting-changed",
        "setup", setting, `${c.who} saved the pension and DEWS ` +
        "settings.");
      case "cohort": return c.make("people.pension-cohort-recorded",
        "people", { kind: "pension-record", id: "pension-record",
          label: "A pension record" }, `${c.who} changed a pension ` +
        "record.");
      case "journal": return c.make("pay.pension-journal-prepared",
        "pay", { kind: "pension-journal", id: "pension-journal",
          label: "The pension journal" }, `${c.who} prepared the ` +
        "pension journal; it waits for a second person to sign off.");
      case "homeCountry": return c.make(
        "people.pension-home-country-recorded", "people", {
          kind: "pension-record", id: "pension-record",
          label: "A pension record" }, `${c.who} changed a pension ` +
        "record.");
    }
  });
}
