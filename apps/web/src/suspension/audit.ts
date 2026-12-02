import { audit, type AuditDef } from "../kernel/define";
import type { SuspAction } from "./state";

/**
 * One audit line per suspension action (PEO-025). The trail is read by
 * the IT manager, so a line holds only the case reference and what was
 * done: never the person's name, the reason category, a note, an
 * outcome, a date, a policy choice or an amount. The subject carries the
 * person's id so HR's own history finds the line.
 */
const TYPES: Record<SuspAction["type"], true> = { "susp-open": true,
  "susp-signoff": true, "susp-decline": true, "susp-takeback": true,
  "susp-lift": true, "susp-review": true, "susp-policy": true };

export const suspAudit = (): AuditDef => audit<SuspAction>(TYPES,
  (a, c) => {
    if (a.type === "susp-policy") {
      return c.make("people.suspension-policy", "setup", { kind: "setting",
        id: "suspension", label: "Suspension pay policy" },
      `${c.who} saved version ${c.s.suspPolicy.version + 1} of the ` +
        "suspension pay policy.");
    }
    if (a.type === "susp-open") {
      const n = c.s.suspSeq;
      const ref = `SUS-${a.draft.on.slice(0, 4)}-${String(n)
        .padStart(4, "0")}`;
      return c.make("people.suspension-opened", "people", { kind:
        "suspension", id: `susp-${n}`, type: "suspension", label: ref,
      personId: a.draft.employeeId },
      `${c.who} opened suspension ${ref} for the General manager.`);
    }
    const k = c.s.suspCases.find((x) => x.id === a.id);
    if (k === undefined) return null;
    const sub = { kind: "suspension", id: k.id, type: "suspension" as const,
      label: k.reference, personId: k.employeeId };
    switch (a.type) {
      case "susp-signoff": return c.make("people.suspension-signed",
        "people", sub, `${c.who} signed off ${k.reference}.`);
      case "susp-decline": return c.make("people.suspension-declined",
        "people", sub, `${c.who} declined ${k.reference}. A reason was ` +
          "given.");
      case "susp-takeback": return c.make("people.suspension-taken-back",
        "people", sub, `${c.who} took back ${k.reference}. It stays in ` +
        "the history.");
      case "susp-lift": return c.make("people.suspension-lifted",
        "people", sub, `${c.who} lifted ${k.reference}.`);
      case "susp-review": return c.make("people.suspension-review",
        "people", sub, `${c.who} moved the review date of ${k.reference}.`);
    }
  });
