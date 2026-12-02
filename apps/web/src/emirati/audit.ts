import type { AuditDef } from "../kernel/define";
import { audit } from "../kernel/define";
import type { EmiratiAction } from "./state";

/**
 * The trail line for a step on the Emirati records. The trail is read
 * by roles that may not see these pages (IT reads it), so a line holds
 * the actor, the kind of step and a record id only: never a person's
 * name or number, never a nationality, never a typed note or reason.
 */
export function emiratiAudit(): AuditDef {
  return audit<EmiratiAction>({ emirati: true }, (a, c) => {
    const rec = (id: string, label = "An Emirati record") =>
      ({ kind: "emirati-record", id, label });
    const co = { kind: "emirati-company", id: "company",
      label: "The company's Emiratisation record" };
    const nafis = (id: string) => ({ kind: "nafis-record", id,
      label: "A Nafis record" });
    switch (a.op) {
      case "propose": return c.make("people.emirati-change-proposed",
        "people", rec(`emi-${String(c.s.emirati.nextPending)}`),
        `${c.who} sent a change to an Emirati record for sign-off. ` +
        "The count does not change until a second person signs it off.");
      case "signoff": return c.make("people.emirati-change-signed-off",
        "people", rec(a.id), `${c.who} signed off a change to an ` +
        "Emirati record.");
      case "decline": return c.make("people.emirati-change-declined",
        "people", rec(a.id), `${c.who} declined a change to an Emirati ` +
        "record. A reason was given.");
      case "withdraw": return c.make("people.emirati-change-withdrawn",
        "people", rec(a.id), `${c.who} took back a change to an Emirati ` +
        "record.");
      case "note": return c.make("people.emirati-note-saved", "people",
        rec(a.personId, "An Emirati record note"),
        `${c.who} saved a note on an Emirati record.`);
      case "nafis": return c.make("people.nafis-record-changed", "people",
        nafis(a.personId), `${c.who} changed a Nafis record.`);
      case "period-add": return c.make("people.nafis-period-added",
        "people", nafis(a.personId), `${c.who} added a Nafis support ` +
        "period.");
      case "period-remove": return c.make("people.nafis-period-removed",
        "people", nafis(a.personId), `${c.who} removed a Nafis support ` +
        "period.");
      case "company": return c.make("setup.emirati-company-changed",
        "setup", co, `${c.who} changed the company's Emiratisation ` +
        "record.");
      case "emirate": return c.make("setup.emirati-emirate-set", "setup",
        co, `${c.who} set the employer emirate of a site.`);
      case "reported": return c.make("people.nafis-change-reported",
        "people", nafis(a.key), `${c.who} marked a change as reported ` +
        "to Nafis.");
      case "unreport": return c.make("people.nafis-change-unreported",
        "people", nafis(a.key), `${c.who} marked a change as not ` +
        "reported to Nafis.");
    }
  });
}
